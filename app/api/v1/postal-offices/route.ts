import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { authenticateApiRequest } from '@/lib/api-auth'
import { getSecurityHeaders } from '@/lib/security'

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
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)))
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

    const where: {
      pincode?: string
      district?: { contains: string; mode: 'insensitive' }
      name?: { contains: string; mode: 'insensitive' }
      state?: { contains: string; mode: 'insensitive' }
    } = {}

    if (pincode) {
      where.pincode = pincode
    }

    if (district) {
      where.district = { contains: district, mode: 'insensitive' }
    }

    if (name) {
      where.name = { contains: name, mode: 'insensitive' }
    }

    if (state) {
      where.state = { contains: state, mode: 'insensitive' }
    }

    const [postalOffices, total] = await Promise.all([
      prisma.postalOffice.findMany({
        where,
        orderBy: [{ pincode: 'asc' }, { name: 'asc' }],
        skip,
        take: limit,
      }),
      prisma.postalOffice.count({ where }),
    ])

    return NextResponse.json(
      {
        success: true,
        data: {
          postalOffices,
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
