import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import {
  hashPassword,
  validateEmail,
  validatePassword,
  checkRateLimit,
  getClientIp,
  hashIp,
  getSecurityHeaders,
  generateApiKey,
} from '@/lib/security'

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req)
    const ipHash = hashIp(ip)

    // Check rate limit (stricter for registration)
    const rateLimit = await checkRateLimit(`register:${ipHash}`, 'ip')
    if (!rateLimit.allowed) {
      return NextResponse.json(
        { error: 'Too many registration attempts. Please try again later.' },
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

    const { email, password } = body

    // Validate inputs
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400, headers: getSecurityHeaders() }
      )
    }

    // Validate email
    if (!validateEmail(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400, headers: getSecurityHeaders() }
      )
    }

    const normalizedEmail = email.toLowerCase().trim()

    // Validate password strength
    const passwordCheck = validatePassword(password)
    if (!passwordCheck.valid) {
      return NextResponse.json(
        { error: passwordCheck.message },
        { status: 400, headers: getSecurityHeaders() }
      )
    }

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (existingUser) {
      // Return generic error to prevent user enumeration
      return NextResponse.json(
        { error: 'Registration failed. Please try again.' },
        { status: 400, headers: getSecurityHeaders() }
      )
    }

    // Hash password
    const passwordHash = await hashPassword(password)

    // Generate API key
    const apiKey = generateApiKey()

    // Create user
    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        apiKey,
      },
      select: {
        id: true,
        email: true,
        apiKey: true,
        createdAt: true,
      },
    })

    return NextResponse.json(
      {
        message: 'Registration successful',
        user: {
          id: user.id,
          email: user.email,
          apiKey: user.apiKey,
        },
      },
      { status: 201, headers: getSecurityHeaders() }
    )
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: getSecurityHeaders() }
    )
  }
}
