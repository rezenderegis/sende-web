'use client'

import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, Palette, PenLine } from 'lucide-react'
import api from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import type { Site } from '@/types'

type BlogLayout = 'simples' | 'cards' | 'revista'

interface BlogProfile {
  publico?: string | null
  tom?: string | null
  tamanho?: string | null
  chamadaFinal?: string | null
  evitar?: string | null
  observacoes?: string | null
  updatedAt?: string
}

interface BlogSettings {
  profile: BlogProfile | null
  style: { layout: BlogLayout; accent: string | null; font: string | null }
  detected: { accent: string | null; font: string | null }
  theme: { accent: string; font: string }
  fonts: string[]
}

function fontLabel(font: string | null): string {
  const first = (font ?? '').split(',')[0].replace(/["']/g, '').trim()
  return !first || /^(-apple-system|system-ui|BlinkMacSystemFont|sans-serif|serif|Segoe UI|Arial|Helvetica)$/i.test(first) ? 'padrão do sistema' : first
}

const PROFILE_FIELDS: { key: keyof BlogProfile; label: string; placeholder: string }[] = [
  { key: 'publico', label: 'Para quem você escreve', placeholder: 'Ex.: pais de crianças de 0 a 12 anos' },
  { key: 'tom', label: 'Tom', placeholder: 'Ex.: próximo e carinhoso, sem termos técnicos' },
  { key: 'tamanho', label: 'Tamanho dos posts', placeholder: 'Ex.: curto, uns 5 minutos de leitura' },
  { key: 'chamadaFinal', label: 'Como terminar o post', placeholder: 'Ex.: convite para agendar pelo WhatsApp' },
  { key: 'evitar', label: 'O que evitar', placeholder: 'Ex.: não falar de preço' },
  { key: 'observacoes', label: 'Outras preferências', placeholder: 'Opcional' },
]

const LAYOUTS: { key: BlogLayout; label: string; hint: string }[] = [
  { key: 'simples', label: 'Simples', hint: 'Lista de títulos' },
  { key: 'cards', label: 'Cards', hint: 'Grade com imagem de capa' },
  { key: 'revista', label: 'Revista', hint: 'Um destaque grande e os outros menores' },
]

function LayoutIcon({ layout, color }: { layout: BlogLayout; color: string }) {
  const bar = (w: string, key?: number) => <div key={key} className="h-1.5 rounded-full bg-gray-300" style={{ width: w }} />
  if (layout === 'simples')
    return (
      <div className="space-y-2 p-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-1">
            <div className="h-1.5 w-3/4 rounded-full" style={{ background: color }} />
            {bar('90%')}
          </div>
        ))}
      </div>
    )
  if (layout === 'cards')
    return (
      <div className="grid grid-cols-2 gap-1.5 p-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-1">
            <div className="h-5 rounded" style={{ background: color, opacity: 0.35 }} />
            {bar('80%')}
          </div>
        ))}
      </div>
    )
  return (
    <div className="space-y-1.5 p-2">
      <div className="flex gap-1.5">
        <div className="h-8 w-3/5 rounded" style={{ background: color, opacity: 0.35 }} />
        <div className="flex-1 space-y-1 pt-1">
          <div className="h-1.5 rounded-full" style={{ background: color }} />
          {bar('100%')}
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-3 rounded" style={{ background: color, opacity: 0.25 }} />
        ))}
      </div>
    </div>
  )
}

