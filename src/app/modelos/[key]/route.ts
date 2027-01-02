import { TEMPLATES } from '@/lib/sites/templates'
import { SANDBOX_CSP } from '@/lib/sites/hosts'

// Visualização de um modelo de página (link que o Claude mostra para a
// pessoa escolher). Roda isolado, como as páginas dos clientes.
export const dynamicParams = false

export function generateStaticParams() {
  return TEMPLATES.filter((t) => t.html).map((t) => ({ key: t.key }))
}

export function GET(_req: Request, { params }: { params: { key: string } }) {
  const t = TEMPLATES.find((x) => x.key === params.key && x.html)
  if (!t) return new Response('Modelo não encontrado', { status: 404 })
  return new Response(t.html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'content-security-policy': SANDBOX_CSP,
      'x-robots-tag': 'noindex',
    },
  })
}
