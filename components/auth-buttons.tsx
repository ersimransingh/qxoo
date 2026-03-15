'use client'

import { useSession, signOut } from 'next-auth/react'
import { User, LogOut, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

interface AuthButtonsProps {
  orientation?: 'row' | 'column'
  showEmail?: boolean
  className?: string
}

export function AuthButtons({
  orientation = 'row',
  showEmail = true,
  className,
}: AuthButtonsProps) {
  const { data: session, status } = useSession()
  const isColumn = orientation === 'column'

  if (status === 'loading') {
    return (
      <div
        className={cn(
          'flex items-center gap-2 text-gray-500',
          isColumn && 'justify-center',
          className
        )}
      >
        <Loader2 className="h-4 w-4 animate-spin" />
        <span className="text-sm">Loading...</span>
      </div>
    )
  }

  if (session?.user) {
    const dashboardLabel = showEmail && session.user.email ? session.user.email : 'Dashboard'

    return (
      <div
        className={cn(
          'flex items-center gap-4',
          isColumn && 'w-full flex-col items-stretch gap-3',
          className
        )}
      >
        <Link
          href="/dashboard"
          className={cn(
            'flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors',
            isColumn && 'justify-center rounded-xl border border-gray-200 bg-white px-4 py-3'
          )}
        >
          <User className="h-4 w-4" />
          <span className={cn(!isColumn && 'hidden sm:inline')}>{dashboardLabel}</span>
        </Link>
        <button
          onClick={() => signOut()}
          className={cn(
            'flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors',
            isColumn && 'justify-center border border-red-100 py-3'
          )}
        >
          <LogOut className="h-4 w-4" />
          <span className={cn(!isColumn && 'hidden sm:inline')}>Sign out</span>
        </button>
      </div>
    )
  }

  return (
    <div
      className={cn(
        'flex items-center gap-3',
        isColumn && 'w-full flex-col items-stretch',
        className
      )}
    >
      <Link
        href="/login"
        className={cn(
          'px-4 py-2 text-sm text-gray-700 hover:text-gray-900 transition-colors',
          isColumn && 'rounded-xl border border-gray-200 bg-white py-3 text-center'
        )}
      >
        Sign in
      </Link>
      <Link
        href="/register"
        className={cn(
          'px-4 py-2 text-sm bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors',
          isColumn && 'py-3 text-center'
        )}
      >
        Get started
      </Link>
    </div>
  )
}
