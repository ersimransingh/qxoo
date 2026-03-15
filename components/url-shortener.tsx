'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import { Link2, Copy, Check, Loader2, ExternalLink, Lock } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

interface ShortenResult {
  shortCode: string
  shortUrl: string
  longUrl: string
  expiresAt: Date | null
  clicks: number
}

interface ShortenRequestBody {
  url: string
  customCode?: string
  expiresInDays?: number
}

export function UrlShortener({ className }: { className?: string }) {
  const { data: session } = useSession()
  const [url, setUrl] = useState('')
  const [customCode, setCustomCode] = useState('')
  const [expiryDays, setExpiryDays] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<ShortenResult | null>(null)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setResult(null)

    try {
      const body: ShortenRequestBody = { url }
      if (customCode) body.customCode = customCode
      if (expiryDays) body.expiresInDays = parseInt(expiryDays)

      const res = await fetch('/api/shorten', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to shorten URL')
      }

      setResult(data)
      setUrl('')
      setCustomCode('')
      setExpiryDays('')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to shorten URL')
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = async () => {
    if (!result) return
    await navigator.clipboard.writeText(result.shortUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className={cn('w-full', className)}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* URL Input */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Link2 className="h-5 w-5 text-gray-400" />
          </div>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste your long URL here..."
            className="w-full pl-10 pr-4 py-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-gray-900 placeholder-gray-400"
            required
          />
        </div>

        {/* Options for authenticated users */}
        {session && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-4 w-4 text-gray-400" />
              </div>
              <input
                type="text"
                value={customCode}
                onChange={(e) => setCustomCode(e.target.value)}
                placeholder="Custom code (min 6 chars)"
                minLength={6}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-gray-900 text-sm"
              />
            </div>
            <select
              value={expiryDays}
              onChange={(e) => setExpiryDays(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all text-gray-900 text-sm bg-white"
            >
              <option value="">Never expires</option>
              <option value="1">1 day</option>
              <option value="7">7 days</option>
              <option value="30">30 days</option>
              <option value="90">90 days</option>
              <option value="365">1 year</option>
            </select>
          </div>
        )}

        {!session && (
          <p className="text-sm text-gray-500">
            <Link href="/login" className="font-medium text-blue-600 hover:text-blue-700">
              Sign in
            </Link>{' '}
            to create custom codes and permanent links
          </p>
        )}

        {/* Error Message */}
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || !url}
          className="w-full py-4 px-6 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-lg hover:from-blue-700 hover:to-indigo-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              Shortening...
            </>
          ) : (
            'Shorten URL'
          )}
        </button>
      </form>

      {/* Result */}
      {result && (
        <div className="mt-6 p-6 bg-green-50 border border-green-200 rounded-lg">
          <h3 className="text-sm font-medium text-green-800 mb-3">Your shortened URL</h3>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="text"
              readOnly
              value={result.shortUrl}
              className="min-w-0 flex-1 px-4 py-3 bg-white border border-green-300 rounded-lg text-green-700 font-mono text-sm"
            />
            <div className="flex gap-3 sm:flex-none">
              <button
                onClick={copyToClipboard}
                className="flex-1 p-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors sm:flex-none"
                title="Copy to clipboard"
              >
                {copied ? <Check className="h-5 w-5 mx-auto" /> : <Copy className="h-5 w-5 mx-auto" />}
              </button>
              <a
                href={result.shortUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 p-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors sm:flex-none"
                title="Open link"
              >
                <ExternalLink className="h-5 w-5 mx-auto" />
              </a>
            </div>
          </div>
          {result.expiresAt && (
            <p className="mt-2 text-xs text-green-600">
              Expires on {new Date(result.expiresAt).toLocaleDateString()}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
