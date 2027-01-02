'use client'

import { useEffect, useRef, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, X, Globe, ExternalLink, Sparkles, ArrowRight, LayoutGrid, Code2, Wand2 } from 'lucide-react'
import api from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import type { Site } from '@/types'
import {
  AskClaudeHint,
  AskClaudeOption,
  ClaudeConnectCard,
  DraftBanner,
  SiteHistory,
  SitePosts,
  SiteTabs,
  type SiteTab,
} from '@/components/sites/claude-connector'
import { DomainPanel, domainStatusBadge } from '@/components/sites/domain-panel'
import { TEMPLATES } from '@/lib/sites/templates'

const templateGroups: [string | null, typeof TEMPLATES][] = (() => {
  const groups = new Map<string | null, typeof TEMPLATES>()
  for (const t of TEMPLATES) {
    const list = groups.get(t.category) ?? []
    list.push(t)
    groups.set(t.category, list)
  }
  return Array.from(groups.entries())
})()

const CATEGORY_STYLES: Record<string, { border: string; badge: string; chipActive: string; dot: string }> = {
  'Clínica Odontológica': { border: 'hover:border-blue-400', badge: 'bg-blue-100 text-blue-700', chipActive: 'bg-blue-600 text-white border-blue-600', dot: 'bg-blue-500' },
  'Clínica Médica': { border: 'hover:border-teal-400', badge: 'bg-teal-100 text-teal-700', chipActive: 'bg-teal-600 text-white border-teal-600', dot: 'bg-teal-500' },
  'Vendas pela Internet': { border: 'hover:border-purple-400', badge: 'bg-purple-100 text-purple-700', chipActive: 'bg-purple-600 text-white border-purple-600', dot: 'bg-purple-500' },
  Infoproduto: { border: 'hover:border-orange-400', badge: 'bg-orange-100 text-orange-700', chipActive: 'bg-orange-600 text-white border-orange-600', dot: 'bg-orange-500' },
  'Bar e Restaurante': { border: 'hover:border-amber-400', badge: 'bg-amber-100 text-amber-700', chipActive: 'bg-amber-600 text-white border-amber-600', dot: 'bg-amber-500' },
  'Comércio em Geral': { border: 'hover:border-green-400', badge: 'bg-green-100 text-green-700', chipActive: 'bg-green-600 text-white border-green-600', dot: 'bg-green-500' },
  Vendas: { border: 'hover:border-gray-400', badge: 'bg-gray-100 text-gray-700', chipActive: 'bg-gray-700 text-white border-gray-700', dot: 'bg-gray-400' },
}

const CATEGORIES = templateGroups.map(([category]) => category).filter((c): c is string => !!c)

function SitePreview({ html }: { html: string }) {
  return (
    <iframe
      title="Preview"
      srcDoc={html || '<p style="font-family:sans-serif;color:#9ca3af;padding:24px;">Cole o HTML pra ver o preview aqui.</p>'}
      sandbox=""
      className="h-full w-full rounded-lg border bg-white"
    />
  )
}

function TemplateThumbnail({ html }: { html: string }) {
  return (
    <div className="relative h-36 w-full overflow-hidden rounded-t-lg bg-gray-50">
      {html ? (
        <iframe
          title="thumb"
          srcDoc={html}
          sandbox=""
          tabIndex={-1}
          style={{ width: '400%', height: '400%', transform: 'scale(0.25)', transformOrigin: 'top left', pointerEvents: 'none', border: 0 }}
        />
      ) : (
        <div className="flex h-full items-center justify-center text-xs text-gray-300">Em branco</div>
      )}
    </div>
  )
}

