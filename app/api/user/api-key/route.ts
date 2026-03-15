import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { prisma } from '@/lib/db'
import { authOptions } from '@/lib/auth'
import { getSecurityHeaders } from '@/lib/security'
import { regenerateApiKey } from '@/lib/api-auth'

/**
 * GET /api/user/api-key
 * Get current user's API key
 * Requires session authentication
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: getSecurityHeaders() }
      )
    }
    
    const user = await prisma.user.findUnique({
      where: { id: session.user.id as string },
      select: { apiKey: true },
    })
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404, headers: getSecurityHeaders() }
      )
    }
    
    const apiKey = user.apiKey || await regenerateApiKey(session.user.id as string)

    return NextResponse.json(
      { apiKey },
      { status: 200, headers: getSecurityHeaders() }
    )
  } catch (error) {
    console.error('Get API key error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: getSecurityHeaders() }
    )
  }
}
