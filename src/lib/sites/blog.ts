import { unified } from 'unified'
import remarkParse from 'remark-parse'
import remarkGfm from 'remark-gfm'
import remarkRehype from 'remark-rehype'
import rehypeSanitize from 'rehype-sanitize'
import rehypeStringify from 'rehype-stringify'

export interface PublicSite {
  slug: string
  name: string
  domain: string | null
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
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:#1f2937;background:#fff;line-height:1.7}
a{color:#0f766e}
header.top{border-bottom:1px solid #e5e7eb}
header.top .in{max-width:760px;margin:0 auto;padding:18px 20px;display:flex;justify-content:space-between;align-items:center;gap:12px}
header.top a.brand{font-weight:700;color:#111827;text-decoration:none;font-size:18px}
header.top nav a{margin-left:16px;text-decoration:none;font-size:15px}
main{max-width:760px;margin:0 auto;padding:32px 20px 64px}
h1{font-size:34px;line-height:1.25;margin:0 0 8px;color:#111827}
.meta{color:#6b7280;font-size:14px;margin-bottom:28px}
.cover{width:100%;border-radius:12px;margin:8px 0 28px}
article.post h2{font-size:24px;margin:36px 0 10px;color:#111827}
article.post h3{font-size:19px;margin:28px 0 8px}
article.post img{max-width:100%;border-radius:8px}
article.post blockquote{margin:20px 0;padding:4px 18px;border-left:4px solid #99f6e4;color:#374151;background:#f0fdfa}
article.post pre{background:#f3f4f6;padding:14px;border-radius:8px;overflow:auto}
article.post table{border-collapse:collapse;width:100%}
article.post td,article.post th{border:1px solid #e5e7eb;padding:8px}
ul.list{list-style:none;padding:0;margin:0}
ul.list li{padding:22px 0;border-bottom:1px solid #f3f4f6}
ul.list li a.t{font-size:21px;font-weight:650;color:#111827;text-decoration:none}
ul.list li p{margin:6px 0 0;color:#4b5563}
.empty{color:#6b7280}
footer{max-width:760px;margin:0 auto;padding:24px 20px;color:#9ca3af;font-size:13px;border-top:1px solid #f3f4f6}
@media (max-width:600px){h1{font-size:27px}}
`

function layout(opts: { site: PublicSite; links: ReturnType<typeof siteLinks>; title: string; description: string; canonical: string; body: string; extraHead?: string }) {
  const { site, links } = opts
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
<style>${STYLE}</style>
</head>
<body>
<header class="top"><div class="in"><a class="brand" href="${links.home}">${escapeHtml(site.name)}</a><nav><a href="${links.home}">Início</a><a href="${links.blog}">Blog</a></nav></div></header>
<main>${opts.body}</main>
<footer>© ${new Date().getFullYear()} ${escapeHtml(site.name)}</footer>
</body>
</html>`
}

export function renderBlogIndex(site: PublicSite, posts: PublicPostSummary[], onCustomDomain: boolean): string {
  const links = siteLinks(site, onCustomDomain)
  const items = posts.length
    ? `<ul class="list">${posts
        .map(
          (p) =>
            `<li><a class="t" href="${links.post(p.slug)}">${escapeHtml(p.title)}</a>` +
            `<div class="meta" style="margin:4px 0 0">${fmtDate(p.publishedAt)}</div>` +
            (p.excerpt ? `<p>${escapeHtml(p.excerpt)}</p>` : '') +
            `</li>`,
        )
        .join('')}</ul>`
    : `<p class="empty">Ainda não tem nenhum post por aqui.</p>`
  return layout({
    site,
    links,
    title: `Blog | ${site.name}`,
    description: `Posts e novidades de ${site.name}.`,
    canonical: links.canonicalBlog,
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
