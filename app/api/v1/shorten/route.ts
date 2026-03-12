import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { authenticateApiRequest, optionalApiAuth } from '@/lib/api-auth'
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

/**
 * POST /api/v1/shorten
 * Create a short URL
 * 
 * Headers:
 *   Authorization: Bearer <api_key> (optional - for authenticated requests)
 *   or
 *   X-API-Key: <api_key> (optional - for authenticated requests)
 * 
 * Body:
 *   {
 *     "url": "https://example.com/long-url",
 *     "customCode": "mycode",     // optional (requires auth)
 *     "expiresInDays": 30,        // optional
 *     "maxClicks": 100            // optional
 *   }
 */
export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req)
    const ipHash = hashIp(ip)
    
    // Check IP rate limit
    const ipRateLimit = await checkRateLimit(ipHash, 'ip')
    if (!ipRateLimit.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        { 
          status: 429, 
          headers: {
            ...getSecurityHeaders(),
            'X-RateLimit-Limit': '100',
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': ipRateLimit.resetAt.toISOString(),
          }
        }
      )
    }
    
    // Authenticate (optional for this endpoint)
    const auth = await optionalApiAuth(req)
    const userId = auth.userId
    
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
    
    const { url, customCode, expiresInDays, maxClicks } = body
    
    // Validate URL
    if (!url || typeof url !== 'string') {
      return NextResponse.json(
        { error: 'URL is required', code: 'MISSING_URL' },
        { status: 400, headers: getSecurityHeaders() }
      )
    }
    
    const validatedUrl = await validateUrl(url)
    if (!validatedUrl) {
      return NextResponse.json(
        { error: 'Invalid or blocked URL', code: 'INVALID_URL' },
        { status: 400, headers: getSecurityHeaders() }
      )
    }
    
    // Handle custom short code
    let shortCode: string
    if (customCode) {
      // Only authenticated users can create custom codes
      if (!userId) {
        return NextResponse.json(
          { 
            error: 'Authentication required for custom short codes',
            code: 'AUTH_REQUIRED'
          },
          { status: 401, headers: getSecurityHeaders() }
        )
      }
      
      const sanitizedCode = sanitizeInput(customCode)
      
      // Validate custom code
      const codeValidation = validateCustomCode(sanitizedCode)
      if (!codeValidation.valid) {
        return NextResponse.json(
          { 
            error: codeValidation.message,
            code: 'INVALID_CUSTOM_CODE'
          },
          { status: 400, headers: getSecurityHeaders() }
        )
      }
      
      // Check if code exists
      const existing = await prisma.shortUrl.findUnique({
        where: { shortCode: sanitizedCode },
      })
      
      if (existing) {
        return NextResponse.json(
          { 
            error: 'Custom code already in use',
            code: 'CODE_EXISTS'
          },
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
          { error: 'Failed to generate unique short code', code: 'GENERATION_FAILED' },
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
    
    // Parse max clicks
    const parsedMaxClicks = maxClicks ? parseInt(maxClicks) : undefined
    
    // Create short URL
    const shortUrl = await prisma.shortUrl.create({
      data: {
        shortCode,
        longUrl: validatedUrl,
        userId,
        expiresAt,
        maxClicks: parsedMaxClicks,
      },
    })
    
    const baseUrl = process.env.APP_URL || 'http://localhost:3000'
    
    return NextResponse.json(
      {
        success: true,
        data: {
          id: shortUrl.id,
          shortCode: shortUrl.shortCode,
          shortUrl: `${baseUrl}/${shortUrl.shortCode}`,
          longUrl: shortUrl.longUrl,
          expiresAt: shortUrl.expiresAt,
          maxClicks: shortUrl.maxClicks,
          clicks: shortUrl.clicks,
          isActive: shortUrl.isActive,
          createdAt: shortUrl.createdAt,
        }
      },
      { 
        status: 201, 
        headers: {
          ...getSecurityHeaders(),
          ...auth.headers,
        }
      }
    )
  } catch (error) {
    console.error('API shorten error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500, headers: getSecurityHeaders() }
    )
  }
}

/**
 * GET /api/v1/shorten
 * Get information about a short URL
 * 
 * Query Params:
 *   code: string (required)
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const code = searchParams.get('code')
    
    if (!code) {
      return NextResponse.json(
        { error: 'Code parameter required', code: 'MISSING_CODE' },
        { status: 400, headers: getSecurityHeaders() }
      )
    }
    
    const shortUrl = await prisma.shortUrl.findUnique({
      where: { shortCode: code },
      select: {
        id: true,
        shortCode: true,
        longUrl: true,
        clicks: true,
        maxClicks: true,
        expiresAt: true,
        isActive: true,
        createdAt: true,
        userId: true,
      },
    })
    
    if (!shortUrl) {
      return NextResponse.json(
        { error: 'Short URL not found', code: 'NOT_FOUND' },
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
          expiresAt: shortUrl.expiresAt,
          isActive: shortUrl.isActive,
          isExpired: shortUrl.expiresAt ? shortUrl.expiresAt < new Date() : false,
          createdAt: shortUrl.createdAt,
        }
      },
      { status: 200, headers: getSecurityHeaders() }
    )
  } catch (error) {
    console.error('API get URL error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500, headers: getSecurityHeaders() }
    )
  }
}
