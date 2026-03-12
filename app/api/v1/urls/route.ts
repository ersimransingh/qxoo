import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { authenticateApiRequest } from '@/lib/api-auth'
import { getSecurityHeaders } from '@/lib/security'

/**
 * GET /api/v1/urls
 * List all URLs for authenticated user
 * 
 * Headers:
 *   Authorization: Bearer <api_key>
 *   or
 *   X-API-Key: <api_key>
 * 
 * Query Params:
 *   page: number (default: 1)
 *   limit: number (default: 20, max: 100)
 *   active: boolean (optional filter)
 */
export async function GET(req: NextRequest) {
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
    const { searchParams } = new URL(req.url)
    
    const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') || '20')))
    const activeOnly = searchParams.get('active') === 'true'
    const skip = (page - 1) * limit
    
    // Build where clause
    const where: any = { userId }
    if (activeOnly) {
      where.isActive = true
    }
    
    // Fetch URLs with pagination
    const [urls, total] = await Promise.all([
      prisma.shortUrl.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          shortCode: true,
          longUrl: true,
          clicks: true,
          maxClicks: true,
          isActive: true,
          expiresAt: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: { clickLogs: true }
          }
        },
      }),
      prisma.shortUrl.count({ where }),
    ])
    
    const baseUrl = process.env.APP_URL || 'http://localhost:3000'
    
    return NextResponse.json(
      {
        success: true,
        data: {
          urls: urls.map(url => ({
            id: url.id,
            shortCode: url.shortCode,
            shortUrl: `${baseUrl}/${url.shortCode}`,
            longUrl: url.longUrl,
            clicks: url.clicks,
            maxClicks: url.maxClicks,
            isActive: url.isActive,
            isExpired: url.expiresAt ? url.expiresAt < new Date() : false,
            expiresAt: url.expiresAt,
            createdAt: url.createdAt,
            updatedAt: url.updatedAt,
            analyticsCount: url._count.clickLogs,
          })),
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasMore: page * limit < total,
          },
        }
      },
      { status: 200, headers: { ...getSecurityHeaders(), ...auth.headers! } }
    )
  } catch (error) {
    console.error('API list URLs error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500, headers: getSecurityHeaders() }
    )
  }
}

/**
 * DELETE /api/v1/urls
 * Delete multiple URLs (bulk delete)
 * 
 * Headers:
 *   Authorization: Bearer <api_key>
 *   or
 *   X-API-Key: <api_key>
 * 
 * Body:
 *   {
 *     "ids": ["id1", "id2", "id3"]
 *   }
 */
export async function DELETE(req: NextRequest) {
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
    
    const { ids } = body
    
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { error: 'IDs array required', code: 'MISSING_IDS' },
        { status: 400, headers: getSecurityHeaders() }
      )
    }
    
    if (ids.length > 100) {
      return NextResponse.json(
        { error: 'Maximum 100 URLs can be deleted at once', code: 'TOO_MANY_IDS' },
        { status: 400, headers: getSecurityHeaders() }
      )
    }
    
    // Soft delete - set isActive to false
    const result = await prisma.shortUrl.updateMany({
      where: {
        id: { in: ids },
        userId, // Ensure user owns these URLs
      },
      data: { isActive: false },
    })
    
    return NextResponse.json(
      {
        success: true,
        data: {
          deleted: result.count,
        }
      },
      { status: 200, headers: { ...getSecurityHeaders(), ...auth.headers! } }
    )
  } catch (error) {
    console.error('API bulk delete error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500, headers: getSecurityHeaders() }
    )
  }
}
