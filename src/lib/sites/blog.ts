import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkRehype from 'remark-rehype'
import rehypeSanitize from 'rehype-sanitize'
import rehypeStringify from 'rehype-stringify'

export interface BlogTheme {
  layout: 'simples' | 'cards' | 'revista'
  accent: string
  accentText: string
  font: string
  fontHref: string | null
}

export interface PublicSite {
  slug: string
  name: string
  domain: string | null
  theme?: BlogTheme
}

const DEFAULT_THEME: BlogTheme = {
  layout: 'simples',
  accent: '#0f766e',
  accentText: '#0f766e',
  font: '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif',
  fontHref: null,
}

// O tema vem do backend já validado; aqui conferimos de novo antes de pôr no CSS.
function safeTheme(t: BlogTheme | undefined): BlogTheme {
  if (!t) return DEFAULT_THEME
  const hex = (v: string, d: string) => (/^#[0-9a-f]{6}$/i.test(v ?? '') ? v : d)
  return {
    layout: ['simples', 'cards', 'revista'].includes(t.layout) ? t.layout : 'simples',
    accent: hex(t.accent, DEFAULT_THEME.accent),
    accentText: hex(t.accentText, DEFAULT_THEME.accentText),
    font: /^[\w\s,"'-]{1,200}$/.test(t.font ?? '') ? t.font : DEFAULT_THEME.font,
    fontHref: t.fontHref && /^https:\/\/fonts\.googleapis\.com\/[\w\-./?=&:;,+@%]{1,400}$/.test(t.fontHref) ? t.fontHref : null,
  }
}

export interface PublicPostSummary {
  slug: string
  title: string
  excerpt: string | null
  coverImageUrl: string | null
  publishedAt: string | null
  updatedAt: string
}

export interface PublicPost extends PublicPostSummary {
  content: string
}

// Markdown -> HTML. HTML cru dentro do texto é descartado e o resultado
// passa por sanitização (nada de <script>, javascript: etc.).
export async function markdownToHtml(md: string): Promise<string> {
  const file = await unified().use(remarkParse).use(remarkGfm).use(remarkRehype).use(rehypeSanitize).use(rehypeStringify).process(md)
  return String(file)
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

function safeUrl(url: string | null): string | null {
  if (!url) return null
  try {
    const u = new URL(url)
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null
  } catch {
    return null
  }
}

function fmtDate(iso: string | null): string {
  if (!iso) return ''
  return new Date(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' })
}

// Endereços do site: no domínio do cliente tudo fica na raiz; dentro do
// sende.app.br fica em /sites/<slug>.
export function siteLinks(site: PublicSite, onCustomDomain: boolean) {
  const base = onCustomDomain ? '' : `/sites/${site.slug}`
  const canonicalOrigin = site.domain ? `https://${site.domain}` : `https://sende.app.br/sites/${site.slug}`
  return {
    home: base || '/',
    blog: `${base}/blog`,
    post: (slug: string) => `${base}/blog/${slug}`,
    canonicalBlog: `${canonicalOrigin}/blog`,
    canonicalPost: (slug: string) => `${canonicalOrigin}/blog/${slug}`,
  }
}

const STYLE = `
*{box-sizing:border-box}
body{margin:0;font-family:var(--font);color:#1f2937;background:#fff;line-height:1.7}
a{color:var(--accent-text)}
header.top{border-bottom:1px solid #e5e7eb;border-top:4px solid var(--accent)}
header.top .in{max-width:var(--w);margin:0 auto;padding:18px 20px;display:flex;justify-content:space-between;align-items:center;gap:12px}
header.top a.brand{font-weight:700;color:#111827;text-decoration:none;font-size:18px}
header.top nav a{margin-left:16px;text-decoration:none;font-size:15px;font-weight:600}
main{max-width:var(--w);margin:0 auto;padding:32px 20px 64px}
h1{font-size:34px;line-height:1.25;margin:0 0 8px;color:#111827}
.meta{color:#6b7280;font-size:14px;margin-bottom:28px}
.cover{width:100%;border-radius:12px;margin:8px 0 28px}
article.post{max-width:760px;margin:0 auto}
article.post h2{font-size:24px;margin:36px 0 10px;color:#111827}
article.post h3{font-size:19px;margin:28px 0 8px}
article.post img{max-width:100%;border-radius:8px}
article.post blockquote{margin:20px 0;padding:4px 18px;border-left:4px solid var(--accent);color:#374151;background:color-mix(in srgb,var(--accent) 7%,#fff)}
article.post pre{background:#f3f4f6;padding:14px;border-radius:8px;overflow:auto}
article.post table{border-collapse:collapse;width:100%}
article.post td,article.post th{border:1px solid #e5e7eb;padding:8px}
ul.list{list-style:none;padding:0;margin:0}
ul.list li{padding:22px 0;border-bottom:1px solid #f3f4f6}
ul.list li a.t{font-size:21px;font-weight:650;color:#111827;text-decoration:none}
ul.list li a.t:hover{color:var(--accent-text)}
ul.list li p{margin:6px 0 0;color:#4b5563}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:22px}
.card{display:flex;flex-direction:column;border:1px solid #e5e7eb;border-radius:14px;overflow:hidden;text-decoration:none;color:inherit;background:#fff;transition:box-shadow .15s,transform .15s}
.card:hover{box-shadow:0 10px 24px rgba(0,0,0,.08);transform:translateY(-2px)}
.card .img{aspect-ratio:16/9;background:color-mix(in srgb,var(--accent) 14%,#fff) center/cover no-repeat;display:flex;align-items:center;justify-content:center;color:var(--accent-text);font-size:42px;font-weight:700}
.card .body{padding:16px 18px 20px}
.card h2{font-size:19px;line-height:1.35;margin:0 0 6px;color:#111827}
.card p{margin:8px 0 0;color:#4b5563;font-size:15px}
.card .meta{margin:0}
.feature{display:grid;grid-template-columns:1.3fr 1fr;gap:28px;align-items:center;text-decoration:none;color:inherit;margin-bottom:40px;padding-bottom:36px;border-bottom:1px solid #f3f4f6}
.feature .img{aspect-ratio:16/10;border-radius:14px;background:color-mix(in srgb,var(--accent) 14%,#fff) center/cover no-repeat;display:flex;align-items:center;justify-content:center;color:var(--accent-text);font-size:64px;font-weight:700}
.feature h2{font-size:30px;line-height:1.25;margin:6px 0 10px;color:#111827}
.feature p{color:#4b5563;font-size:17px;margin:0}
.tag{display:inline-block;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--accent-text)}
.empty{color:#6b7280}
footer{max-width:var(--w);margin:0 auto;padding:24px 20px;color:#9ca3af;font-size:13px;border-top:1px solid #f3f4f6}
@media (max-width:700px){h1{font-size:27px}.feature{grid-template-columns:1fr}.feature h2{font-size:24px}}
`

function layout(opts: { site: PublicSite; links: ReturnType<typeof siteLinks>; title: string; description: string; canonical: string; body: string; extraHead?: string; wide?: boolean }) {
  const { site, links } = opts
  const theme = safeTheme(site.theme)
  const vars = `:root{--accent:${theme.accent};--accent-text:${theme.accentText};--font:${theme.font};--w:${opts.wide ? '1080px' : '760px'}}`
  const fontLink = theme.fontHref
    ? `<link rel="preconnect" href="https://fonts.googleapis.com" />\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n<link rel="stylesheet" href="${escapeHtml(theme.fontHref)}" />\n`
    : ''
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(opts.title)}</title>
<meta name="description" content="${escapeHtml(opts.description)}" />
<link rel="canonical" href="${escapeHtml(opts.canonical)}" />
<meta property="og:title" content="${escapeHtml(opts.title)}" />
<meta property="og:description" content="${escapeHtml(opts.description)}" />
<meta property="og:url" content="${escapeHtml(opts.canonical)}" />
<meta property="og:site_name" content="${escapeHtml(site.name)}" />
${opts.extraHead ?? ''}
${fontLink}<style>${vars}${STYLE}</style>
</head>
<body>
<header class="top"><div class="in"><a class="brand" href="${links.home}">${escapeHtml(site.name)}</a><nav><a href="${links.home}">Início</a><a href="${links.blog}">Blog</a></nav></div></header>
<main>${opts.body}</main>
<footer>© ${new Date().getFullYear()} ${escapeHtml(site.name)}</footer>
</body>
</html>`
}

function coverStyle(p: PublicPostSummary): string {
  const url = safeUrl(p.coverImageUrl)
  return url ? ` style="background-image:url('${escapeHtml(url.replace(/'/g, '%27'))}')"` : ''
}

function initial(p: PublicPostSummary): string {
  return p.coverImageUrl && safeUrl(p.coverImageUrl) ? '' : escapeHtml((p.title.trim()[0] ?? '').toUpperCase())
}

function card(p: PublicPostSummary, href: string): string {
  return (
    `<a class="card" href="${href}"><div class="img"${coverStyle(p)}>${initial(p)}</div><div class="body">` +
    `<div class="meta">${fmtDate(p.publishedAt)}</div><h2>${escapeHtml(p.title)}</h2>` +
    (p.excerpt ? `<p>${escapeHtml(p.excerpt)}</p>` : '') +
    `</div></a>`
  )
}

export function renderBlogIndex(site: PublicSite, posts: PublicPostSummary[], onCustomDomain: boolean): string {
  const links = siteLinks(site, onCustomDomain)
  const theme = safeTheme(site.theme)
  let items: string
  if (!posts.length) {
    items = `<p class="empty">Ainda não tem nenhum post por aqui.</p>`
  } else if (theme.layout === 'cards') {
    items = `<div class="grid">${posts.map((p) => card(p, links.post(p.slug))).join('')}</div>`
  } else if (theme.layout === 'revista') {
    const [first, ...rest] = posts
    items =
      `<a class="feature" href="${links.post(first.slug)}"><div class="img"${coverStyle(first)}>${initial(first)}</div><div>` +
      `<span class="tag">Mais recente</span><h2>${escapeHtml(first.title)}</h2>` +
      `<div class="meta" style="margin-bottom:10px">${fmtDate(first.publishedAt)}</div>` +
      (first.excerpt ? `<p>${escapeHtml(first.excerpt)}</p>` : '') +
      `</div></a>` +
      (rest.length ? `<div class="grid">${rest.map((p) => card(p, links.post(p.slug))).join('')}</div>` : '')
  } else {
    items = `<ul class="list">${posts
      .map(
        (p) =>
          `<li><a class="t" href="${links.post(p.slug)}">${escapeHtml(p.title)}</a>` +
          `<div class="meta" style="margin:4px 0 0">${fmtDate(p.publishedAt)}</div>` +
          (p.excerpt ? `<p>${escapeHtml(p.excerpt)}</p>` : '') +
          `</li>`,
      )
      .join('')}</ul>`
  }
  return layout({
    site,
    links,
    title: `Blog | ${site.name}`,
    description: `Posts e novidades de ${site.name}.`,
    canonical: links.canonicalBlog,
    wide: theme.layout !== 'simples' && posts.length > 0,
    body: `<h1>Blog</h1><div class="meta">${escapeHtml(site.name)}</div>${items}`,
  })
}

export async function renderBlogPost(site: PublicSite, post: PublicPost, onCustomDomain: boolean): Promise<string> {
  const links = siteLinks(site, onCustomDomain)
  const cover = safeUrl(post.coverImageUrl)
  const html = await markdownToHtml(post.content)
  const canonical = links.canonicalPost(post.slug)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt ?? undefined,
    datePublished: post.publishedAt ?? undefined,
    dateModified: post.updatedAt,
    image: cover ?? undefined,
    mainEntityOfPage: canonical,
    publisher: { '@type': 'Organization', name: site.name },
  }
  return layout({
    site,
    links,
    title: `${post.title} | ${site.name}`,
    description: post.excerpt || post.title,
    canonical,
    extraHead:
      (cover ? `<meta property="og:image" content="${escapeHtml(cover)}" />\n` : '') +
      `<meta property="og:type" content="article" />\n<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`,
    body:
      `<article class="post"><h1>${escapeHtml(post.title)}</h1><div class="meta">${fmtDate(post.publishedAt)}</div>` +
      (cover ? `<img class="cover" src="${escapeHtml(cover)}" alt="" />` : '') +
      `${html}</article><p style="margin-top:40px"><a href="${links.blog}">← Ver todos os posts</a></p>`,
  })
}
