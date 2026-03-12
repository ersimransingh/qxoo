'use client'

import { useSession } from 'next-auth/react'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { UrlShortener } from '@/components/url-shortener'
import { UrlList } from '@/components/url-list'
import { ApiKeyManager } from '@/components/api-key-manager'
import { AuthButtons } from '@/components/auth-buttons'
import { Link2, ArrowLeft, Code } from 'lucide-react'

export default function DashboardPage() {
  const { data: session, status } = useSession()

  if (status === 'loading') {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </main>
    )
  }

  if (!session) {
    redirect('/login?callbackUrl=/dashboard')
  }

  return (
    <main className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Link
                href="/"
                className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <Link href="/" className="flex items-center gap-2">
                <div className="p-2 bg-blue-600 rounded-lg">
                  <Link2 className="h-5 w-5 text-white" />
                </div>
                <span className="text-xl font-bold text-gray-900">qxoo</span>
              </Link>
            </div>
            <AuthButtons />
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Title */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600">Manage your links and API settings</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Column - Create New URL & API Key */}
          <div className="space-y-6">
            {/* Create New URL */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Link2 className="h-5 w-5 text-blue-600" />
                Create New Link
              </h2>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                <UrlShortener />
              </div>
            </div>

            {/* API Key Manager */}
            <div>
              <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Code className="h-5 w-5 text-purple-600" />
                API Access
              </h2>
              <ApiKeyManager />
            </div>
          </div>

          {/* Right Column - Your URLs */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Links</h2>
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
              <UrlList />
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
