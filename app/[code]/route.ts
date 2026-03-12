import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { hashIp, getClientIp } from '@/lib/security'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params

    if (!code) {
      return NextResponse.redirect(new URL('/?error=invalid', req.url))
    }

    // Find the short URL
    const shortUrl = await prisma.shortUrl.findUnique({
      where: { shortCode: code },
    })

    // Check if exists and is active
    if (!shortUrl || !shortUrl.isActive) {
      return NextResponse.redirect(new URL('/?error=notfound', req.url))
    }

    // Check if expired
    if (shortUrl.expiresAt && shortUrl.expiresAt < new Date()) {
      return NextResponse.redirect(new URL('/?error=expired', req.url))
    }

    // Check if max clicks reached
    if (shortUrl.maxClicks && shortUrl.clicks >= shortUrl.maxClicks) {
      return NextResponse.redirect(new URL('/?error=limit', req.url))
    }

    // Get client info for analytics
    const ip = getClientIp(req)
    const ipHash = hashIp(ip)
    const userAgent = req.headers.get('user-agent') || ''
    const referer = req.headers.get('referer') || ''
    
    // Get country from CF-IPCountry header (if using Cloudflare)
    const country = req.headers.get('cf-ipcountry') || ''

    // Log click asynchronously (don't block redirect)
    const enableAnalytics = process.env.ENABLE_ANALYTICS === 'true'
    if (enableAnalytics) {
      prisma.clickLog.create({
        data: {
          shortUrlId: shortUrl.id,
          ipHash,
          country,
          userAgent: userAgent.slice(0, 512), // Limit length
          referer: referer.slice(0, 1024),
        },
      }).catch(console.error)
    }

    // Increment click count
    prisma.shortUrl.update({
      where: { id: shortUrl.id },
      data: { clicks: { increment: 1 } },
    }).catch(console.error)

    // Redirect to long URL
    return NextResponse.redirect(shortUrl.longUrl, {
      status: 302,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    })
  } catch (error) {
    console.error('Redirect error:', error)
    return NextResponse.redirect(new URL('/?error=server', req.url))
  }
}
