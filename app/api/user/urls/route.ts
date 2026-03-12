import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { prisma } from '@/lib/db'
import { authOptions } from '@/lib/auth'
import { getSecurityHeaders, checkRateLimit, hashIp, getClientIp } from '@/lib/security'

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: getSecurityHeaders() }
      )
    }

    const userId = session.user.id as string

    // Check rate limit
    const rateLimit = await checkRateLimit(userId, 'user')
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        { status: 429, headers: getSecurityHeaders() }
      )
    }

    // Get pagination params
    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 100)
    const skip = (page - 1) * limit

    // Fetch user's URLs
    const [urls, total] = await Promise.all([
      prisma.shortUrl.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          shortCode: true,
          longUrl: true,
          clicks: true,
          isActive: true,
          expiresAt: true,
          createdAt: true,
          _count: {
            select: { clickLogs: true }
          }
        },
      }),
      prisma.shortUrl.count({ where: { userId } }),
    ])

    const baseUrl = process.env.APP_URL || 'http://localhost:3000'

    return NextResponse.json(
      {
        urls: urls.map(url => ({
          id: url.id,
          shortCode: url.shortCode,
          shortUrl: `${baseUrl}/${url.shortCode}`,
          longUrl: url.longUrl,
          clicks: url.clicks,
          isActive: url.isActive,
          expiresAt: url.expiresAt,
          createdAt: url.createdAt,
          totalTrackedClicks: url._count.clickLogs,
        })),
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      },
      { status: 200, headers: getSecurityHeaders() }
    )
  } catch (error) {
    console.error('Get URLs error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: getSecurityHeaders() }
    )
  }
}
