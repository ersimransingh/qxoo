import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { prisma } from '@/lib/db'
import { authOptions } from '@/lib/auth'
import { getSecurityHeaders } from '@/lib/security'

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401, headers: getSecurityHeaders() }
      )
    }

    const userId = session.user.id as string
    const { id } = await params

    // Find the URL and verify ownership
    const shortUrl = await prisma.shortUrl.findFirst({
      where: { 
        id,
        userId, // Ensure user owns this URL
      },
    })

    if (!shortUrl) {
      return NextResponse.json(
        { error: 'URL not found' },
        { status: 404, headers: getSecurityHeaders() }
      )
    }

    // Soft delete (set isActive to false) or hard delete
    // Using soft delete to preserve analytics
    await prisma.shortUrl.update({
      where: { id },
      data: { isActive: false },
    })

    return NextResponse.json(
      { message: 'URL deleted successfully' },
      { status: 200, headers: getSecurityHeaders() }
    )
  } catch (error) {
    console.error('Delete URL error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: getSecurityHeaders() }
    )
  }
}