function Section({ icon, title, subtitle, children }: { icon: React.ReactNode; title: string; subtitle: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="rounded-lg border">
      <button type="button" onClick={() => setOpen(!open)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left">
        <span className="flex items-center gap-2">
          {icon}
          <span>
            <span className="block text-sm font-semibold text-gray-800">{title}</span>
            <span className="block text-xs text-muted-foreground">{subtitle}</span>
          </span>
        </span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-gray-400 transition-transform', open && 'rotate-180')} />
      </button>
      {open && <div className="border-t px-4 py-4">{children}</div>}
    </div>
  )
}

// Perfil (como os posts são escritos) e aparência do blog. Fica na aba Blog.
export function BlogSettingsPanel({ site }: { site: Site }) {
  const qc = useQueryClient()
  const key = ['blog-settings', site.id]
  const { data } = useQuery<BlogSettings>({
    queryKey: key,
    queryFn: () => api.get(`/sites-mine/${site.id}/blog-settings`).then((r) => r.data),
  })
  const [profile, setProfile] = useState<BlogProfile>({})
  const [customColor, setCustomColor] = useState('#0f766e')

  useEffect(() => {
    if (data) {
      setProfile(data.profile ?? {})
      setCustomColor(data.style.accent ?? data.theme.accent)
    }
  }, [data])

  const saveProfile = useMutation({
    mutationFn: () => {
      const body: Record<string, string | null> = {}
      for (const f of PROFILE_FIELDS) body[f.key] = (profile[f.key] as string | null | undefined)?.trim() || null
      return api.put(`/sites-mine/${site.id}/blog-settings/profile`, body).then((r) => r.data as BlogSettings)
    },
    onSuccess: (d) => {
      qc.setQueryData(key, d)
      toast({ title: 'Perfil do blog salvo', variant: 'success' })
    },
    onError: () => toast({ title: 'Erro ao salvar o perfil', variant: 'destructive' }),
  })

  const saveStyle = useMutation({
    mutationFn: (patch: Partial<BlogSettings['style']>) =>
      api.put(`/sites-mine/${site.id}/blog-settings/style`, patch).then((r) => r.data as BlogSettings),
    onSuccess: (d) => {
      qc.setQueryData(key, d)
      toast({ title: 'Aparência do blog atualizada', variant: 'success' })
    },
    onError: () => toast({ title: 'Erro ao salvar a aparência', variant: 'destructive' }),
  })

  if (!data) return null
  const hasProfile = PROFILE_FIELDS.some((f) => data.profile?.[f.key])
  const color = data.theme.accent

  return (
    <div className="mb-5 space-y-3">
      <Section
        icon={<PenLine className="h-4 w-4 text-teal-600" />}
        title="Perfil do blog"
        subtitle={hasProfile ? 'Como os posts são escritos — o Claude segue isso sem perguntar de novo' : 'Ainda não definido — o Claude pergunta no primeiro post, ou preencha aqui'}
      >
        <div className="grid gap-3 md:grid-cols-2">
          {PROFILE_FIELDS.map((f) => (
            <div key={f.key} className={f.key === 'observacoes' ? 'md:col-span-2' : ''}>
              <Label className="text-xs">{f.label}</Label>
              <Input
                value={(profile[f.key] as string | null | undefined) ?? ''}
                onChange={(e) => setProfile({ ...profile, [f.key]: e.target.value })}
                placeholder={f.placeholder}
                maxLength={f.key === 'observacoes' ? 1000 : 300}
              />
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-end">
          <Button size="sm" className="bg-teal-600 text-white hover:bg-teal-700" disabled={saveProfile.isPending} onClick={() => saveProfile.mutate()}>
            {saveProfile.isPending ? 'Salvando...' : 'Salvar perfil'}
          </Button>
        </div>
      </Section>

      <Section
        icon={<Palette className="h-4 w-4 text-teal-600" />}
        title="Aparência do blog"
        subtitle={`${LAYOUTS.find((l) => l.key === data.style.layout)?.label ?? 'Simples'} · cor ${data.style.accent ? 'personalizada' : 'da página'} · fonte ${data.style.font ?? `da página (${fontLabel(data.detected.font)})`}`}
      >
        <Label className="text-xs">Lista de posts</Label>
        <div className="mt-1.5 grid grid-cols-3 gap-2.5">
          {LAYOUTS.map((l) => (
            <button
              key={l.key}
              type="button"
              disabled={saveStyle.isPending}
              onClick={() => l.key !== data.style.layout && saveStyle.mutate({ layout: l.key })}
              className={cn(
                'overflow-hidden rounded-lg border-2 bg-white text-left transition-colors',
                data.style.layout === l.key ? 'border-teal-600' : 'border-gray-200 hover:border-gray-300',
              )}
            >
              <div className="h-16 bg-gray-50">
                <LayoutIcon layout={l.key} color={color} />
              </div>
              <div className="px-2.5 py-2">
                <p className="text-xs font-semibold text-gray-800">{l.label}</p>
                <p className="text-[11px] leading-tight text-muted-foreground">{l.hint}</p>
              </div>
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <Label className="text-xs">Cor de destaque</Label>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={saveStyle.isPending}
                onClick={() => data.style.accent && saveStyle.mutate({ accent: null })}
                className={cn(
                  'flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs',
                  !data.style.accent ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-gray-200 text-gray-600',
                )}
              >
                <span className="h-3.5 w-3.5 rounded-full border" style={{ background: data.detected.accent ?? '#0f766e' }} />
                Da página
              </button>
              <input
                type="color"
                value={customColor}
                onChange={(e) => setCustomColor(e.target.value)}
                className="h-8 w-10 cursor-pointer rounded border"
                aria-label="Escolher cor"
              />
              <Button
                size="sm"
                variant="outline"
                disabled={saveStyle.isPending || customColor.toLowerCase() === data.style.accent}
                onClick={() => saveStyle.mutate({ accent: customColor.toLowerCase() })}
              >
                Usar esta cor
              </Button>
            </div>
          </div>
          <div>
            <Label className="text-xs">Fonte</Label>
            <select
              className="mt-1.5 h-9 w-full rounded-md border bg-white px-2 text-sm"
              value={data.style.font ?? ''}
              disabled={saveStyle.isPending}
              onChange={(e) => saveStyle.mutate({ font: e.target.value || null })}
            >
              <option value="">Da página ({fontLabel(data.detected.font)})</option>
              {data.fonts.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">As mudanças aparecem no blog em até 1 minuto.</p>
      </Section>
    </div>
  )
}
