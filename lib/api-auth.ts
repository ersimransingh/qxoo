import { NextRequest } from 'next/server'
import { prisma } from './db'
import { checkRateLimit, getSecurityHeaders } from './security'

/**
 * Authenticate API request using API Key
 * Supports both Bearer token and X-API-Key header
 */
export async function authenticateApiRequest(req: NextRequest): Promise<{
  success: boolean
  userId?: string
  email?: string
  error?: string
  status?: number
  headers?: Record<string, string>
}> {
  // Get API key from headers
  const authHeader = req.headers.get('authorization')
  const apiKeyHeader = req.headers.get('x-api-key')
  
  let apiKey: string | null = null
  
  // Check Bearer token
  if (authHeader?.startsWith('Bearer ')) {
    apiKey = authHeader.substring(7)
  }
  // Check X-API-Key header
  else if (apiKeyHeader) {
    apiKey = apiKeyHeader
  }
  
  if (!apiKey) {
    return {
      success: false,
      error: 'API key required. Use Authorization: Bearer <key> or X-API-Key: <key> header',
      status: 401,
      headers: getSecurityHeaders(),
    }
  }
  
  // Validate API key format
  if (!apiKey.startsWith('qxoo_') || apiKey.length < 20) {
    return {
      success: false,
      error: 'Invalid API key format',
      status: 401,
      headers: getSecurityHeaders(),
    }
  }
  
  // Find user by API key
  const user = await prisma.user.findUnique({
    where: { apiKey },
    select: { id: true, email: true, isActive: true },
  })
  
  if (!user || !user.isActive) {
    return {
      success: false,
      error: 'Invalid or revoked API key',
      status: 401,
      headers: getSecurityHeaders(),
    }
  }
  
  // Check rate limit for user
  const rateLimit = await checkRateLimit(user.id, 'user')
  if (!rateLimit.allowed) {
    return {
      success: false,
      error: 'Rate limit exceeded. Try again later.',
      status: 429,
      headers: {
        ...getSecurityHeaders(),
        'X-RateLimit-Limit': '1000',
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': rateLimit.resetAt.toISOString(),
      },
    }
  }
  
  return {
    success: true,
    userId: user.id,
    email: user.email,
    headers: {
      ...getSecurityHeaders(),
      'X-RateLimit-Limit': '1000',
      'X-RateLimit-Remaining': rateLimit.remaining.toString(),
    },
  }
}

/**
 * Optional API authentication - returns user if key provided, null if not
 * For endpoints that work both with and without auth
 */
export async function optionalApiAuth(req: NextRequest): Promise<{
  userId?: string
  email?: string
  headers: Record<string, string>
}> {
  const authHeader = req.headers.get('authorization')
  const apiKeyHeader = req.headers.get('x-api-key')
  
  let apiKey: string | null = null
  
  if (authHeader?.startsWith('Bearer ')) {
    apiKey = authHeader.substring(7)
  } else if (apiKeyHeader) {
    apiKey = apiKeyHeader
  }
  
  if (!apiKey) {
    return { headers: getSecurityHeaders() }
  }
  
  const user = await prisma.user.findUnique({
    where: { apiKey },
    select: { id: true, email: true, isActive: true },
  })
  
  if (!user || !user.isActive) {
    return { headers: getSecurityHeaders() }
  }
  
  return {
    userId: user.id,
    email: user.email,
    headers: getSecurityHeaders(),
  }
}

/**
 * Generate a new API key for user
 */
export async function regenerateApiKey(userId: string): Promise<string> {
  const crypto = await import('crypto')
  const newApiKey = `qxoo_${crypto.randomBytes(32).toString('hex')}`
  
  await prisma.user.update({
    where: { id: userId },
    data: { apiKey: newApiKey },
  })
  
  return newApiKey
}
