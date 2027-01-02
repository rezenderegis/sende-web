'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bot, Check, Copy, ExternalLink, Globe, History, Newspaper, Pencil, Plus, RotateCcw, Trash2, X } from 'lucide-react'
import api from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import type { ClaudeConnection, Site, SitePost, SiteVersion } from '@/types'
import { BlogSettingsPanel } from './blog-settings'

export const MCP_URL = `${process.env.NEXT_PUBLIC_API_URL}/mcp`

function errMsg(err: any, fallback: string): string {
  const m = err?.response?.data?.message
  return (Array.isArray(m) ? m.join('; ') : m) || fallback
}

function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return ''
  return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function timeAgo(iso: string | null | undefined): string {
  if (!iso) return 'nunca'
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (min < 1) return 'agora'
  if (min < 60) return `há ${min} min`
  const h = Math.round(min / 60)
  if (h < 24) return `há ${h} h`
  const d = Math.round(h / 24)
  return `há ${d} dia${d > 1 ? 's' : ''}`
}

export function publicSiteUrl(site: Pick<Site, 'slug' | 'domain'>): string {
  return site.domain ? `https://${site.domain}` : `/sites/${site.slug}`
}

function CopyButton({ text, label = 'Copiar' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        } catch {
          toast({ title: 'Não deu para copiar — selecione o texto e copie manualmente', variant: 'destructive' })
        }
      }}
    >
      {copied ? <Check className="mr-1 h-3.5 w-3.5" /> : <Copy className="mr-1 h-3.5 w-3.5" />}
      {copied ? 'Copiado' : label}
    </Button>
  )
}

// --- Topo de Minhas Páginas: conectar ao Claude (uma vez por empresa) ---

