import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/docs'],
        disallow: ['/api/', '/dashboard', '/login', '/register'],
      },
    ],
    sitemap: 'https://qxoo.in/sitemap.xml',
    host: 'https://qxoo.in',
  }
}
