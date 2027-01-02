import { isSendeHost } from '@/lib/sites/hosts'
import { renderBlogIndex } from '@/lib/sites/blog'

const HTML_HEADERS = { 'content-type': 'text/html; charset=utf-8' }

// Lista de posts publicados do blog de uma página (/blog no domínio do
// cliente, /sites/<slug>/blog dentro do sende.app.br).
export async function GET(req: Request, { params }: { params: { slug: string } }) {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/sites/${encodeURIComponent(params.slug)}/posts`, {
      next: { revalidate: 30 },
    })
    if (!res.ok) return new Response('Página não encontrada', { status: 404 })
    const data = await res.json()
    const onCustomDomain = !isSendeHost(req.headers.get('host') ?? '')
    return new Response(renderBlogIndex(data.site, data.posts, onCustomDomain), { status: 200, headers: HTML_HEADERS })
  } catch {
    return new Response('Página não encontrada', { status: 404 })
  }
}
