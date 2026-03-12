import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { authenticateApiRequest } from '@/lib/api-auth'
import { getSecurityHeaders } from '@/lib/security'

/**
 * GET /api/v1/analytics
 * Get analytics for user's URLs
 * 
 * Headers:
 *   Authorization: Bearer <api_key>
 *   or
 *   X-API-Key: <api_key>
 * 
 * Query Params:
 *   urlId: string (optional - specific URL)
 *   startDate: ISO date string (optional)
 *   endDate: ISO date string (optional)
 *   groupBy: 'day' | 'week' | 'month' (default: 'day')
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
    
    const urlId = searchParams.get('urlId')
    const startDate = searchParams.get('startDate')
      ? new Date(searchParams.get('startDate')!)
      : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Default 30 days ago
    const endDate = searchParams.get('endDate')
      ? new Date(searchParams.get('endDate')!)
      : new Date()
    
    // Build where clause for URLs
    const urlWhere: any = { userId }
    if (urlId) {
      urlWhere.id = urlId
    }
    
    // Get total URLs count
    const totalUrls = await prisma.shortUrl.count({ where: urlWhere })
    const activeUrls = await prisma.shortUrl.count({ 
      where: { ...urlWhere, isActive: true } 
    })
    
    // Get total clicks
    const urls = await prisma.shortUrl.findMany({
      where: urlWhere,
      select: { id: true },
    })
    const urlIds = urls.map(u => u.id)
    
    // Get click stats
    const totalClicks = await prisma.clickLog.count({
      where: {
        shortUrlId: { in: urlIds },
        timestamp: { gte: startDate, lte: endDate },
      },
    })
    
    // Get top performing URLs
    const topUrls = await prisma.shortUrl.findMany({
      where: urlWhere,
      orderBy: { clicks: 'desc' },
      take: 10,
      select: {
        id: true,
        shortCode: true,
        longUrl: true,
        clicks: true,
        createdAt: true,
      },
    })
    
    const baseUrl = process.env.APP_URL || 'http://localhost:3000'
    
    // Get clicks over time (daily aggregation)
    const clicksByDay = await prisma.$queryRaw`
      SELECT 
        DATE(timestamp) as date,
        COUNT(*) as clicks
      FROM click_logs
      WHERE short_url_id = ANY(${urlIds}::uuid[])
        AND timestamp >= ${startDate}
        AND timestamp <= ${endDate}
      GROUP BY DATE(timestamp)
      ORDER BY date ASC
    `
    
    // Get top countries (if available)
    const clicksByCountry = await prisma.clickLog.groupBy({
      by: ['country'],
      where: {
        shortUrlId: { in: urlIds },
        timestamp: { gte: startDate, lte: endDate },
        country: { not: '' },
      },
      _count: { country: true },
      orderBy: { _count: { country: 'desc' } },
      take: 10,
    })
    
    return NextResponse.json(
      {
        success: true,
        data: {
          summary: {
            totalUrls,
            activeUrls,
            totalClicks,
            averageClicksPerUrl: totalUrls > 0 ? Math.round(totalClicks / totalUrls * 100) / 100 : 0,
            period: {
              start: startDate.toISOString(),
              end: endDate.toISOString(),
            },
          },
          topUrls: topUrls.map(url => ({
            id: url.id,
            shortCode: url.shortCode,
            shortUrl: `${baseUrl}/${url.shortCode}`,
            longUrl: url.longUrl,
            clicks: url.clicks,
            createdAt: url.createdAt,
          })),
          clicksOverTime: (clicksByDay as any[]).map(day => ({
            date: day.date,
            clicks: Number(day.clicks),
          })),
          clicksByCountry: clicksByCountry.map(c => ({
            country: c.country,
            clicks: c._count.country,
          })),
        }
      },
      { status: 200, headers: { ...getSecurityHeaders(), ...auth.headers! } }
    )
  } catch (error) {
    console.error('API analytics error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500, headers: getSecurityHeaders() }
    )
  }
}
