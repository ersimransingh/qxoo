import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { prisma } from '@/lib/db'
import { authOptions } from '@/lib/auth'
import {
  validateUrl,
  validateCustomCode,
  generateShortCode,
  checkRateLimit,
  getClientIp,
  hashIp,
  getSecurityHeaders,
  sanitizeInput,
} from '@/lib/security'
const DEFAULT_EXPIRY_DAYS = 30

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req)
    const ipHash = hashIp(ip)

    // Check rate limit
    const rateLimit = await checkRateLimit(ipHash, 'ip')
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { status: 429, headers: getSecurityHeaders() }
      )
    }

    // Parse request body
    let body
    try {
      body = await req.json()
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON body' },
        { status: 400, headers: getSecurityHeaders() }
      )
    }

    const { url, customCode, expiresInDays } = body

    // Validate URL
    if (!url || typeof url !== 'string') {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400, headers: getSecurityHeaders() }
      )
    }

    const validatedUrl = await validateUrl(url)
    if (!validatedUrl) {
      return NextResponse.json(
        { error: 'Invalid or blocked URL' },
        { status: 400, headers: getSecurityHeaders() }
      )
    }

    // Get user session (optional - allows anonymous shortening)
    const session = await getServerSession(authOptions)
    const userId = session?.user?.id as string | undefined

    // If authenticated, check user rate limit
    if (userId) {
      const userRateLimit = await checkRateLimit(userId, 'user')
      if (!userRateLimit.allowed) {
        return NextResponse.json(
          { error: 'Rate limit exceeded. Please try again later.' },
          { status: 429, headers: getSecurityHeaders() }
        )
      }
    }

    // Handle custom short code
    let shortCode: string
    if (customCode) {
      // Only authenticated users can create custom codes
      if (!userId) {
        return NextResponse.json(
          { error: 'Authentication required for custom short codes' },
          { status: 401, headers: getSecurityHeaders() }
        )
      }

      const sanitizedCode = sanitizeInput(customCode)
      
      // Validate custom code
      const codeValidation = validateCustomCode(sanitizedCode)
      if (!codeValidation.valid) {
        return NextResponse.json(
          { error: codeValidation.message },
          { status: 400, headers: getSecurityHeaders() }
        )
      }

      // Check if code exists
      const existing = await prisma.shortUrl.findUnique({
        where: { shortCode: sanitizedCode },
      })

      if (existing) {
        return NextResponse.json(
          { error: 'Custom code already in use' },
          { status: 409, headers: getSecurityHeaders() }
        )
      }

      shortCode = sanitizedCode
    } else {
      // Generate random code
      let attempts = 0
      const maxAttempts = 5
      
      do {
        shortCode = generateShortCode()
        const existing = await prisma.shortUrl.findUnique({
          where: { shortCode },
        })
        if (!existing) break
        attempts++
      } while (attempts < maxAttempts)

      if (attempts >= maxAttempts) {
        return NextResponse.json(
          { error: 'Failed to generate unique short code. Please try again.' },
          { status: 500, headers: getSecurityHeaders() }
        )
      }
    }

    // Calculate expiry date
    const expiryDays = expiresInDays 
      ? parseInt(expiresInDays) 
      : (userId ? undefined : DEFAULT_EXPIRY_DAYS)
    
    const expiresAt = expiryDays 
      ? new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000)
      : undefined

    // Create short URL
    const shortUrl = await prisma.shortUrl.create({
      data: {
        shortCode,
        longUrl: validatedUrl,
        userId,
        expiresAt,
      },
    })

    const baseUrl = process.env.APP_URL || 'http://localhost:3000'
    
    return NextResponse.json(
      {
        shortCode: shortUrl.shortCode,
        shortUrl: `${baseUrl}/${shortUrl.shortCode}`,
        longUrl: shortUrl.longUrl,
        expiresAt: shortUrl.expiresAt,
        clicks: shortUrl.clicks,
      },
      { status: 201, headers: getSecurityHeaders() }
    )
  } catch (error) {
    console.error('Shorten error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: getSecurityHeaders() }
    )
  }
}
