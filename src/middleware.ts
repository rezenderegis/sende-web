import { NextResponse } from 'next/server'
import { isSendeHost } from '@/lib/sites/hosts'
import type { NextRequest } from 'next/server'

const GLOBALSIX_HOSTS = ['globalsix.com.br', 'www.globalsix.com.br']
const SF_PINTURA_HOSTS = ['sfpinturaautomotivago.com.br', 'www.sfpinturaautomotivago.com.br']

// Sites estáticos mantidos no próprio repositório — não dependem do banco.
// Cada site é uma pasta em public/s/<pasta>/ com um index.html (imagens e
// outros arquivos ficam na mesma pasta, referenciados como /s/<pasta>/foto.jpg).
// Pra publicar um site novo: cria a pasta, adiciona os domínios aqui e faz deploy.
const STATIC_SITES: Record<string, string> = {
  'fabriciorezende.com.br': 'fabriciorezende',
  'www.fabriciorezende.com.br': 'fabriciorezende',
}

// Domínio principal de cada site (o primeiro cadastrado), pra redirecionar
// acessos por outros hosts e montar robots/sitemap.
const STATIC_SITE_DOMAIN: Record<string, string> = {}
for (const [domain, folder] of Object.entries(STATIC_SITES)) {
  STATIC_SITE_DOMAIN[folder] ??= domain
}

function serveStaticSite(req: NextRequest, folder: string, hostname: string) {
  const { pathname } = req.nextUrl
  const domain = STATIC_SITE_DOMAIN[folder]
  const prefix = `/s/${folder}/`

  // www e outros apelidos → domínio principal
  if (hostname !== domain) {
    return NextResponse.redirect(`https://${domain}${pathname}${req.nextUrl.search}`, 308)
  }

  if (pathname === '/') return NextResponse.rewrite(new URL(`${prefix}index.html`, req.url))

  // O próprio index acessado pelo caminho interno → endereço limpo
  if (pathname === `${prefix}index.html` || pathname === prefix) {
    return NextResponse.redirect(new URL('/', req.url), 308)
  }

  // Imagens e outros arquivos do próprio site
  if (pathname.startsWith(prefix)) return NextResponse.next()

  if (pathname === '/robots.txt') {
    return new NextResponse(`User-agent: *\nAllow: /\nSitemap: https://${domain}/sitemap.xml\n`, {
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    })
  }

  if (pathname === '/sitemap.xml') {
    return new NextResponse(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://${domain}/</loc></url></urlset>\n`,
      { headers: { 'content-type': 'application/xml; charset=utf-8' } },
    )
  }

  // Qualquer outro caminho (/login, /blog, telas do Sende...) não existe aqui.
  return NextResponse.redirect(new URL('/', req.url), 307)
}

// Caminhos que o middleware tratava antes de rodar em todas as requisições.
const LEGACY_PATHS = [/^\/$/, /^\/blog(\/|$)/, /^\/sitemap\.xml$/, /^\/BingSiteAuth\.xml$/]

// Cache em memória do processo pra não bater no backend a cada requisição —
// instâncias de Edge Middleware ficam "quentes" por um tempo entre
// requisições, então isso já reduz bastante a chamada real. TTL curto
// porque o domínio pode ser cadastrado/trocado no admin a qualquer momento.
const siteDomainCache = new Map<string, { slug: string | null; expiresAt: number }>()
const SITE_CACHE_TTL_MS = 30_000

async function resolveSiteSlug(domain: string): Promise<string | null> {
  const cached = siteDomainCache.get(domain)
  if (cached && cached.expiresAt > Date.now()) return cached.slug

  let slug: string | null = null
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/sites/by-domain/${encodeURIComponent(domain)}`)
    if (res.ok) {
      const data = await res.json()
      slug = data.slug ?? null
    }
  } catch {
    slug = null
  }

  siteDomainCache.set(domain, { slug, expiresAt: Date.now() + SITE_CACHE_TTL_MS })
  return slug
}

export async function middleware(req: NextRequest) {
  const hostname = req.headers.get('host')?.split(':')[0] ?? ''
  const isGlobalSix = GLOBALSIX_HOSTS.includes(hostname)
  const isSfPintura = SF_PINTURA_HOSTS.includes(hostname)
  const { pathname } = req.nextUrl

  // www.sende.app.br → sende.app.br (um endereço só para o Google, sem conteúdo duplicado)
  if (hostname === 'www.sende.app.br') {
    const url = req.nextUrl.clone()
    url.host = 'sende.app.br'
    url.port = ''
    url.protocol = 'https'
    return NextResponse.redirect(url, 308)
  }

  // Domínio de site estático: isolado do Sende — só serve o próprio site.
  const staticSite = STATIC_SITES[hostname]
  if (staticSite) return serveStaticSite(req, staticSite, hostname)

  // O site estático só é acessível pelo próprio domínio: /s/<pasta>/ em
  // qualquer outro host (ex: sende.app.br/s/...) redireciona pra ele.
  if (pathname.startsWith('/s/')) {
    const domain = STATIC_SITE_DOMAIN[pathname.split('/')[2]]
    return domain
      ? NextResponse.redirect(`https://${domain}/`, 308)
      : new NextResponse('Not found', { status: 404 })
  }

  // Daqui pra baixo, só os caminhos que o middleware tratava antes.
  if (!LEGACY_PATHS.some((re) => re.test(pathname))) return NextResponse.next()

  // Arquivo de verificação do Bing: cada domínio tem o seu próprio, mas o Bing
  // sempre busca em "/BingSiteAuth.xml" — então o roteamento pro arquivo certo
  // precisa acontecer aqui, independente do host ser GlobalSix ou não.
  if (pathname === '/BingSiteAuth.xml') {
    const file = isGlobalSix ? '/bing-auth/globalsix.xml' : '/bing-auth/sende.xml'
    return NextResponse.rewrite(new URL(file, req.url))
  }

  if (isSfPintura && pathname === '/') {
    return NextResponse.rewrite(new URL('/sf-pintura', req.url))
  }

  if (isGlobalSix) {
    if (pathname === '/') {
      return NextResponse.rewrite(new URL('/globalsix', req.url))
    }
    if (pathname === '/blog' || pathname.startsWith('/blog/')) {
      return NextResponse.rewrite(new URL(`/globalsix${pathname}`, req.url))
    }
    if (pathname === '/sitemap.xml') {
      return NextResponse.rewrite(new URL('/globalsix/sitemap.xml', req.url))
    }
    return NextResponse.next()
  }

  // Sites genéricos do GlobalSixPages — qualquer outro domínio apontado pra
  // esse projeto (não o próprio domínio do Sende) é resolvido contra os
  // sites cadastrados. Se não achar nada (ex: sende.app.br, localhost),
  // segue o roteamento normal sem nenhuma alteração.
  // No domínio do cliente, /blog e /blog/<post> são o blog da página dele.
  const isSitePath = pathname === '/' || pathname === '/blog' || pathname.startsWith('/blog/')
  if (isSitePath && !isSendeHost(hostname)) {
    const slug = await resolveSiteSlug(hostname)
    if (slug) {
      return NextResponse.rewrite(new URL(`/sites/${slug}${pathname === '/' ? '' : pathname}`, req.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  // Roda em tudo (menos assets internos do Next e API) porque domínios de site
  // estático precisam ser isolados em qualquer caminho. Pros outros hosts, o
  // custo é só a checagem do mapa — o resto segue LEGACY_PATHS como antes.
  matcher: ['/((?!_next/static|_next/image|api/).*)'],
}
