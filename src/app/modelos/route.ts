import { TEMPLATES } from '@/lib/sites/templates'

// Lista dos modelos de página (sem o HTML), lida pelo conector do Claude.
export const dynamic = 'force-static'

export function GET() {
  const list = TEMPLATES.filter((t) => t.html).map(({ key, label, description, category }) => ({
    key,
    label,
    description,
    category,
    preview: `/modelos/${key}`,
  }))
  return Response.json(list, { headers: { 'x-robots-tag': 'noindex' } })
}
