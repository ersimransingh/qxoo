'use client'

import { useRef, useState } from 'react'
import Script from 'next/script'
import { swaggerSpec } from '@/lib/swagger'
import { SiteHeader } from '@/components/site-header'

declare global {
  interface Window {
    Redoc?: {
      init: (
        spec: typeof swaggerSpec,
        options: typeof redocOptions,
        element: HTMLElement
      ) => void
    }
  }
}

const redocOptions = {
  nativeScrollbars: true,
  hideDownloadButton: false,
  theme: {
    colors: {
      primary: {
        main: '#2563eb',
      },
      text: {
        primary: '#111827',
        secondary: '#4b5563',
      },
    },
    typography: {
      fontSize: '15px',
      lineHeight: '1.6em',
      fontFamily: 'var(--font-inter), sans-serif',
      headings: {
        fontFamily: 'var(--font-inter), sans-serif',
        fontWeight: '700',
      },
    },
    sidebar: {
      backgroundColor: '#f8fafc',
    },
  },
}

function RedocStandalone() {
  const containerRef = useRef<HTMLDivElement>(null)
  const hasInitializedRef = useRef(false)
  const [isReady, setIsReady] = useState(false)

  const initializeRedoc = () => {
    if (!window.Redoc || !containerRef.current || hasInitializedRef.current) {
      return
    }

    hasInitializedRef.current = true
    containerRef.current.replaceChildren()
    window.Redoc.init(swaggerSpec, redocOptions, containerRef.current)
    setIsReady(true)
  }

  return (
    <>
      <Script
        src="https://cdn.jsdelivr.net/npm/redoc@2.5.2/bundles/redoc.standalone.js"
        strategy="afterInteractive"
        onReady={initializeRedoc}
      />
      {!isReady && (
        <div className="flex min-h-[40vh] items-center justify-center bg-gray-50">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-blue-600"></div>
        </div>
      )}
      <div ref={containerRef} className={isReady ? 'min-h-[60vh]' : 'hidden'} />
    </>
  )
}

export default function ApiDocsPage() {
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader currentPath="/docs" />
      <section className="border-b border-gray-200 bg-gray-50 px-4 py-10 sm:px-6 lg:px-10 xl:px-16">
        <div className="mx-auto w-full max-w-5xl">
          <p className="text-sm font-medium text-blue-600">Developer Docs</p>
          <h1 className="mt-2 text-3xl font-bold text-gray-900 sm:text-4xl">API Documentation</h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-gray-600">
            ReDoc for the Qxoo URL shortener API, including link creation, link management,
            analytics, and account endpoints.
          </p>
        </div>
      </section>
      <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 lg:px-10 xl:px-16">
        <div className="overflow-hidden rounded-[1.75rem] border border-gray-200 bg-white shadow-sm">
          <RedocStandalone />
        </div>
      </div>
    </div>
  )
}