function TemplateGallery({ onSelect }: { onSelect: (html: string) => void }) {
  const [filter, setFilter] = useState<string | null>(null)
  const groupsToShow = filter ? templateGroups.filter(([category]) => category === filter) : templateGroups

  return (
    <div>
      <div className="mb-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilter(null)}
          className={cn(
            'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
            filter === null ? 'border-teal-600 bg-teal-600 text-white' : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300',
          )}
        >
          Todos
        </button>
        {CATEGORIES.map((category) => {
          const style = CATEGORY_STYLES[category]
          const active = filter === category
          return (
            <button
              key={category}
              type="button"
              onClick={() => setFilter(category)}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                active ? style?.chipActive : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300',
              )}
            >
              {category}
            </button>
          )
        })}
      </div>

      <div className="space-y-7">
        {groupsToShow.map(([category, templates]) => (
          <div key={category ?? 'sem-categoria'}>
            {!filter && category && (
              <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <span className={cn('h-1.5 w-1.5 rounded-full', CATEGORY_STYLES[category]?.dot)} />
                {category}
              </p>
            )}
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
              {templates.map((t) => {
                const style = t.category ? CATEGORY_STYLES[t.category] : undefined
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => onSelect(t.html)}
                    className={cn(
                      'group overflow-hidden rounded-lg border-2 border-gray-200 bg-white text-left shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-lg',
                      style?.border,
                    )}
                  >
                    <TemplateThumbnail html={t.html} />
                    <div className="space-y-1.5 p-2.5">
                      <p className="truncate text-xs font-semibold text-gray-800">{t.label}</p>
                      {t.category && (
                        <span className={cn('inline-block rounded-full px-2 py-0.5 text-[10px] font-medium', style?.badge)}>
                          {t.category}
                        </span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function SiteForm({
  initial,
  onCancel,
  onSubmit,
  isPending,
}: {
  initial?: { name: string; slug: string; content: string }
  onCancel: () => void
  onSubmit: (data: { name: string; slug: string; content: string; domain?: string }) => void
  isPending: boolean
}) {
  const [domain, setDomain] = useState('')
  const [name, setName] = useState(initial?.name ?? '')
  const [slug, setSlug] = useState(initial?.slug ?? '')
  const [slugTouched, setSlugTouched] = useState(!!initial)
  const [content, setContent] = useState(initial?.content ?? '')
  const [started, setStarted] = useState(!!initial)
  const [focusCodeOnMount, setFocusCodeOnMount] = useState(false)
  const [aiPrompt, setAiPrompt] = useState('')
  const [generating, setGenerating] = useState(false)
  const [mobileTab, setMobileTab] = useState<'code' | 'preview'>('code')
  const codeRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (started && focusCodeOnMount) {
      codeRef.current?.focus()
      setFocusCodeOnMount(false)
    }
  }, [started, focusCodeOnMount])

  function handleNameChange(value: string) {
    setName(value)
    if (!slugTouched) {
      setSlug(
        value
          .toLowerCase()
          .normalize('NFD')
          .replace(/[̀-ͯ]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, ''),
      )
    }
  }

  function applyGeneratedHtml(html: string) {
    setContent(html)
    setStarted(true)
    if (!name.trim()) {
      const match = html.match(/<title>([^<]*)<\/title>/i)
      if (match?.[1]?.trim()) handleNameChange(match[1].trim())
    }
  }

  function pickTemplate(html: string) {
    setContent(html)
    setStarted(true)
  }

  function startBlank() {
    setFocusCodeOnMount(true)
    setStarted(true)
  }

  // Serve tanto pra gerar do zero (content vazio) quanto pra pedir ajuste
  // sobre o que já existe (template escolhido, HTML colado ou já gerado
  // antes) — o backend decide o modo com base em currentHtml estar
  // preenchido ou não.
  async function handleAiAction() {
    if (!aiPrompt.trim()) return
    setGenerating(true)
    try {
      const res = await api.post('/sites-mine/generate', { prompt: aiPrompt, currentHtml: content || undefined })
      applyGeneratedHtml(res.data.html)
      setAiPrompt('')
      toast({ title: content ? 'Ajuste aplicado — confira o preview' : 'Página gerada — revise o conteúdo antes de salvar', variant: 'success' })
    } catch (err: any) {
      toast({ title: err?.response?.data?.message || 'Erro ao gerar com IA', variant: 'destructive' })
    } finally {
      setGenerating(false)
    }
  }

  if (!started) {
    return (
      <div className="space-y-8">
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          <div className="flex flex-col rounded-2xl bg-gradient-to-br from-violet-600 via-indigo-600 to-teal-500 p-6 text-white shadow-lg transition-shadow hover:shadow-xl">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="h-6 w-6" />
              <h2 className="text-lg font-bold">Criar com IA</h2>
            </div>
            <div className="mb-4 flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-white/90">
              <span className="rounded-full bg-white/20 px-2.5 py-1">1. Descreva</span>
              <ArrowRight className="h-3 w-3" />
              <span className="rounded-full bg-white/20 px-2.5 py-1">2. Gerar</span>
              <ArrowRight className="h-3 w-3" />
              <span className="rounded-full bg-white/20 px-2.5 py-1">3. Ver e ajustar</span>
            </div>
            <Textarea
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Ex: página de vendas pra uma barbearia masculina, tom moderno, com seção de serviços e botão de agendar no WhatsApp"
              className="h-28 flex-1 border-white/30 bg-white/10 text-sm text-white placeholder:text-white/60 focus-visible:ring-white"
            />
            <Button
              type="button"
              className="mt-3 w-full bg-white font-semibold text-indigo-700 hover:bg-white/90"
              disabled={!aiPrompt.trim() || generating}
              onClick={handleAiAction}
            >
              {generating ? 'Gerando sua página...' : 'Gerar página com IA'}
            </Button>
          </div>

          <div className="flex flex-col rounded-2xl border-2 border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-6 shadow-sm transition-shadow hover:shadow-md">
            <div className="mb-3 flex items-center gap-2 text-amber-700">
              <LayoutGrid className="h-6 w-6" />
              <h2 className="text-lg font-bold text-gray-800">Escolher um modelo</h2>
            </div>
            <p className="text-sm text-gray-600">
              20 modelos prontos (clínicas, vendas, infoproduto, bar/restaurante, comércio). Escolha um e, se quiser,
              refine com IA depois — dentro do editor.
            </p>
            <div className="mt-4 flex-1" />
            <p className="text-xs font-medium text-amber-700">↓ Veja a galeria completa logo abaixo</p>
          </div>

          <div className="flex flex-col rounded-2xl border-2 border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
            <div className="mb-3 flex items-center gap-2 text-slate-700">
              <Code2 className="h-6 w-6" />
              <h2 className="text-lg font-bold text-gray-800">Colar meu HTML</h2>
            </div>
            <p className="text-sm text-gray-600">Já tem o código pronto (exportado de outro editor, feito à mão)? Cole direto e veja o preview na hora.</p>
            <div className="flex-1" />
            <Button type="button" variant="outline" className="mt-4 border-slate-300" onClick={startBlank}>
              Colar código
            </Button>
          </div>

          <AskClaudeOption />
        </div>

        <div>
          <h2 className="mb-3 text-lg font-semibold text-gray-800">Galeria de modelos</h2>
          <TemplateGallery onSelect={pickTemplate} />
        </div>

        <div className="flex justify-end">
          <Button variant="outline" onClick={onCancel}>Cancelar</Button>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-xl border bg-white p-6 md:p-8">
      {!initial && (
        <button type="button" onClick={() => setStarted(false)} className="mb-4 text-xs font-medium text-teal-600 hover:underline">
          ← Voltar pras opções de início
        </button>
      )}

      <div className="grid gap-4 md:grid-cols-2 md:max-w-2xl">
        <div>
          <Label>Nome da página</Label>
          <Input value={name} onChange={(e) => handleNameChange(e.target.value)} placeholder="Ex: Loja da Maria" />
        </div>
        <div>
          <Label>Slug (identificador interno)</Label>
          <Input
            value={slug}
            onChange={(e) => {
              setSlugTouched(true)
              setSlug(e.target.value)
            }}
            placeholder="loja-da-maria"
          />
        </div>
        {!initial && (
          <div className="md:col-span-2">
            <Label>Domínio próprio (opcional)</Label>
            <Input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="minhaempresa.com.br — se ainda não tiver, deixe vazio" />
            <p className="mt-1 text-xs text-muted-foreground">
              Depois de salvar, mostramos os registros para criar no Registro.br. Dá para ligar depois também, na aba Domínio.
            </p>
          </div>
        )}
      </div>

      <div className="mt-5 rounded-xl border-2 border-violet-200 bg-gradient-to-br from-violet-50 to-indigo-50 p-5 shadow-sm">
        <div className="mb-1.5 flex items-center gap-2">
          <Wand2 className="h-5 w-5 text-violet-600" />
          <Label className="!mb-0 text-sm font-semibold text-violet-900">
            {content.trim() ? 'Pedir ajuste à IA' : 'Gerar com IA'}
          </Label>
        </div>
        <p className="mb-3 text-xs text-violet-700/80">
          {content.trim()
            ? 'Descreva o que quer mudar (ex: "deixe o botão verde", "troque o título pra X") — a IA edita o HTML atual preservando o resto.'
            : 'Descreva o negócio e o que a página deve ter — a IA gera o HTML completo.'}
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Textarea
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder={content.trim() ? 'Ex: deixe as cores mais vivas e troque o título' : 'Ex: página de vendas pra uma barbearia masculina...'}
            className="h-20 flex-1 border-violet-200 bg-white text-sm"
          />
          <Button
            type="button"
            className="shrink-0 bg-violet-600 text-white hover:bg-violet-700 sm:h-20"
            disabled={!aiPrompt.trim() || generating}
            onClick={handleAiAction}
          >
            {generating ? 'Aplicando...' : content.trim() ? 'Aplicar ajuste' : 'Gerar página'}
          </Button>
        </div>
      </div>

      {/* Abaixo de lg (a maioria dos tablets), código e preview empilhados em
          68vh cada ficava muito espremido — exige scroll pra ver um e outro.
          Abaixo desse breakpoint troca pra abas (só um visível por vez, em
          vez de dividir a tela); no desktop continua lado a lado. */}
      <div className="mt-5 flex gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileTab('code')}
          className={cn(
            'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
            mobileTab === 'code' ? 'bg-teal-600 text-white' : 'bg-gray-100 text-gray-600',
          )}
        >
          Código
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('preview')}
          className={cn(
            'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
            mobileTab === 'preview' ? 'bg-teal-600 text-white' : 'bg-gray-100 text-gray-600',
          )}
        >
          Preview
        </button>
      </div>

      <div className="mt-3 grid gap-5 lg:mt-5 lg:grid-cols-2">
        <div className={mobileTab === 'code' ? '' : 'hidden lg:block'}>
          <Label className="hidden lg:block">Código HTML da página</Label>
          <Textarea
            ref={codeRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Cole aqui o HTML completo da página..."
            className="mt-1.5 h-[75vh] min-h-[480px] resize-none font-mono text-sm lg:h-[68vh]"
          />
        </div>
        <div className={mobileTab === 'preview' ? '' : 'hidden lg:block'}>
          <Label className="hidden lg:block">Preview</Label>
          <div className="mt-1.5 h-[75vh] min-h-[480px] lg:h-[68vh]">
            <SitePreview html={content} />
          </div>
        </div>
      </div>

      <div className="mt-5 flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>Cancelar</Button>
        <Button
          className="bg-teal-600 text-white hover:bg-teal-700"
          disabled={!name.trim() || !slug.trim() || isPending}
          onClick={() => onSubmit({ name, slug, content, domain: domain.trim() || undefined })}
        >
          {isPending ? 'Salvando...' : 'Salvar'}
        </Button>
      </div>
    </div>
  )
}

export default function MyPagePage() {
  const qc = useQueryClient()
  const [showCreate, setShowCreate] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const { data: sites = [], isLoading } = useQuery<Site[]>({
    queryKey: ['my-sites'],
    queryFn: () => api.get('/sites-mine').then((r) => r.data),
  })

  const [tab, setTab] = useState<SiteTab>('page')
  // Ao editar, busca a página de novo (traz rascunho e link de prévia e
  // garante que o conteúdo é o mais recente, inclusive o que o Claude mudou).
  const { data: editingSite = null, refetch: refetchEditing } = useQuery<Site | null>({
    queryKey: ['my-site', editingId],
    queryFn: () => api.get(`/sites-mine/${editingId}`).then((r) => r.data),
    enabled: !!editingId,
  })

  const createMutation = useMutation({
    mutationFn: async ({ domain, ...data }: { name: string; slug: string; content: string; domain?: string }) => {
      const res = await api.post('/sites-mine', data)
      let domainError: string | null = null
      if (domain) {
        try {
          await api.put(`/sites-mine/${res.data.id}/domain`, { domain })
        } catch (err: any) {
          const m = err?.response?.data?.message
          domainError = (Array.isArray(m) ? m.join('; ') : m) || 'Não deu para ligar o domínio'
        }
      }
      return { site: res.data as Site, withDomain: !!domain, domainError }
    },
    onSuccess: ({ site, withDomain, domainError }) => {
      qc.invalidateQueries({ queryKey: ['my-sites'] })
      setShowCreate(false)
      if (domainError) toast({ title: `Página criada, mas o domínio não foi ligado: ${domainError}`, variant: 'destructive' })
      else toast({ title: 'Página criada', variant: 'success' })
      if (withDomain) {
        // Já abre a aba Domínio com os registros de DNS para criar.
        setTab('domain')
        setEditingId(site.id)
      }
    },
    onError: (err: any) => toast({ title: err?.response?.data?.message || 'Erro ao criar página', variant: 'destructive' }),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, ...data }: { id: string; name: string; content: string; baseContentUpdatedAt?: string }) =>
      api.patch(`/sites-mine/${id}`, data),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: ['my-sites'] })
      qc.invalidateQueries({ queryKey: ['my-site', vars.id] })
      qc.invalidateQueries({ queryKey: ['site-versions', vars.id] })
      setEditingId(null)
      toast({ title: 'Página atualizada', variant: 'success' })
    },
    onError: (err: any) => {
      if (err?.response?.status === 409) {
        // Alguém (ex.: o Claude) publicou enquanto a página estava aberta.
        if (confirm(`${err.response.data?.message}\n\nRecarregar agora? O que você mudou aqui será perdido — copie antes se precisar.`)) {
          refetchEditing()
        }
        return
      }
      toast({ title: err?.response?.data?.message || 'Erro ao atualizar', variant: 'destructive' })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/sites-mine/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-sites'] })
      toast({ title: 'Página removida' })
    },
    onError: () => toast({ title: 'Erro ao remover', variant: 'destructive' }),
  })

  const isEditing = showCreate || !!editingId

  return (
    <div className={isEditing ? 'p-4 md:p-8' : 'p-4 md:p-8 max-w-4xl'}>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-teal-900">Minhas Páginas</h1>
          <p className="text-sm text-muted-foreground">
            {isEditing
              ? 'Edite o conteúdo com calma — nada é publicado até você clicar em Salvar.'
              : 'Crie e edite suas páginas e o blog de cada uma — e ligue o seu domínio na aba Domínio.'}
          </p>
        </div>
        {!isEditing && (
          <Button className="bg-teal-600 text-white hover:bg-teal-700" onClick={() => setShowCreate(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            Nova página
          </Button>
        )}
      </div>

      {!isEditing && <ClaudeConnectCard />}

      {showCreate && (
        <SiteForm
          onCancel={() => setShowCreate(false)}
          onSubmit={(data) => createMutation.mutate(data)}
          isPending={createMutation.isPending}
        />
      )}

      {editingId && !editingSite && <p className="text-sm text-muted-foreground">Carregando página...</p>}

      {editingSite && (
        <>
          <DraftBanner site={editingSite} />
          <AskClaudeHint site={editingSite} />
          <SiteTabs tab={tab} onChange={setTab} />
          {tab === 'page' && (
            <SiteForm
              key={`${editingSite.id}-${editingSite.contentUpdatedAt ?? ''}`}
              initial={{ name: editingSite.name, slug: editingSite.slug, content: editingSite.content }}
              onCancel={() => setEditingId(null)}
              onSubmit={(data) =>
                updateMutation.mutate({
                  id: editingSite.id,
                  name: data.name,
                  content: data.content,
                  baseContentUpdatedAt: editingSite.contentUpdatedAt,
                })
              }
              isPending={updateMutation.isPending}
            />
          )}
          {tab === 'blog' && <SitePosts site={editingSite} />}
          {tab === 'history' && <SiteHistory site={editingSite} />}
          {tab === 'domain' && <DomainPanel site={editingSite} />}
          {tab !== 'page' && (
            <div className="mt-4 flex justify-end">
              <Button variant="outline" onClick={() => setEditingId(null)}>
                Voltar para a lista
              </Button>
            </div>
          )}
        </>
      )}

      {!isEditing &&
        (isLoading ? (
          <p className="text-sm text-muted-foreground">Carregando...</p>
        ) : sites.length === 0 ? (
          <div className="rounded-lg border border-dashed bg-gray-50/60 p-8 text-center">
            <Globe className="mx-auto mb-3 h-8 w-8 text-gray-300" />
            <p className="text-sm font-medium text-gray-700">Você ainda não tem nenhuma página criada</p>
            <p className="mx-auto mt-1.5 max-w-sm text-xs text-muted-foreground">
              Clique em "Nova página", comece de um modelo, com IA ou colando o HTML, e salve. A página já fica no ar num
              endereço provisório — e, se você tiver um domínio, é só ligar na aba Domínio.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {sites.map((site) => (
              <div key={site.id} className="flex items-center justify-between gap-3 rounded-lg border bg-white p-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-gray-900">{site.name}</p>
                    <span className={site.isActive ? 'rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-medium text-teal-700' : 'rounded-full bg-gray-200 px-2 py-0.5 text-[11px] font-medium text-gray-600'}>
                      {site.isActive ? 'Ativa' : 'Inativa'}
                    </span>
                    {site.draftContent != null && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                        Rascunho {site.draftSource === 'claude' ? 'do Claude' : ''} pendente
                      </span>
                    )}
                  </div>
                  {site.domain && site.domainManaged && site.domainStatus !== 'active' && (
                    <div className="mt-1">{domainStatusBadge(site.domainStatus)}</div>
                  )}
                  {site.domain ? (
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
                      <a
                        href={`https://${site.domain}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 text-teal-600 hover:underline"
                      >
                        {site.domain} <ExternalLink className="h-3 w-3" />
                      </a>
                      <a
                        href={`/sites/${site.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-1 text-gray-500 hover:underline"
                      >
                        Provisório: sende.app.br/sites/{site.slug} <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  ) : (
                    <a
                      href={`/sites/${site.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-0.5 flex items-center gap-1 text-xs text-amber-600 hover:underline"
                    >
                      Provisório: sende.app.br/sites/{site.slug} (sem domínio ainda) <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setTab('page')
                      setEditingId(site.id)
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (confirm(`Remover a página "${site.name}"? Essa ação não pode ser desfeita.`)) {
                        deleteMutation.mutate(site.id)
                      }
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-500" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ))}
    </div>
  )
}
