'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { ExternalLink, Trash2, BarChart3, Calendar, AlertCircle } from 'lucide-react'
import Link from 'next/link'

interface Url {
  id: string
  shortCode: string
  shortUrl: string
  longUrl: string
  clicks: number
  isActive: boolean
  expiresAt: string | null
  createdAt: string
  totalTrackedClicks: number
}

interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export function UrlList() {
  const { data: session } = useSession()
  const [urls, setUrls] = useState<Url[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState<string | null>(null)

  const fetchUrls = async (page = 1) => {
    try {
      const res = await fetch(`/api/user/urls?page=${page}&limit=10`)
      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch URLs')
      }

      setUrls(data.urls)
      setPagination(data.pagination)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (session) {
      fetchUrls()
    }
  }, [session])

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this URL?')) return

    setDeleting(id)
    try {
      const res = await fetch(`/api/shorten/${id}`, {
        method: 'DELETE',
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to delete URL')
      }

      // Remove from list
      setUrls(urls.filter(url => url.id !== id))
    } catch (err: any) {
      alert(err.message)
    } finally {
      setDeleting(null)
    }
  }

  if (!session) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-600">Please sign in to view your URLs</p>
        <Link
          href="/login"
          className="mt-4 inline-block px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Sign in
        </Link>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading your URLs...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
        <p className="text-red-600">{error}</p>
        <button
          onClick={() => fetchUrls()}
          className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Retry
        </button>
      </div>
    )
  }

  if (urls.length === 0) {
    return (
      <div className="text-center py-12 bg-gray-50 rounded-lg">
        <p className="text-gray-600">You haven&apos;t created any short URLs yet.</p>
        <Link
          href="/"
          className="mt-4 inline-block px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Create your first URL
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {urls.map((url) => (
        <div
          key={url.id}
          className={`p-4 bg-white border rounded-lg hover:shadow-md transition-shadow ${
            url.isActive ? 'border-gray-200' : 'border-red-200 bg-red-50'
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <a
                  href={url.shortUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 font-medium hover:underline truncate"
                >
                  {url.shortUrl}
                </a>
                <ExternalLink className="h-3 w-3 text-gray-400 flex-shrink-0" />
              </div>
              <p className="text-sm text-gray-500 truncate" title={url.longUrl}>
                {url.longUrl}
              </p>
              <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <BarChart3 className="h-3 w-3" />
                  {url.clicks} clicks
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {new Date(url.createdAt).toLocaleDateString()}
                </span>
                {url.expiresAt && (
                  <span className="text-amber-600">
                    Expires {new Date(url.expiresAt).toLocaleDateString()}
                  </span>
                )}
                {!url.isActive && (
                  <span className="text-red-600 font-medium">Inactive</span>
                )}
              </div>
            </div>
            <button
              onClick={() => handleDelete(url.id)}
              disabled={deleting === url.id || !url.isActive}
              className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
              title="Delete URL"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      ))}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            onClick={() => fetchUrls(pagination.page - 1)}
            disabled={pagination.page === 1}
            className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-sm text-gray-600">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            onClick={() => fetchUrls(pagination.page + 1)}
            disabled={pagination.page === pagination.totalPages}
            className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}
