import type { Metadata } from 'next'
import Link from 'next/link'
import { Code2, Database, KeyRound, MapPinned, MoveRight, Search, Shield } from 'lucide-react'
import { SiteHeader } from '@/components/site-header'

export const metadata: Metadata = {
  title: 'Postal API for India | qxoo',
  description:
    'Search Indian postal offices by pincode, district, office name, and state using the qxoo Postal API.',
}

const queryParams = [
  { name: 'pincode', required: 'One of the main filters', notes: 'Exact 6-digit Indian pincode.' },
  { name: 'district', required: 'One of the main filters', notes: 'Partial district match, case-insensitive.' },
  { name: 'name', required: 'One of the main filters', notes: 'Partial post office name match, case-insensitive.' },
  { name: 'state', required: 'Optional', notes: 'Partial state filter to narrow larger result sets.' },
  { name: 'page', required: 'Optional', notes: 'Pagination page number. Defaults to `1`.' },
  { name: 'limit', required: 'Optional', notes: 'Items per page. Defaults to `20`, maximum `100`.' },
]

export default function PostalApiPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-gray-900">
      <SiteHeader currentPath="/postal-api" />

      <section className="px-4 pb-10 pt-8 sm:px-6 lg:px-10 xl:px-16">
        <div className="grid gap-8 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:grid-cols-[1.1fr_0.9fr] lg:p-12">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700">
              <MapPinned className="h-4 w-4" />
              Postal API for India
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
              Search Indian postal office records with authenticated API access.
            </h1>
            <p className="mt-5 max-w-3xl text-base leading-8 text-gray-600 sm:text-lg">
              The Postal API is built for logistics flows, checkout validation, CRM tools, and
              address search experiences that need dependable postal office data across India.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-5 py-3 font-semibold text-white transition-colors hover:bg-gray-800"
              >
                Generate API Key
                <MoveRight className="h-4 w-4" />
              </Link>
              <Link
                href="/docs"
                className="inline-flex items-center justify-center rounded-xl border border-gray-300 px-5 py-3 font-semibold text-gray-700 transition-colors hover:bg-gray-50"
              >
                Open ReDoc
              </Link>
            </div>
          </div>

          <div className="rounded-[1.75rem] bg-gray-950 p-6 text-white shadow-sm sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-300">Endpoint</p>
            <code className="mt-4 block overflow-x-auto rounded-2xl bg-white/5 px-4 py-4 text-sm text-blue-100">
              GET /api/v1/postal-offices
            </code>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <Highlight icon={<KeyRound className="h-5 w-5" />} title="API key required">
                Send `Authorization: Bearer &lt;api_key&gt;` or `X-API-Key: &lt;api_key&gt;`.
              </Highlight>
              <Highlight icon={<Search className="h-5 w-5" />} title="Filter-driven">
                At least one of `pincode`, `district`, or `name` must be provided.
              </Highlight>
              <Highlight icon={<Database className="h-5 w-5" />} title="Paginated">
                Use `page` and `limit` to iterate through larger result sets.
              </Highlight>
              <Highlight icon={<Shield className="h-5 w-5" />} title="Validated">
                Invalid or missing filters return structured 400 responses with error codes.
              </Highlight>
            </div>
          </div>
        </div>
      </section>

      <section className="px-4 py-6 sm:px-6 lg:px-10 xl:px-16">
        <div className="grid gap-6 lg:grid-cols-3">
          <InfoCard
            icon={<Code2 className="h-5 w-5" />}
            title="What it returns"
            description="Each record includes postal office details plus pagination metadata so you can build search UIs cleanly."
          />
          <InfoCard
            icon={<MapPinned className="h-5 w-5" />}
            title="Good for"
            description="Address helpers, logistics dashboards, checkout validation, support tools, and location search experiences."
          />
          <InfoCard
            icon={<Shield className="h-5 w-5" />}
            title="Authentication"
            description="API access is tied to authenticated users. Generate and manage keys from the dashboard."
          />
        </div>
      </section>

      <section className="px-4 py-10 sm:px-6 lg:px-10 xl:px-16">
        <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr]">
          <div className="rounded-[1.75rem] border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-2xl font-bold text-gray-900">Query parameters</h2>
            <div className="mt-6 space-y-4">
              {queryParams.map((param) => (
                <div key={param.name} className="rounded-2xl border border-gray-200 bg-gray-50 p-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <code className="text-sm font-semibold text-gray-900">{param.name}</code>
                    <span className="text-xs font-medium uppercase tracking-wide text-gray-500">
                      {param.required}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-gray-600">{param.notes}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-[1.75rem] border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
              <h2 className="text-2xl font-bold text-gray-900">Request format</h2>
              <pre className="mt-5 overflow-x-auto rounded-2xl bg-gray-950 p-4 text-sm leading-7 text-blue-100">
                <code>{`curl --request GET \\
  --url 'https://qxoo.in/api/v1/postal-offices?pincode=110001&limit=10' \\
  --header 'Authorization: Bearer YOUR_API_KEY'`}</code>
              </pre>
            </div>

            <div className="rounded-[1.75rem] border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
              <h2 className="text-2xl font-bold text-gray-900">Response structure</h2>
              <pre className="mt-5 overflow-x-auto rounded-2xl bg-gray-950 p-4 text-sm leading-7 text-blue-100">
                <code>{`{
  "success": true,
  "data": {
    "postalOffices": [
      {
        "name": "Connaught Place",
        "district": "New Delhi",
        "state": "Delhi",
        "pincode": "110001"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "totalPages": 1,
      "hasMore": false
    },
    "filters": {
      "pincode": "110001",
      "district": null,
      "name": null,
      "state": null
    }
  }
}`}</code>
              </pre>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

function Highlight({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-blue-200">
        {icon}
      </div>
      <h2 className="font-semibold text-white">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-gray-300">{children}</p>
    </div>
  )
}

function InfoCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode
  title: string
  description: string
}) {
  return (
    <div className="rounded-[1.75rem] border border-gray-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
        {icon}
      </div>
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
      <p className="mt-2 text-sm leading-7 text-gray-600">{description}</p>
    </div>
  )
}
