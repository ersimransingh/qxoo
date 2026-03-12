import { NextResponse } from 'next/server'
import { getSecurityHeaders } from '@/lib/security'
import { swaggerSpec } from '@/lib/swagger'

/**
 * GET /api/v1/docs
 * Returns the OpenAPI/Swagger specification as JSON
 * For Swagger UI, visit /api/v1/docs in a browser
 */
export async function GET() {
  return NextResponse.json(swaggerSpec, { 
    status: 200, 
    headers: getSecurityHeaders() 
  })
}
