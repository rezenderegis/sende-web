import type { MetadataRoute } from 'next'
import { headers } from 'next/headers'

const SITEMAPS: Record<string, string> = {
  'globalsix.com.br': 'https://www.globalsix.com.br/sitemap.xml',
  'www.globalsix.com.br': 'https://www.globalsix.com.br/sitemap.xml',
}

// Cada domínio lista só o próprio sitemap (o Sende e a GlobalSix saem do mesmo projeto).
export default function robots(): MetadataRoute.Robots {
  const host = headers().get('host')?.split(':')[0] ?? ''
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        '/oauth/',
        '/my-page',
        '/modelos',
        '/admin',
        '/admin/',
        '/dashboard',
        '/conversations',
        '/contacts',
        '/broadcasts',
        '/leads',
        '/sales',
        '/automations',
        '/agenda',
        '/settings',
        '/settings/',
        '/usage',
        '/login',
        '/register',
      ],
    },
    sitemap: SITEMAPS[host] ?? 'https://sende.app.br/sitemap.xml',
  }
}
