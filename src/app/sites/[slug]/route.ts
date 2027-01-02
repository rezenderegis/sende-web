import { isSendeHost, SANDBOX_CSP } from '@/lib/sites/hosts'

const UNAVAILABLE_HTML = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow" />
<title>Página indisponível</title>
<style>
  body { margin:0; min-height:100vh; display:flex; flex-direction:column; align-items:center; justify-content:center; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; background:#fff; color:#111; text-align:center; padding:24px; }
  p { margin-top:8px; color:#6b7280; font-size:14px; }
</style>
</head>
<body>
<h1 style="font-size:20px;font-weight:600;margin:0;">Página temporariamente indisponível</h1>
<p>Volte mais tarde ou entre em contato pra mais informações.</p>
</body>
</html>`

const HTML_HEADERS = { 'content-type': 'text/html; charset=utf-8' }

const DRAFT_BANNER = `<div style="position:fixed;left:12px;bottom:12px;z-index:2147483647;background:#111827;color:#fff;font:600 13px/1.3 -apple-system,BlinkMacSystemFont,sans-serif;padding:8px 12px;border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,.25)">Prévia do rascunho — ainda não publicado</div>`

function withDraftBanner(html: string): string {
  return /<\/body>/i.test(html) ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, `${DRAFT_BANNER}</body>`) : html + DRAFT_BANNER
}

// Serve o HTML colado pelo cliente como está — não passa pela árvore React
// (o conteúdo é um documento HTML completo, não um fragmento pra injetar em
// componente). Isso também dá controle total do status HTTP: 404 de
// verdade quando o site está desativado ou não existe, igual decidimos pras
// landing pages fixas (notFound()) — aqui simplesmente devolvendo status 404.
//
// ?rascunho=<token> mostra o rascunho pendente (link de prévia que o Claude
// devolve), sem cache e fora do Google.
export async function GET(req: Request, { params }: { params: { slug: string } }) {
  const unavailable = () => new Response(UNAVAILABLE_HTML, { status: 404, headers: HTML_HEADERS })
  const host = req.headers.get('host') ?? ''
  // Dentro do sende.app.br a página roda isolada (ver SANDBOX_CSP).
  const isolation: Record<string, string> = isSendeHost(host) ? { 'content-security-policy': SANDBOX_CSP } : {}
  const draftToken = new URL(req.url).searchParams.get('rascunho')
  const base = `${process.env.NEXT_PUBLIC_API_URL}/api/v1/sites/${encodeURIComponent(params.slug)}`

  try {
    if (draftToken) {
      const res = await fetch(`${base}/draft?token=${encodeURIComponent(draftToken)}`, { cache: 'no-store' })
      if (!res.ok) return unavailable()
      const site = await res.json()
      return new Response(withDraftBanner(site.content ?? ''), {
        status: 200,
        headers: { ...HTML_HEADERS, ...isolation, 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' },
      })
    }

    const res = await fetch(base, { next: { revalidate: 30 } })
    if (!res.ok) return unavailable()

    const site = await res.json()
    if (!site.isActive) return unavailable()

    return new Response(site.content, { status: 200, headers: { ...HTML_HEADERS, ...isolation } })
  } catch {
    return unavailable()
  }
}
