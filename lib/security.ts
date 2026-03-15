import bcrypt from 'bcryptjs'
import crypto from 'crypto'
import validator from 'validator'
import { nanoid } from 'nanoid'
import { prisma } from './db'

// Configuration
const BCRYPT_SALT_ROUNDS = parseInt(process.env.BCRYPT_SALT_ROUNDS || '12')
const IP_HASH_SALT = process.env.IP_HASH_SALT || 'default-salt-change-this'
const RATE_LIMIT_IP = parseInt(process.env.RATE_LIMIT_IP || '100')
const RATE_LIMIT_USER = parseInt(process.env.RATE_LIMIT_USER || '1000')

// Blocked domains (malicious/phishing)
const BLOCKED_DOMAINS = [
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '[::1]',
  'example.com',
]

/**
 * Hash a password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_SALT_ROUNDS)
}

/**
 * Verify a password against a hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

/**
 * Hash an IP address for privacy (SHA256 + salt)
 */
export function hashIp(ip: string): string {
  return crypto
    .createHmac('sha256', IP_HASH_SALT)
    .update(ip)
    .digest('hex')
}

/**
 * Generate a random API key
 */
export function generateApiKey(): string {
  return `qxoo_${crypto.randomBytes(32).toString('hex')}`
}

/**
 * Validate and sanitize a URL
 * Returns null if invalid
 */
export async function validateUrl(url: string): Promise<string | null> {
  // Trim and lowercase
  let sanitized = url.trim()

  if (sanitized.length > 2048) {
    return null
  }
  
  // Add protocol if missing
  if (!/^https?:\/\//i.test(sanitized)) {
    sanitized = 'https://' + sanitized
  }
  
  // Check if valid URL format
  if (!validator.isURL(sanitized, {
    protocols: ['http', 'https'],
    require_protocol: true,
    disallow_auth: true,
    validate_length: true,
  })) {
    return null
  }
  
  // Parse URL to check blocked domains
  try {
    const urlObj = new URL(sanitized)
    const hostname = urlObj.hostname.toLowerCase()
    
    // Check against static blocklist
    if (BLOCKED_DOMAINS.some(domain => hostname.includes(domain))) {
      return null
    }
    
    // Check against database blocklist
    const blocked = await prisma.blockedDomain.findUnique({
      where: { domain: hostname }
    })
    if (blocked) {
      return null
    }
    
    // Prevent open redirect attacks
    if (hostname === process.env.APP_URL?.replace(/^https?:\/\//, '')) {
      return null
    }
    
    return sanitized
  } catch {
    return null
  }
}

/**
 * Check rate limit for an identifier (IP or user ID)
 */
export async function checkRateLimit(
  identifier: string,
  type: 'ip' | 'user'
): Promise<{ allowed: boolean; remaining: number; resetAt: Date }> {
  const now = new Date()
  const windowMs = 60 * 1000 // 1 minute window
  const resetAt = new Date(now.getTime() + windowMs)
  const limit = type === 'ip' ? RATE_LIMIT_IP : RATE_LIMIT_USER
  
  // Get or create rate limit record
  let rateLimit = await prisma.rateLimit.findUnique({
    where: { identifier_type: { identifier, type } }
  })
  
  // Reset if window has passed
  if (rateLimit && rateLimit.resetAt < now) {
    await prisma.rateLimit.update({
      where: { id: rateLimit.id },
      data: { count: 0, resetAt }
    })
    rateLimit = { ...rateLimit, count: 0, resetAt }
  }
  
  // Create new record if doesn't exist
  if (!rateLimit) {
    rateLimit = await prisma.rateLimit.create({
      data: { identifier, type, count: 0, resetAt }
    })
  }
  
  const allowed = rateLimit.count < limit
  const remaining = Math.max(0, limit - rateLimit.count - 1)
  
  // Increment count if allowed
  if (allowed) {
    await prisma.rateLimit.update({
      where: { id: rateLimit.id },
      data: { count: { increment: 1 } }
    })
  }
  
  return { allowed, remaining, resetAt }
}

/**
 * Generate a short code using nanoid (7 characters = ~2 trillion combinations)
 */
export function generateShortCode(): string {
  return nanoid(7)
}

/**
 * Sanitize user input to prevent XSS
 */
export function sanitizeInput(input: string): string {
  return validator.escape(input.trim())
}

/**
 * Validate email format
 */
export function validateEmail(email: string): boolean {
  return validator.isEmail(email.trim())
}

/**
 * Validate password strength
 * - At least 8 characters
 * - At least 1 uppercase
 * - At least 1 lowercase
 * - At least 1 number
 */
export function validatePassword(password: string): { valid: boolean; message?: string } {
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters' }
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one uppercase letter' }
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one lowercase letter' }
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number' }
  }
  return { valid: true }
}

// Configuration for custom short codes
const MIN_CUSTOM_CODE_LENGTH = 6
const MAX_CUSTOM_CODE_LENGTH = 32

/**
 * Validate custom short code
 * - At least 6 characters
 * - At most 32 characters
 * - Only letters, numbers, hyphens, and underscores
 */
export function validateCustomCode(code: string): { valid: boolean; message?: string } {
  if (code.length < MIN_CUSTOM_CODE_LENGTH) {
    return { valid: false, message: `Custom code must be at least ${MIN_CUSTOM_CODE_LENGTH} characters` }
  }
  if (code.length > MAX_CUSTOM_CODE_LENGTH) {
    return { valid: false, message: `Custom code must be ${MAX_CUSTOM_CODE_LENGTH} characters or less` }
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(code)) {
    return { valid: false, message: 'Custom code can only contain letters, numbers, hyphens, and underscores' }
  }
  return { valid: true }
}

/**
 * Get client IP from request headers
 */
export function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')
  const realIp = req.headers.get('x-real-ip')
  
  if (forwarded) {
    return forwarded.split(',')[0].trim()
  }
  if (realIp) {
    return realIp
  }
  
  return 'unknown'
}

/**
 * Set security headers for API responses
 */
export function getSecurityHeaders(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  }
}