export function ClaudeConnectCard() {
  const qc = useQueryClient()
  const [open, setOpen] = useState(false)
  const { data: connections = [], isLoading } = useQuery<ClaudeConnection[]>({
    queryKey: ['claude-connections'],
    queryFn: () => api.get('/claude-connector/connections').then((r) => r.data),
  })

  const revoke = useMutation({
    mutationFn: (id: string) => api.delete(`/claude-connector/connections/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['claude-connections'] })
      toast({ title: 'Claude desconectado' })
    },
    onError: () => toast({ title: 'Erro ao desconectar', variant: 'destructive' }),
  })

  const connected = connections.length > 0
  const lastUse = connections.map((c) => c.lastUsedAt).filter(Boolean).sort().pop() ?? null

  return (
    <div className="mb-6 rounded-xl border-2 border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Bot className="h-5 w-5 text-orange-600" />
          <div>
            <p className="text-sm font-semibold text-gray-900">
              Claude:{' '}
              {isLoading ? '...' : connected ? (
                <span className="text-teal-700">conectado · último uso {timeAgo(lastUse)}</span>
              ) : (
                <span className="text-gray-600">não conectado</span>
              )}
            </p>
            <p className="text-xs text-gray-600">Peça no Claude para criar ou alterar suas páginas e posts do blog.</p>
          </div>
        </div>
        <Button size="sm" variant="outline" className="border-orange-300 bg-white" onClick={() => setOpen((v) => !v)}>
          {open ? 'Fechar' : connected ? 'Como usar' : 'Conectar ao Claude'}
        </Button>
      </div>

      {open && (
        <div className="mt-4 space-y-4 border-t border-orange-200 pt-4 text-sm text-gray-700">
          <div>
            <p className="mb-1.5 font-medium text-gray-900">Endereço do conector</p>
            <div className="flex flex-wrap items-center gap-2">
              <code className="rounded-md border bg-white px-2.5 py-1.5 text-xs">{MCP_URL}</code>
              <CopyButton text={MCP_URL} />
            </div>
          </div>
          <ol className="list-decimal space-y-1 pl-5">
            <li>No Claude, abra <b>Plugins → Conectores</b> e clique em <b>Adicionar conector personalizado</b>.</li>
            <li>Dê o nome <b>Sende</b> e cole o endereço acima.</li>
            <li>Clique em <b>Conectar</b>, entre com a sua conta do Sende e clique em <b>Autorizar</b>.</li>
            <li>
              Pronto. Na conversa, comece com <b>&quot;No Sende, …&quot;</b> — por exemplo: &quot;No Sende, troca o telefone da
              página Venda de site&quot;.
            </li>
          </ol>
          <p className="text-xs text-gray-600">
            As alterações de página chegam como <b>rascunho</b>: você confere a prévia e publica (no Claude ou aqui). Tudo fica no
            histórico de cada página, com botão de voltar.
          </p>

          {connected && (
            <div>
              <p className="mb-1.5 font-medium text-gray-900">Conexões ativas</p>
              <ul className="space-y-1.5">
                {connections.map((c) => (
                  <li key={c.id} className="flex items-center justify-between gap-2 rounded-lg border bg-white px-3 py-2 text-xs">
                    <span>
                      {c.clientName || 'Claude'} · por {c.userName || '—'} · desde {fmtDateTime(c.createdAt)} · último uso{' '}
                      {timeAgo(c.lastUsedAt)}
                    </span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-red-600"
                      onClick={() => confirm('Desconectar o Claude? Ele para de acessar suas páginas na hora.') && revoke.mutate(c.id)}
                    >
                      Desconectar
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// --- 4ª opção ao criar página: pedir pelo Claude ---

export function AskClaudeOption() {
  const phrase = 'No Sende, cria uma página para [descreva o seu negócio e o que a página precisa ter].'
  return (
    <div className="flex flex-col rounded-2xl border-2 border-orange-200 bg-gradient-to-br from-orange-50 to-amber-50 p-6 shadow-sm transition-shadow hover:shadow-md">
      <div className="mb-3 flex items-center gap-2 text-orange-700">
        <Bot className="h-6 w-6" />
        <h2 className="text-lg font-bold text-gray-800">Pedir pelo Claude</h2>
      </div>
      <p className="text-sm text-gray-600">
        Com o Claude conectado (botão no topo desta tela), peça lá e a página aparece aqui na lista. Exemplo:
      </p>
      <p className="mt-2 rounded-lg border border-orange-200 bg-white p-2.5 text-xs text-gray-700">{phrase}</p>
      <div className="flex-1" />
      <div className="mt-4">
        <CopyButton text={phrase} label="Copiar frase" />
      </div>
    </div>
  )
}

// --- Dentro de uma página: rascunho, histórico e blog ---

export function DraftBanner({ site }: { site: Site }) {
  const qc = useQueryClient()
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['my-sites'] })
    qc.invalidateQueries({ queryKey: ['my-site', site.id] })
    qc.invalidateQueries({ queryKey: ['site-versions', site.id] })
  }
  const publish = useMutation({
    mutationFn: () => api.post(`/sites-mine/${site.id}/draft/publish`),
    onSuccess: () => {
      refresh()
      toast({ title: 'Rascunho publicado', variant: 'success' })
    },
    onError: (e) => toast({ title: errMsg(e, 'Erro ao publicar'), variant: 'destructive' }),
  })
  const discard = useMutation({
    mutationFn: () => api.delete(`/sites-mine/${site.id}/draft`),
    onSuccess: () => {
      refresh()
      toast({ title: 'Rascunho descartado' })
    },
    onError: (e) => toast({ title: errMsg(e, 'Erro ao descartar'), variant: 'destructive' }),
  })

  if (site.draftContent == null) return null
  const previewHref = site.previewToken ? `/sites/${site.slug}?rascunho=${encodeURIComponent(site.previewToken)}` : null

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-amber-300 bg-amber-50 p-4">
      <div className="text-sm">
        <p className="font-semibold text-amber-900">
          Rascunho {site.draftSource === 'claude' ? 'do Claude' : ''} aguardando publicação
        </p>
        <p className="text-xs text-amber-800">
          {site.draftNote || 'Sem descrição'} · {fmtDateTime(site.draftUpdatedAt)} · o site no ar ainda não mudou
        </p>
      </div>
      <div className="flex gap-2">
        {previewHref && (
          <a href={previewHref} target="_blank" rel="noreferrer">
            <Button size="sm" variant="outline" className="bg-white">
              Ver prévia <ExternalLink className="ml-1 h-3 w-3" />
            </Button>
          </a>
        )}
        <Button size="sm" className="bg-teal-600 text-white hover:bg-teal-700" disabled={publish.isPending} onClick={() => publish.mutate()}>
          Publicar
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="bg-white text-red-600"
          disabled={discard.isPending}
          onClick={() => confirm('Descartar o rascunho? O que está no ar continua igual.') && discard.mutate()}
        >
          Descartar
        </Button>
      </div>
    </div>
  )
}

const SOURCE_LABEL: Record<SiteVersion['source'], string> = {
  user: 'Você (painel)',
  claude: 'Claude',
  ai: 'IA do Sende',
  restore: 'Versão restaurada',
}

export function SiteHistory({ site }: { site: Site }) {
  const qc = useQueryClient()
  const [previewing, setPreviewing] = useState<SiteVersion | null>(null)
  const { data: versions = [], isLoading } = useQuery<SiteVersion[]>({
    queryKey: ['site-versions', site.id],
    queryFn: () => api.get(`/sites-mine/${site.id}/versions`).then((r) => r.data),
  })

  const open = useMutation({
    mutationFn: (id: string) => api.get(`/sites-mine/${site.id}/versions/${id}`).then((r) => r.data as SiteVersion),
    onSuccess: (v) => setPreviewing(v),
    onError: () => toast({ title: 'Erro ao abrir a versão', variant: 'destructive' }),
  })

  const restore = useMutation({
    mutationFn: (id: string) => api.post(`/sites-mine/${site.id}/versions/${id}/restore`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-sites'] })
      qc.invalidateQueries({ queryKey: ['my-site', site.id] })
      qc.invalidateQueries({ queryKey: ['site-versions', site.id] })
      setPreviewing(null)
      toast({ title: 'Versão restaurada e publicada', variant: 'success' })
    },
    onError: (e) => toast({ title: errMsg(e, 'Erro ao restaurar'), variant: 'destructive' }),
  })

  return (
    <div className="rounded-xl border bg-white p-6">
      <h2 className="mb-1 text-lg font-semibold text-gray-900">Histórico</h2>
      <p className="mb-4 text-sm text-muted-foreground">Cada vez que a página é publicada, a versão fica guardada aqui (as 50 mais recentes).</p>
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : versions.length === 0 ? (
        <p className="text-sm text-muted-foreground">Ainda não tem versões. Elas começam a aparecer na próxima vez que a página for salva.</p>
      ) : (
        <ul className="divide-y">
          {versions.map((v, i) => (
            <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <div>
                <p className="font-medium text-gray-800">
                  {fmtDateTime(v.createdAt)} · {SOURCE_LABEL[v.source] ?? v.source}
                  {i === 0 && <span className="ml-2 rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-medium text-teal-700">no ar</span>}
                </p>
                <p className="text-xs text-muted-foreground">{v.note || 'Sem descrição'}</p>
              </div>
              <div className="flex gap-1.5">
                <Button size="sm" variant="outline" onClick={() => open.mutate(v.id)}>
                  Ver
                </Button>
                {i > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={restore.isPending}
                    onClick={() => confirm('Voltar para esta versão? Ela é publicada na hora (a atual continua no histórico).') && restore.mutate(v.id)}
                  >
                    <RotateCcw className="mr-1 h-3.5 w-3.5" /> Voltar para esta
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {previewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setPreviewing(null)}>
          <div className="flex h-[85vh] w-full max-w-5xl flex-col rounded-xl bg-white p-4" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <p className="text-sm font-semibold">
                Versão de {fmtDateTime(previewing.createdAt)} · {SOURCE_LABEL[previewing.source]}
              </p>
              <button type="button" onClick={() => setPreviewing(null)} aria-label="Fechar">
                <X className="h-5 w-5 text-gray-500" />
              </button>
            </div>
            <iframe title="Versão" srcDoc={previewing.content ?? ''} sandbox="" className="flex-1 rounded-lg border" />
          </div>
        </div>
      )}
    </div>
  )
}

interface PostDraft {
  id?: string
  title: string
  slug: string
  excerpt: string
  coverImageUrl: string
  content: string
  status: 'draft' | 'published'
}

const EMPTY_POST: PostDraft = { title: '', slug: '', excerpt: '', coverImageUrl: '', content: '', status: 'draft' }

export function SitePosts({ site }: { site: Site }) {
  const qc = useQueryClient()
  const [editing, setEditing] = useState<PostDraft | null>(null)
  const { data: posts = [], isLoading } = useQuery<SitePost[]>({
    queryKey: ['site-posts', site.id],
    queryFn: () => api.get(`/sites-mine/${site.id}/posts`).then((r) => r.data),
  })
  const blogHref = `${publicSiteUrl(site)}/blog`

  const openPost = useMutation({
    mutationFn: (id: string) => api.get(`/sites-mine/${site.id}/posts/${id}`).then((r) => r.data as SitePost),
    onSuccess: (p) =>
      setEditing({
        id: p.id,
        title: p.title,
        slug: p.slug,
        excerpt: p.excerpt ?? '',
        coverImageUrl: p.coverImageUrl ?? '',
        content: p.content ?? '',
        status: p.status,
      }),
    onError: () => toast({ title: 'Erro ao abrir o post', variant: 'destructive' }),
  })

  const save = useMutation({
    mutationFn: (p: PostDraft) => {
      const body = {
        title: p.title,
        slug: p.slug || undefined,
        excerpt: p.excerpt || null,
        coverImageUrl: p.coverImageUrl || null,
        content: p.content,
        status: p.status,
      }
      return p.id ? api.patch(`/sites-mine/${site.id}/posts/${p.id}`, body) : api.post(`/sites-mine/${site.id}/posts`, body)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['site-posts', site.id] })
      setEditing(null)
      toast({ title: 'Post salvo', variant: 'success' })
    },
    onError: (e) => toast({ title: errMsg(e, 'Erro ao salvar o post'), variant: 'destructive' }),
  })

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/sites-mine/${site.id}/posts/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['site-posts', site.id] })
      toast({ title: 'Post removido' })
    },
    onError: () => toast({ title: 'Erro ao remover', variant: 'destructive' }),
  })

  if (editing) {
    const set = (patch: Partial<PostDraft>) => setEditing({ ...editing, ...patch })
    return (
      <div className="rounded-xl border bg-white p-6">
        <h2 className="mb-4 text-lg font-semibold text-gray-900">{editing.id ? 'Editar post' : 'Novo post'}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <Label>Título</Label>
            <Input value={editing.title} onChange={(e) => set({ title: e.target.value })} placeholder="Ex: Quanto custa um site?" />
          </div>
          <div>
            <Label>Endereço do post (opcional)</Label>
            <Input value={editing.slug} onChange={(e) => set({ slug: e.target.value })} placeholder="gerado a partir do título" />
          </div>
          <div>
            <Label>Imagem de capa (link, opcional)</Label>
            <Input value={editing.coverImageUrl} onChange={(e) => set({ coverImageUrl: e.target.value })} placeholder="https://..." />
          </div>
          <div className="md:col-span-2">
            <Label>Resumo (aparece na lista do blog e no Google)</Label>
            <Input value={editing.excerpt} onChange={(e) => set({ excerpt: e.target.value })} />
          </div>
          <div className="md:col-span-2">
            <Label>Texto (Markdown: ## para subtítulo, **negrito**, - para lista)</Label>
            <Textarea value={editing.content} onChange={(e) => set({ content: e.target.value })} className="mt-1.5 h-[45vh] font-mono text-sm" />
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={editing.status === 'published'}
              onChange={(e) => set({ status: e.target.checked ? 'published' : 'draft' })}
            />
            Publicado no blog
          </label>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
            <Button
              className="bg-teal-600 text-white hover:bg-teal-700"
              disabled={!editing.title.trim() || save.isPending}
              onClick={() => save.mutate(editing)}
            >
              {save.isPending ? 'Salvando...' : 'Salvar post'}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-xl border bg-white p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Blog</h2>
          <a href={blogHref} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-teal-600 hover:underline">
            {blogHref.replace(/^https?:\/\//, '')} <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <Button size="sm" className="bg-teal-600 text-white hover:bg-teal-700" onClick={() => setEditing({ ...EMPTY_POST })}>
          <Plus className="mr-1 h-4 w-4" /> Novo post
        </Button>
      </div>
      <BlogSettingsPanel site={site} />
      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : posts.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum post ainda. Crie aqui ou peça no Claude: &quot;No Sende, quero começar o blog da página {site.name}&quot; — ele sugere temas e escreve no seu estilo.
        </p>
      ) : (
        <ul className="divide-y">
          {posts.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium text-gray-800">{p.title}</p>
                <p className="text-xs text-muted-foreground">
                  <span className={cn('mr-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium', p.status === 'published' ? 'bg-teal-100 text-teal-700' : 'bg-gray-200 text-gray-600')}>
                    {p.status === 'published' ? 'Publicado' : 'Rascunho'}
                  </span>
                  {p.source === 'claude' ? 'Claude · ' : ''}
                  {fmtDateTime(p.publishedAt ?? p.updatedAt)}
                </p>
              </div>
              <div className="flex gap-1.5">
                {p.status === 'published' && (
                  <a href={`${blogHref}/${p.slug}`} target="_blank" rel="noreferrer">
                    <Button size="sm" variant="outline">
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </a>
                )}
                <Button size="sm" variant="outline" onClick={() => openPost.mutate(p.id)}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" variant="outline" onClick={() => confirm(`Remover o post "${p.title}"?`) && remove.mutate(p.id)}>
                  <Trash2 className="h-3.5 w-3.5 text-red-500" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export type SiteTab = 'page' | 'blog' | 'history' | 'domain'

export function SiteTabs({ tab, onChange }: { tab: SiteTab; onChange: (t: SiteTab) => void }) {
  const items: { key: SiteTab; label: string; icon: typeof Pencil }[] = [
    { key: 'page', label: 'Página', icon: Pencil },
    { key: 'blog', label: 'Blog', icon: Newspaper },
    { key: 'history', label: 'Histórico', icon: History },
    { key: 'domain', label: 'Domínio', icon: Globe },
  ]
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {items.map(({ key, label, icon: Icon }) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          className={cn(
            'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
            tab === key ? 'bg-teal-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
          )}
        >
          <Icon className="h-3.5 w-3.5" /> {label}
        </button>
      ))}
    </div>
  )
}

export function AskClaudeHint({ site }: { site: Site }) {
  const phrase = `No Sende, na página ${site.name}, `
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-orange-200 bg-orange-50/60 px-3 py-2 text-xs text-gray-700">
      <span className="flex items-center gap-1.5">
        <Bot className="h-3.5 w-3.5 text-orange-600" />
        Para pedir pelo Claude, comece com: <b>&quot;{phrase}…&quot;</b>
      </span>
      <CopyButton text={phrase} label="Copiar" />
    </div>
  )
}
