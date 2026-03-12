'use client'

import { useEffect, useState } from 'react'
import SwaggerUI from 'swagger-ui-react'
import 'swagger-ui-react/swagger-ui.css'
import { swaggerSpec } from '@/lib/swagger'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

export default function ApiDocsPage() {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-gray-200 bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
            <h1 className="text-xl font-bold text-gray-900">API Documentation</h1>
            <div className="w-24"></div>
          </div>
        </div>
      </header>
      <style jsx global>{`
        .swagger-ui {
          max-width: 1200px;
          margin: 0 auto;
          padding: 20px;
        }
        .swagger-ui .topbar {
          display: none;
        }
        .swagger-ui .info {
          margin-top: 20px;
        }
        .swagger-ui .info h2.title {
          font-size: 2rem;
          font-weight: 700;
          color: #1f2937;
        }
        .swagger-ui .scheme-container {
          background: #f9fafb;
          border-radius: 8px;
          padding: 16px;
          margin: 20px 0;
        }
        .swagger-ui .opblock {
          border-radius: 8px;
          margin-bottom: 12px;
        }
        .swagger-ui .opblock .opblock-summary {
          padding: 12px 16px;
        }
        .swagger-ui .btn.authorize {
          background-color: #2563eb;
          border-color: #2563eb;
          color: white;
        }
        .swagger-ui .btn.authorize:hover {
          background-color: #1d4ed8;
        }
      `}</style>
      <SwaggerUI spec={swaggerSpec} />
    </div>
  )
}
