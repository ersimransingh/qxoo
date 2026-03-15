'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Link2, Menu, X } from 'lucide-react'
import { AuthButtons } from '@/components/auth-buttons'
import { cn } from '@/lib/utils'

const navigation = [
  { href: '/', label: 'Home' },
  { href: '/docs', label: 'API Docs' },
  { href: '/postal-api', label: 'Postal API' },
]

export function SiteHeader({ currentPath = '/' }: { currentPath?: string }) {
  const [isOpen, setIsOpen] = useState(false)

  const linkClassName = (href: string) =>
    cn(
      'rounded-full px-4 py-2 text-sm font-medium transition-colors',
      currentPath === href
        ? 'bg-blue-600 text-white'
        : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
    )

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200/80 bg-white/85 backdrop-blur-xl">
      <div className="px-4 sm:px-6 lg:px-10 xl:px-16">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link
            href="/"
            className="flex items-center gap-3"
            onClick={() => setIsOpen(false)}
          >
            <div className="rounded-xl bg-blue-600 p-2.5 shadow-sm">
              <Link2 className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="block text-lg font-bold text-gray-900">qxoo</span>
              <span className="block text-xs text-gray-500">Links and postal data</span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 rounded-full border border-gray-200 bg-white/90 p-1 md:flex">
            {navigation.map((item) => (
              <Link key={item.href} href={item.href} className={linkClassName(item.href)}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="hidden md:block">
            <AuthButtons />
          </div>

          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 text-gray-700 transition-colors hover:bg-gray-50 md:hidden"
            aria-expanded={isOpen}
            aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setIsOpen((open) => !open)}
          >
            {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {isOpen && (
          <div className="space-y-4 border-t border-gray-200 py-4 md:hidden">
            <nav className="flex flex-col gap-2">
              {navigation.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'rounded-2xl px-4 py-3 text-sm font-medium transition-colors',
                    currentPath === item.href
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                  )}
                  onClick={() => setIsOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
            <div className="border-t border-gray-200 pt-4">
              <AuthButtons orientation="column" showEmail={false} />
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
