'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { Key, RefreshCw, Copy, Check, Eye, EyeOff, AlertTriangle, Loader2 } from 'lucide-react'

export function ApiKeyManager() {
  const { data: session } = useSession()
  const [apiKey, setApiKey] = useState<string | null>(null)
  const [showKey, setShowKey] = useState(false)
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(false)
  const [regenerating, setRegenerating] = useState(false)
  const [password, setPassword] = useState('')
  const [showPasswordDialog, setShowPasswordDialog] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Fetch API key on mount
  useEffect(() => {
    if (session) {
      fetchApiKey()
    }
  }, [session])

  const fetchApiKey = async () => {
    try {
      setLoading(true)
      const res = await fetch('/api/user/api-key')
      const data = await res.json()
      
      if (res.ok) {
        setApiKey(data.apiKey)
      }
    } catch (err) {
      console.error('Failed to fetch API key:', err)
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = async () => {
    if (!apiKey) return
    await navigator.clipboard.writeText(apiKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleRegenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setRegenerating(true)

    try {
      const res = await fetch('/api/v1/user?action=regenerate-api-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to regenerate API key')
      }

      setApiKey(data.data.apiKey)
      setSuccess(data.data.message)
      setShowPasswordDialog(false)
      setPassword('')
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to regenerate API key')
    } finally {
      setRegenerating(false)
    }
  }

  const maskApiKey = (key: string) => {
    if (key.length < 12) return '•'.repeat(key.length)
    return key.substring(0, 8) + '•'.repeat(key.length - 12) + key.slice(-4)
  }

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-xl border border-gray-200">
        <div className="flex items-center gap-2 text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="text-sm">Loading API key...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white p-6 rounded-xl border border-gray-200">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 bg-purple-100 text-purple-600 rounded-lg">
          <Key className="h-5 w-5" />
        </div>
        <div>
          <h3 className="font-semibold text-gray-900">API Key</h3>
          <p className="text-sm text-gray-500">Use this key to authenticate API requests</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm">
          {success}
        </div>
      )}

      <div className="flex items-center gap-3">
        <div className="flex-1 relative">
          <input
            type={showKey ? 'text' : 'password'}
            readOnly
            value={apiKey || ''}
            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg font-mono text-sm text-gray-700"
          />
          <button
            onClick={() => setShowKey(!showKey)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <button
          onClick={copyToClipboard}
          className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          title="Copy API key"
        >
          {copied ? <Check className="h-5 w-5 text-green-600" /> : <Copy className="h-5 w-5 text-gray-600" />}
        </button>
        <button
          onClick={() => setShowPasswordDialog(true)}
          className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          title="Regenerate API key"
        >
          <RefreshCw className="h-5 w-5 text-gray-600" />
        </button>
      </div>

      <div className="mt-4 p-4 bg-gray-50 rounded-lg">
        <p className="text-sm text-gray-600 mb-2">Example API request:</p>
        <code className="block p-3 bg-gray-900 text-green-400 rounded text-xs overflow-x-auto">
          curl -X POST https://qxoo.in/api/v1/shorten \\\n          <br />
          &nbsp;&nbsp;-H &quot;Authorization: Bearer {apiKey ? maskApiKey(apiKey) : 'YOUR_API_KEY'}&quot; \\\n          <br />
          &nbsp;&nbsp;-H &quot;Content-Type: application/json&quot; \\\n          <br />
          &nbsp;&nbsp;-d &apos;{JSON.stringify({ url: 'https://example.com', customCode: 'mylink' })}&apos;
        </code>
      </div>

      <div className="mt-4 flex items-center gap-2 text-sm text-gray-500">
        <a 
          href="/docs" 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-700 font-medium"
        >
          View URL Shortener API Docs
        </a>
        <span>•</span>
        <a 
          href="/api/v1/docs" 
          target="_blank" 
          rel="noopener noreferrer"
          className="text-blue-600 hover:text-blue-700"
        >
          JSON Spec
        </a>
      </div>

      {/* Password Dialog */}
      {showPasswordDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-amber-100 text-amber-600 rounded-lg">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">Regenerate API Key?</h4>
                <p className="text-sm text-gray-500">This will invalidate your current key</p>
              </div>
            </div>

            <form onSubmit={handleRegenerate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Enter your password to confirm
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="Your password"
                  required
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordDialog(false)
                    setPassword('')
                    setError('')
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={regenerating || !password}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                >
                  {regenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Regenerating...
                    </>
                  ) : (
                    'Regenerate'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
