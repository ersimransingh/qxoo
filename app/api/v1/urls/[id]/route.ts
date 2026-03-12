import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { authenticateApiRequest } from '@/lib/api-auth'
import { getSecurityHeaders } from '@/lib/security'

/**
 * GET /api/v1/urls/:id
 * Get detailed information about a specific URL
 * 
 * Headers:
 *   Authorization: Bearer <api_key>
 *   or
 *   X-API-Key: <api_key>
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Require authentication
    const auth = await authenticateApiRequest(req)
    if (!auth.success) {
      return NextResponse.json(
        { error: auth.error, code: 'UNAUTHORIZED' },
        { status: auth.status || 401, headers: auth.headers }
      )
    }
    
    const userId = auth.userId!
    const { id } = await params
    
    const shortUrl = await prisma.shortUrl.findFirst({
      where: {
        id,
        userId, // Ensure user owns this URL
      },
      include: {
        _count: {
          select: { clickLogs: true }
        }
      }
    })
    
    if (!shortUrl) {
      return NextResponse.json(
        { error: 'URL not found', code: 'NOT_FOUND' },
        { status: 404, headers: getSecurityHeaders() }
      )
    }
    
    const baseUrl = process.env.APP_URL || 'http://localhost:3000'
    
    return NextResponse.json(
      {
        success: true,
        data: {
          id: shortUrl.id,
          shortCode: shortUrl.shortCode,
          shortUrl: `${baseUrl}/${shortUrl.shortCode}`,
          longUrl: shortUrl.longUrl,
          clicks: shortUrl.clicks,
          maxClicks: shortUrl.maxClicks,
          isActive: shortUrl.isActive,
          isExpired: shortUrl.expiresAt ? shortUrl.expiresAt < new Date() : false,
          expiresAt: shortUrl.expiresAt,
          createdAt: shortUrl.createdAt,
          updatedAt: shortUrl.updatedAt,
          analyticsCount: shortUrl._count.clickLogs,
        }
      },
      { status: 200, headers: { ...getSecurityHeaders(), ...auth.headers! } }
    )
  } catch (error) {
    console.error('API get URL error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500, headers: getSecurityHeaders() }
    )
  }
}

/**
 * PATCH /api/v1/urls/:id
 * Update a URL (activate/deactivate, change expiry, etc.)
 * 
 * Headers:
 *   Authorization: Bearer <api_key>
 *   or
 *   X-API-Key: <api_key>
 * 
 * Body:
 *   {
 *     "isActive": boolean,
 *     "expiresAt": "2024-12-31T00:00:00Z",
 *     "maxClicks": number
 *   }
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Require authentication
    const auth = await authenticateApiRequest(req)
    if (!auth.success) {
      return NextResponse.json(
        { error: auth.error, code: 'UNAUTHORIZED' },
        { status: auth.status || 401, headers: auth.headers }
      )
    }
    
    const userId = auth.userId!
    const { id } = await params
    
    // Parse request body
    let body
    try {
      body = await req.json()
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON body', code: 'INVALID_JSON' },
        { status: 400, headers: getSecurityHeaders() }
      )
    }
    
    // Verify ownership
    const existing = await prisma.shortUrl.findFirst({
      where: { id, userId },
    })
    
    if (!existing) {
      return NextResponse.json(
        { error: 'URL not found', code: 'NOT_FOUND' },
        { status: 404, headers: getSecurityHeaders() }
      )
    }
    
    // Build update data
    const updateData: any = {}
    
    if (typeof body.isActive === 'boolean') {
      updateData.isActive = body.isActive
    }
    
    if (body.expiresAt !== undefined) {
      if (body.expiresAt === null) {
        updateData.expiresAt = null
      } else {
        const date = new Date(body.expiresAt)
        if (isNaN(date.getTime())) {
          return NextResponse.json(
            { error: 'Invalid expiresAt date', code: 'INVALID_DATE' },
            { status: 400, headers: getSecurityHeaders() }
          )
        }
        updateData.expiresAt = date
      }
    }
    
    if (body.maxClicks !== undefined) {
      if (body.maxClicks === null) {
        updateData.maxClicks = null
      } else {
        const maxClicks = parseInt(body.maxClicks)
        if (isNaN(maxClicks) || maxClicks < 1) {
          return NextResponse.json(
            { error: 'Invalid maxClicks value', code: 'INVALID_MAX_CLICKS' },
            { status: 400, headers: getSecurityHeaders() }
          )
        }
        updateData.maxClicks = maxClicks
      }
    }
    
    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: 'No valid fields to update', code: 'NO_UPDATE' },
        { status: 400, headers: getSecurityHeaders() }
      )
    }
    
    const updated = await prisma.shortUrl.update({
      where: { id },
      data: updateData,
    })
    
    const baseUrl = process.env.APP_URL || 'http://localhost:3000'
    
    return NextResponse.json(
      {
        success: true,
        data: {
          id: updated.id,
          shortCode: updated.shortCode,
          shortUrl: `${baseUrl}/${updated.shortCode}`,
          longUrl: updated.longUrl,
          clicks: updated.clicks,
          maxClicks: updated.maxClicks,
          isActive: updated.isActive,
          expiresAt: updated.expiresAt,
          updatedAt: updated.updatedAt,
        }
      },
      { status: 200, headers: { ...getSecurityHeaders(), ...auth.headers! } }
    )
  } catch (error) {
    console.error('API update URL error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500, headers: getSecurityHeaders() }
    )
  }
}

/**
 * DELETE /api/v1/urls/:id
 * Delete a specific URL
 * 
 * Headers:
 *   Authorization: Bearer <api_key>
 *   or
 *   X-API-Key: <api_key>
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Require authentication
    const auth = await authenticateApiRequest(req)
    if (!auth.success) {
      return NextResponse.json(
        { error: auth.error, code: 'UNAUTHORIZED' },
        { status: auth.status || 401, headers: auth.headers }
      )
    }
    
    const userId = auth.userId!
    const { id } = await params
    
    // Verify ownership
    const existing = await prisma.shortUrl.findFirst({
      where: { id, userId },
    })
    
    if (!existing) {
      return NextResponse.json(
        { error: 'URL not found', code: 'NOT_FOUND' },
        { status: 404, headers: getSecurityHeaders() }
      )
    }
    
    // Soft delete
    await prisma.shortUrl.update({
      where: { id },
      data: { isActive: false },
    })
    
    return NextResponse.json(
      {
        success: true,
        data: { message: 'URL deleted successfully' }
      },
      { status: 200, headers: { ...getSecurityHeaders(), ...auth.headers! } }
    )
  } catch (error) {
    console.error('API delete URL error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500, headers: getSecurityHeaders() }
    )
  }
}
