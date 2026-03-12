'use client'

import { useSession, signIn, signOut } from 'next-auth/react'
import { User, LogOut, Loader2 } from 'lucide-react'
import Link from 'next/link'

export function AuthButtons() {
  const { data: session, status } = useSession()

  if (status === 'loading') {
    return (
      <div className="flex items-center gap-2 text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span className="text-sm">Loading...</span>
      </div>
    )
  }

  if (session?.user) {
    return (
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
        >
          <User className="h-4 w-4" />
          <span className="hidden sm:inline">{session.user.email}</span>
        </Link>
        <button
          onClick={() => signOut()}
          className="flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    )
  }

  return (
    <div className="flex items-center gap-3">
      <Link
        href="/login"
        className="px-4 py-2 text-sm text-gray-700 hover:text-gray-900 transition-colors"
      >
        Sign in
      </Link>
      <Link
        href="/register"
        className="px-4 py-2 text-sm bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors"
      >
        Get started
      </Link>
    </div>
  )
}
