import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { authenticateApiRequest, regenerateApiKey } from '@/lib/api-auth'
import { getSecurityHeaders, validatePassword } from '@/lib/security'

/**
 * GET /api/v1/user
 * Get current user information
 * 
 * Headers:
 *   Authorization: Bearer <api_key>
 *   or
 *   X-API-Key: <api_key>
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
    
    // Get user stats
    const [urlCount, totalClicks] = await Promise.all([
      prisma.shortUrl.count({ where: { userId } }),
      prisma.shortUrl.aggregate({
        where: { userId },
        _sum: { clicks: true },
      }),
    ])
    
    return NextResponse.json(
      {
        success: true,
        data: {
          user: {
            id: userId,
            email: auth.email,
          },
          stats: {
            totalUrls: urlCount,
            totalClicks: totalClicks._sum.clicks || 0,
          },
        }
      },
      { status: 200, headers: { ...getSecurityHeaders(), ...auth.headers! } }
    )
  } catch (error) {
    console.error('API user error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500, headers: getSecurityHeaders() }
    )
  }
}

/**
 * POST /api/v1/user/regenerate-api-key
 * Generate a new API key
 * 
 * Headers:
 *   Authorization: Bearer <api_key>
 *   or
 *   X-API-Key: <api_key>
 * 
 * Body:
 *   {
 *     "password": "current_password" (required for security)
 *   }
 */
export async function POST(req: NextRequest) {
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
    
    // Get action from URL path
    const { searchParams } = new URL(req.url)
    const action = searchParams.get('action')
    
    if (action === 'regenerate-api-key') {
      // Parse request body for password verification
      let body
      try {
        body = await req.json()
      } catch {
        return NextResponse.json(
          { error: 'Invalid JSON body', code: 'INVALID_JSON' },
          { status: 400, headers: getSecurityHeaders() }
        )
      }
      
      const { password } = body
      
      if (!password) {
        return NextResponse.json(
          { error: 'Password required', code: 'MISSING_PASSWORD' },
          { status: 400, headers: getSecurityHeaders() }
        )
      }
      
      // Verify password
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { passwordHash: true },
      })
      
      if (!user) {
        return NextResponse.json(
          { error: 'User not found', code: 'NOT_FOUND' },
          { status: 404, headers: getSecurityHeaders() }
        )
      }
      
      const bcrypt = await import('bcryptjs')
      const isValid = await bcrypt.compare(password, user.passwordHash)
      
      if (!isValid) {
        return NextResponse.json(
          { error: 'Invalid password', code: 'INVALID_PASSWORD' },
          { status: 401, headers: getSecurityHeaders() }
        )
      }
      
      // Generate new API key
      const newApiKey = await regenerateApiKey(userId)
      
      return NextResponse.json(
        {
          success: true,
          data: {
            apiKey: newApiKey,
            message: 'API key regenerated successfully. Store this key securely - it will not be shown again.',
          }
        },
        { status: 200, headers: { ...getSecurityHeaders(), ...auth.headers! } }
      )
    }
    
    return NextResponse.json(
      { error: 'Invalid action', code: 'INVALID_ACTION' },
      { status: 400, headers: getSecurityHeaders() }
    )
  } catch (error) {
    console.error('API user action error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500, headers: getSecurityHeaders() }
    )
  }
}
