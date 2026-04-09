import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { authenticateApiRequest } from '@/lib/api-auth'
import { getSecurityHeaders } from '@/lib/security'

type PostalOfficeRow = {
  id: string
  pincode: string
  name: string
  branch_type: string
  delivery_status: string
  circle: string
  district: string
  division: string
  region: string
  block: string | null
  state: string
  created_at: Date
  updated_at: Date
}

type CountRow = {
  total: number
}

function parsePositiveInteger(value: string | null, fallback: number) {
  const parsed = Number.parseInt(value || '', 10)

  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback
  }

  return parsed
}

/**
 * GET /api/v1/postal-offices
 *
 * Headers:
 *   Authorization: Bearer <api_key>
 *   or
 *   X-API-Key: <api_key>
 *
 * Query Params:
 *   pincode: exact 6-digit pincode
 *   district: partial district match
 *   name: partial office name match
 *   state: optional partial state match
 *   page: number (default: 1)
 *   limit: number (default: 20, max: 100)
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await authenticateApiRequest(req)
    if (!auth.success) {
      return NextResponse.json(
        { error: auth.error, code: 'UNAUTHORIZED' },
        { status: auth.status || 401, headers: auth.headers }
      )
    }

    const { searchParams } = new URL(req.url)
    const pincode = searchParams.get('pincode')?.trim() || ''
    const district = searchParams.get('district')?.trim() || ''
    const name = searchParams.get('name')?.trim() || ''
    const state = searchParams.get('state')?.trim() || ''
    const page = parsePositiveInteger(searchParams.get('page'), 1)
    const limit = Math.min(100, parsePositiveInteger(searchParams.get('limit'), 20))
    const skip = (page - 1) * limit

    if (!pincode && !district && !name) {
      return NextResponse.json(
        {
          error: 'At least one of pincode, district, or name is required',
          code: 'MISSING_FILTER',
        },
        { status: 400, headers: getSecurityHeaders() }
      )
    }

    if (pincode && !/^\d{6}$/.test(pincode)) {
      return NextResponse.json(
        { error: 'Pincode must be exactly 6 digits', code: 'INVALID_PINCODE' },
        { status: 400, headers: getSecurityHeaders() }
      )
    }

    const filters: string[] = []
    const filterParams: string[] = []

    const addFilter = (clause: string, value: string) => {
      filterParams.push(value)
      filters.push(clause.replace('?', `$${filterParams.length}`))
    }

    if (pincode) {
      addFilter('pincode = ?', pincode)
    }

    if (district) {
      addFilter('district ILIKE ?', `%${district}%`)
    }

    if (name) {
      addFilter('name ILIKE ?', `%${name}%`)
    }

    if (state) {
      addFilter('state ILIKE ?', `%${state}%`)
    }

    const whereClause = filters.length > 0 ? `WHERE ${filters.join(' AND ')}` : ''

    const postalOfficesQueryParams = [...filterParams]
    const limitPlaceholder = `$${postalOfficesQueryParams.push(String(limit))}`
    const skipPlaceholder = `$${postalOfficesQueryParams.push(String(skip))}`

    const postalOffices = await prisma.$queryRawUnsafe<PostalOfficeRow[]>(
      `
        SELECT
          id,
          pincode,
          name,
          branch_type,
          delivery_status,
          circle,
          district,
          division,
          region,
          block,
          state,
          created_at,
          updated_at
        FROM postal_offices
        ${whereClause}
        ORDER BY pincode ASC, name ASC
        LIMIT ${limitPlaceholder}
        OFFSET ${skipPlaceholder}
      `,
      ...postalOfficesQueryParams
    )

    const totalRows = await prisma.$queryRawUnsafe<CountRow[]>(
      `
        SELECT COUNT(*)::int AS total
        FROM postal_offices
        ${whereClause}
      `,
      ...filterParams
    )

    const total = Number(totalRows[0]?.total ?? 0)

    return NextResponse.json(
      {
        success: true,
        data: {
          postalOffices: postalOffices.map((postalOffice) => ({
            id: postalOffice.id,
            pincode: postalOffice.pincode,
            name: postalOffice.name,
            branchType: postalOffice.branch_type,
            deliveryStatus: postalOffice.delivery_status,
            circle: postalOffice.circle,
            district: postalOffice.district,
            division: postalOffice.division,
            region: postalOffice.region,
            block: postalOffice.block,
            state: postalOffice.state,
            createdAt: postalOffice.created_at,
            updatedAt: postalOffice.updated_at,
          })),
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasMore: page * limit < total,
          },
          filters: {
            pincode: pincode || null,
            district: district || null,
            name: name || null,
            state: state || null,
          },
        },
      },
      { status: 200, headers: { ...getSecurityHeaders(), ...auth.headers! } }
    )
  } catch (error) {
    console.error('Postal offices API error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500, headers: getSecurityHeaders() }
    )
  }
}
