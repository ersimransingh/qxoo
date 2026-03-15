'use client'

import { useEffect, useRef, useState } from 'react'
import Script from 'next/script'
import { swaggerSpec } from '@/lib/swagger'
import { SiteHeader } from '@/components/site-header'

declare global {
  interface Window {
    Redoc?: {
      init: (spec: typeof swaggerSpec, options: typeof redocOptions, element: HTMLElement) => void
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
  const [isReady, setIsReady] = useState(false)

  const initializeRedoc = () => {
    if (!window.Redoc || !containerRef.current || isReady) {
      return
    }

    containerRef.current.innerHTML = ''
    window.Redoc.init(swaggerSpec, redocOptions, containerRef.current)
    setIsReady(true)
  }

  useEffect(() => {
    initializeRedoc()
  }, [isReady])

  return (
    <>
      <Script
        src="https://cdn.jsdelivr.net/npm/redoc@2.5.2/bundles/redoc.standalone.js"
        strategy="afterInteractive"
        onLoad={initializeRedoc}
      />
      {!isReady && (
        <div className="min-h-[40vh] bg-gray-50 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      )}
      <div
        ref={containerRef}
        className={isReady ? 'min-h-[60vh]' : 'hidden'}
      />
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
            ReDoc for the Qxoo APIs, including URL shortening workflows and postal office search
            endpoints.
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
