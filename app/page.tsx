import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, BarChart3, Code2, Shield, Sparkles, Zap } from 'lucide-react'
import { UrlShortener } from '@/components/url-shortener'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = {
  title: 'URL Shortener for Branded, Trackable Links',
  description:
    'Create short URLs, custom aliases, and trackable links with Qxoo. Built for fast sharing, analytics, and API-driven automation.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Qxoo URL Shortener',
    description:
      'Create branded short links, manage API access, and track clicks from one URL shortening platform.',
    url: 'https://qxoo.in',
  },
  twitter: {
    title: 'Qxoo URL Shortener',
    description:
      'Create branded short links, manage API access, and track clicks from one URL shortening platform.',
  },
}

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Qxoo',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  url: 'https://qxoo.in',
  description:
    'Qxoo is a URL shortener for creating short links, managing custom aliases, and tracking clicks.',
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
}

export default function Home() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.12),_transparent_28%),linear-gradient(180deg,_#f8fbff_0%,_#ffffff_48%,_#f8fafc_100%)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <SiteHeader currentPath="/" />

      <section className="px-4 pb-12 pt-8 sm:px-6 lg:px-10 xl:px-16">
        <div className="grid gap-8 rounded-[2rem] border border-blue-100 bg-white/85 p-6 shadow-[0_30px_80px_-40px_rgba(37,99,235,0.45)] backdrop-blur sm:p-8 lg:grid-cols-[1.1fr_0.9fr] lg:p-12">
          <div className="flex flex-col justify-center">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700">
              <Sparkles className="h-4 w-4" />
              URL shortener for clean, trackable links
            </div>
            <h1 className="mt-6 text-4xl font-bold tracking-tight text-gray-950 sm:text-5xl xl:text-6xl">
              Create short URLs with analytics, custom codes, and API access.
            </h1>
            <p className="mt-6 max-w-3xl text-base leading-8 text-gray-600 sm:text-lg">
              Qxoo helps teams shorten long links, manage branded aliases, and monitor click
              performance from one fast URL shortener. Use the dashboard for daily work or the API
              for automation.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white transition-colors hover:bg-blue-700"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/docs"
                className="inline-flex items-center justify-center rounded-xl border border-gray-300 px-5 py-3 font-semibold text-gray-700 transition-colors hover:bg-gray-50"
              >
                View API Docs
              </Link>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              <Metric label="Short links created fast" value="Seconds" />
              <Metric label="Custom aliases supported" value="Branded" />
              <Metric label="Responsive experience" value="Mobile-first" />
            </div>
          </div>

          <div className="rounded-[1.75rem] border border-gray-200 bg-white p-5 shadow-sm sm:p-6 lg:p-8">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-blue-600">Try it now</p>
                <h2 className="text-2xl font-bold text-gray-900">Create a branded short URL</h2>
              </div>
              <div className="hidden rounded-2xl bg-gray-100 px-4 py-2 text-sm text-gray-600 sm:block">
                Fast, secure, and trackable
              </div>
            </div>
            <UrlShortener />
          </div>
        </div>
      </section>

      <section className="px-4 py-12 sm:px-6 lg:px-10 xl:px-16">
        <div className="grid gap-5 lg:grid-cols-3">
          <FeatureCard
            icon={<Zap className="h-6 w-6" />}
            title="Lightning Fast"
            description="Generate short links instantly with a streamlined creation flow built for heavy sharing."
          />
          <FeatureCard
            icon={<Shield className="h-6 w-6" />}
            title="Secure by Default"
            description="Protected API access, hashed IP handling, and clean account controls for repeat usage."
          />
          <FeatureCard
            icon={<BarChart3 className="h-6 w-6" />}
            title="Track and Measure"
            description="Monitor link performance and keep your campaign URLs organized inside the dashboard."
          />
        </div>
      </section>

      <section className="px-4 pb-16 sm:px-6 lg:px-10 xl:px-16">
        <div className="grid gap-6 rounded-[2rem] bg-gray-950 px-6 py-8 text-white sm:px-8 lg:grid-cols-[1fr_0.9fr] lg:px-10">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-blue-300">
              API-first workflows
            </p>
            <h2 className="mt-3 text-3xl font-bold">
              Ship short-link creation and analytics from one focused platform.
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-gray-300 sm:text-base">
              Qxoo keeps the product centered on URL shortening: create links, manage custom codes,
              inspect performance, and integrate the workflow into your own tools through the API.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/docs"
                className="inline-flex items-center justify-center rounded-xl bg-white px-5 py-3 font-semibold text-gray-950 transition-colors hover:bg-gray-100"
              >
                Browse API Reference
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center justify-center rounded-xl border border-white/20 px-5 py-3 font-semibold text-white transition-colors hover:bg-white/10"
              >
                Create Free Account
              </Link>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <InfoTile
              icon={<Code2 className="h-5 w-5" />}
              title="REST API"
              description="Shorten URLs, fetch link data, and automate workflows from documented endpoints."
            />
            <InfoTile
              icon={<ArrowRight className="h-5 w-5" />}
              title="Ready to use"
              description="Open the dashboard for day-to-day work or jump straight into the ReDoc reference."
            />
          </div>
        </div>
      </section>

      <footer className="border-t border-gray-200 px-4 py-8 sm:px-6 lg:px-10 xl:px-16">
        <div className="text-center text-sm text-gray-500">
          <p>&copy; {new Date().getFullYear()} qxoo.in - URL Shortener. All rights reserved.</p>
        </div>
      </footer>
    </main>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-5">
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="mt-1 text-sm text-gray-600">{label}</p>
    </div>
  )
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode
  title: string
  description: string
}) {
  return (
    <div className="rounded-[1.75rem] border border-gray-200 bg-white p-6 shadow-sm transition-transform hover:-translate-y-1">
      <div className="mb-4 w-fit rounded-2xl bg-blue-100 p-3 text-blue-600">
        {icon}
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 leading-7">{description}</p>
    </div>
  )
}

function InfoTile({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode
  title: string
  description: string
}) {
  return (
    <div className="rounded-[1.5rem] border border-white/10 bg-white/5 p-5">
      <div className="mb-3 w-fit rounded-xl bg-white/10 p-3 text-blue-200">{icon}</div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-gray-300">{description}</p>
    </div>
  )
}
