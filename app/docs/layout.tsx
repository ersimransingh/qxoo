import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'API Documentation',
  description:
    'ReDoc reference for the Qxoo URL shortener API, including shorten, analytics, and link management endpoints.',
  alternates: {
    canonical: '/docs',
  },
  openGraph: {
    title: 'Qxoo API Documentation',
    description:
      'ReDoc reference for the Qxoo URL shortener API, including shorten, analytics, and link management endpoints.',
    url: 'https://qxoo.in/docs',
  },
}

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>
}
