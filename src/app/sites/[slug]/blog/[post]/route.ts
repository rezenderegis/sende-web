import { isSendeHost } from '@/lib/sites/hosts'
import { renderBlogPost } from '@/lib/sites/blog'

const HTML_HEADERS = { 'content-type': 'text/html; charset=utf-8' }

export async function GET(req: Request, { params }: { params: { slug: string; post: string } }) {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/v1/sites/${encodeURIComponent(params.slug)}/posts/${encodeURIComponent(params.post)}`,
      { next: { revalidate: 30 } },
    )
    if (!res.ok) return new Response('Post não encontrado', { status: 404 })
    const data = await res.json()
    const onCustomDomain = !isSendeHost(req.headers.get('host') ?? '')
    return new Response(await renderBlogPost(data.site, data.post, onCustomDomain), { status: 200, headers: HTML_HEADERS })
  } catch {
    return new Response('Post não encontrado', { status: 404 })
  }
}
