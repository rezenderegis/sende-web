'use client'

import { Suspense, useState, useRef, useEffect } from 'react'
import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter, useSearchParams } from 'next/navigation'
import { Search, MessageSquare, Plus, X, UserCircle, ChevronDown, Zap, Clock, MessageCircleWarning, LayoutList, Kanban } from 'lucide-react'
import api from '@/lib/api'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/hooks/use-toast'
import { timeAgo, formatPhone, cn } from '@/lib/utils'
import type { Conversation, Department, WhatsappNumber, WhatsappTemplate, Tag, User, KanbanColumn, Deal } from '@/types'
import KanbanBoard from '@/components/conversations/kanban-board'
import { useWhatsappNumbers } from '@/hooks/use-whatsapp-numbers'

type WindowFilter = 'all' | 'open' | 'closing' | 'closed'

const statusLabel: Record<string, string> = {
  open: 'Aberta',
  pending: 'Pendente',
  closed: 'Fechada',
}

const statusVariant: Record<string, any> = {
  open: 'success',
  pending: 'warning',
  closed: 'secondary',
}

function getWindowStatus(lastInboundAt: string | null): 'open' | 'closing' | 'closed' {
  if (!lastInboundAt) return 'closed'
  const elapsed = Date.now() - new Date(lastInboundAt).getTime()
  const remaining = 24 * 3600000 - elapsed
  if (remaining <= 0) return 'closed'
  if (remaining <= 3 * 3600000) return 'closing'
  return 'open'
}

function getWindowLabel(lastInboundAt: string | null): string {
  if (!lastInboundAt) return 'Expirada'
  const remaining = 24 * 3600000 - (Date.now() - new Date(lastInboundAt).getTime())
  if (remaining <= 0) return 'Expirada'
  const hours = Math.floor(remaining / 3600000)
  const minutes = Math.floor((remaining % 3600000) / 60000)
  if (hours >= 1) return `${hours}h`
  return `${minutes}min`
}

const windowFilters: { key: WindowFilter; label: string }[] = [
  { key: 'all', label: 'Todas' },
  { key: 'open', label: 'Janela aberta' },
  { key: 'closing', label: 'Fechando' },
  { key: 'closed', label: 'Expirada' },
]

export default function ConversationsPage() {
  return (
    <Suspense fallback={null}>
      <ConversationsPageInner />
    </Suspense>
  )
}

function ConversationsPageInner() {
  // Números por QR Code não têm janela de 24h: tratados como janela aberta.
  const { isQrNumber } = useWhatsappNumbers()
  const windowOf = (c: { lastInboundAt: string | null; whatsappNumberId?: string | null }) =>
    isQrNumber(c.whatsappNumberId) ? ('open' as const) : getWindowStatus(c.lastInboundAt)
  const windowLabelOf = (c: { lastInboundAt: string | null; whatsappNumberId?: string | null }) =>
    isQrNumber(c.whatsappNumberId) ? 'QR Code' : getWindowLabel(c.lastInboundAt)
  const router = useRouter()
  const searchParams = useSearchParams()
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [activeTagId, setActiveTagId] = useState<string | null>(null)
  const [activeUserId, setActiveUserId] = useState<string | null>(null)
  const [windowFilter, setWindowFilter] = useState<WindowFilter>('all')
  const [waitingReply, setWaitingReply] = useState(false)
  const [waitingCustomerReply, setWaitingCustomerReply] = useState(false)
  const [userDropdownOpen, setUserDropdownOpen] = useState(false)
  const [userSearch, setUserSearch] = useState('')
  const [activeDepartmentId, setActiveDepartmentId] = useState<string | null>(null)
  const [unassignedOnly, setUnassignedOnly] = useState(false)
  const [departmentDropdownOpen, setDepartmentDropdownOpen] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [view, setView] = useState<'list' | 'kanban'>('list')
  const [nextId, setNextId] = useState<string | null>(null)

  useEffect(() => {
    // link do menu (?view=kanban) tem prioridade sobre a última visão lembrada
    const fromUrl = searchParams.get('view')
    if (fromUrl === 'kanban' || fromUrl === 'list') {
      setView(fromUrl)
    } else {
      const saved = localStorage.getItem('conversations-view') as 'list' | 'kanban' | null
      if (saved) setView(saved)
    }
    const savedNext = sessionStorage.getItem('conversations-next')
    if (savedNext) setNextId(savedNext)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const userFilterRef = useRef<HTMLDivElement>(null)
  const departmentFilterRef = useRef<HTMLDivElement>(null)
  const listContainerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400)
    return () => clearTimeout(t)
  }, [search])

  function toggleView(v: 'list' | 'kanban') {
    setView(v)
    localStorage.setItem('conversations-view', v)
  }

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (userFilterRef.current && !userFilterRef.current.contains(e.target as Node)) {
        setUserDropdownOpen(false)
        setUserSearch('')
      }
      if (departmentFilterRef.current && !departmentFilterRef.current.contains(e.target as Node)) {
        setDepartmentDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const [form, setForm] = useState({
    whatsappNumberId: '',
    to: '',
    templateName: 'hello_world',
    templateLanguage: 'pt_BR',
  })
  const [templateVars, setTemplateVars] = useState<string[]>([])

  const { data: tagsData = [] } = useQuery<Tag[]>({
    queryKey: ['tags'],
    queryFn: () => api.get('/tags').then((r) => r.data),
  })

  const { data: users = [] } = useQuery<User[]>({
    queryKey: ['users'],
    queryFn: () => api.get('/users').then((r) => r.data),
  })

  const { data: departments = [] } = useQuery<Department[]>({
    queryKey: ['departments'],
    queryFn: () => api.get('/departments').then((r) => r.data),
  })

  const CONVERSATIONS_LIMIT = 50
  const {
    data: conversationPages,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['conversations', activeTagId, waitingReply, waitingCustomerReply, debouncedSearch, activeUserId, activeDepartmentId, unassignedOnly],
    queryFn: ({ pageParam }) => {
      const params = new URLSearchParams({ page: String(pageParam), limit: String(CONVERSATIONS_LIMIT) })
      if (activeTagId) params.set('tagId', activeTagId)
      if (waitingReply) params.set('waitingReply', 'true')
      if (waitingCustomerReply) params.set('waitingCustomerReply', 'true')
      if (debouncedSearch) params.set('search', debouncedSearch)
      if (activeUserId) params.set('assignedUserId', activeUserId)
      if (activeDepartmentId) params.set('departmentId', activeDepartmentId)
      if (unassignedOnly) params.set('unassigned', 'true')
      return api.get(`/conversations?${params}`).then((r) => r.data as { data: Conversation[]; total: number; page: number; limit: number })
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const totalPages = Math.ceil(lastPage.total / lastPage.limit)
      return lastPage.page < totalPages ? lastPage.page + 1 : undefined
    },
    refetchInterval: 10000,
  })

  const data = { data: conversationPages?.pages.flatMap((p) => p.data) ?? [] }
  const bottomSentinelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = listContainerRef.current
    const sentinel = bottomSentinelRef.current
    if (!container || !sentinel) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage()
        }
      },
      { root: container, threshold: 0 },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const { data: kanbanColumns = [] } = useQuery<KanbanColumn[]>({
    queryKey: ['kanban-columns'],
    queryFn: () => api.get('/kanban-columns').then((r) => r.data),
  })

  const { data: kanbanDeals = [] } = useQuery<Deal[]>({
    queryKey: ['deals-kanban'],
    queryFn: () => api.get('/deals/kanban').then((r) => r.data),
    enabled: view === 'kanban',
  })

  const { data: lostDeals = [] } = useQuery<Deal[]>({
    queryKey: ['deals-kanban-lost'],
    queryFn: () => api.get('/deals/kanban?status=lost').then((r) => r.data),
    enabled: view === 'kanban',
  })

  const { data: numbers } = useQuery<WhatsappNumber[]>({
    queryKey: ['whatsapp-numbers'],
    queryFn: () => api.get('/whatsapp/numbers').then((r) => r.data),
  })

  // Número por QR Code inicia conversa com texto livre (não tem template).
  const newIsQr = isQrNumber(form.whatsappNumberId)
  const [newText, setNewText] = useState('')

  const { data: templates = [] } = useQuery<WhatsappTemplate[]>({
    queryKey: ['whatsapp-templates', form.whatsappNumberId],
    queryFn: () =>
      api.get(`/whatsapp/numbers/${form.whatsappNumberId}/templates`).then((r) => r.data),
    enabled: !!form.whatsappNumberId && !newIsQr,
  })

  const approvedTemplates = templates.filter((t) => t.status === 'APPROVED')
  const selectedTemplate = approvedTemplates.find((t) => t.name === form.templateName && t.language === form.templateLanguage)

  const sendMutation = useMutation({
    mutationFn: () =>
      api.post(
        '/whatsapp/messages/send',
        newIsQr
          ? { whatsappNumberId: form.whatsappNumberId, to: form.to, type: 'text', message: newText.trim() }
          : {
              whatsappNumberId: form.whatsappNumberId,
              to: form.to,
              type: 'template',
              templateName: form.templateName,
              templateLanguage: form.templateLanguage,
              ...(templateVars.length > 0 ? { templateVariables: templateVars } : {}),
            },
      ),
    onSuccess: () => {
      toast({ title: 'Mensagem enviada!', description: 'A conversa aparecerá em instantes.', variant: 'success' })
      setShowNew(false)
      setForm({ whatsappNumberId: '', to: '', templateName: '', templateLanguage: '' })
      setTemplateVars([])
      setNewText('')
      setTimeout(() => qc.invalidateQueries({ queryKey: ['conversations'] }), 2000)
    },
    onError: (err: any) => {
      toast({
        title: 'Erro ao enviar',
        description: err.response?.data?.message || 'Verifique o número e o template',
        variant: 'destructive',
      })
    },
  })

  const activeUser = users.find((u) => u.id === activeUserId)
  const filteredUsers = users.filter((u) =>
    u.name.toLowerCase().includes(userSearch.toLowerCase()),
  )

  let conversations = data?.data?.filter((c) => {
    if (windowFilter !== 'all') {
      const ws = windowOf(c)
      if (windowFilter === 'open' && ws === 'closed') return false
      if (windowFilter === 'closing' && ws !== 'closing') return false
      if (windowFilter === 'closed' && ws !== 'closed') return false
    }
    return true
  }) ?? []

  if (windowFilter === 'closing') {
    conversations = [...conversations].sort((a, b) => {
      const ta = a.lastInboundAt ? new Date(a.lastInboundAt).getTime() : 0
      const tb = b.lastInboundAt ? new Date(b.lastInboundAt).getTime() : 0
      return ta - tb
    })
  }

  // Mesmos filtros da lista, aplicados aos negócios do Kanban — todo o dado já
  // vem no /deals/kanban (contato + conversa mais recente embutidos), então dá
  // pra filtrar aqui sem precisar de parâmetros novos no backend.
  const filteredKanbanDeals = kanbanDeals.filter((deal) => {
    if (debouncedSearch) {
      const q = debouncedSearch.toLowerCase()
      const matchesName = deal.contact.name?.toLowerCase().includes(q)
      const matchesPhone = deal.contact.phone?.includes(debouncedSearch)
      if (!matchesName && !matchesPhone) return false
    }
    if (activeTagId && !(deal.contact.tags ?? []).some((t) => t.id === activeTagId)) return false
    if (activeUserId && deal.conversation?.assignedUserId !== activeUserId) return false
    if (windowFilter !== 'all') {
      if (!deal.conversation) return false
      const ws = windowOf(deal.conversation)
      if (windowFilter === 'open' && ws === 'closed') return false
      if (windowFilter === 'closing' && ws !== 'closing') return false
      if (windowFilter === 'closed' && ws !== 'closed') return false
    }
    if (waitingReply && !deal.conversation?.waitingReply) return false
    if (waitingCustomerReply) {
      const c = deal.conversation
      const isWaitingCustomer = !!c && !c.waitingReply && !!c.lastMessageAt && c.status === 'open'
      if (!isWaitingCustomer) return false
    }
    return true
  })

  return (
    <div className="flex h-full flex-col">
      <div className="border-b bg-white px-6 py-4">
        <div className="flex items-center justify-between gap-2">
          <h1 className="shrink-0 text-lg font-semibold text-teal-900">Conversas</h1>
          <div className="flex shrink-0 items-center gap-2">
            <div className="flex rounded-lg border border-gray-200 p-0.5">
              <button
                onClick={() => toggleView('list')}
                className={cn('rounded-md p-1.5 transition-colors', view === 'list' ? 'bg-gray-900 text-white' : 'text-gray-400 hover:text-gray-600')}
                title="Visualização em lista"
              >
                <LayoutList className="h-4 w-4" />
              </button>
              <button
                onClick={() => toggleView('kanban')}
                className={cn('rounded-md p-1.5 transition-colors', view === 'kanban' ? 'bg-gray-900 text-white' : 'text-gray-400 hover:text-gray-600')}
                title="Visualização Kanban"
              >
                <Kanban className="h-4 w-4" />
              </button>
            </div>
            <Button size="sm" className="gap-2" onClick={() => setShowNew(!showNew)}>
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Nova conversa</span>
            </Button>
          </div>
        </div>
        <div className="mt-3 relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar conversa..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Filtros de janela */}
        <div className="mt-3 flex items-center gap-1.5 flex-wrap">
          {windowFilters.map((f) => (
            <button
              key={f.key}
              onClick={() => setWindowFilter(f.key)}
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
                windowFilter === f.key
                  ? 'border-gray-700 bg-gray-900 text-white'
                  : 'border-gray-300 bg-white text-gray-600 hover:bg-gray-50',
              )}
            >
              {f.key === 'closing' && <Clock className="h-3 w-3" />}
              {f.label}
            </button>
          ))}
          <button
            onClick={() => { setWaitingReply((v) => !v); setWaitingCustomerReply(false) }}
            className={cn(
              'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
              waitingReply
                ? 'border-orange-500 bg-orange-500 text-white'
                : 'border-gray-300 bg-white text-gray-600 hover:bg-gray-50',
            )}
          >
            <MessageCircleWarning className="h-3 w-3" />
            Cliente aguardando
          </button>
          <button
            onClick={() => { setWaitingCustomerReply((v) => !v); setWaitingReply(false) }}
            className={cn(
              'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
              waitingCustomerReply
                ? 'border-blue-500 bg-blue-500 text-white'
                : 'border-gray-300 bg-white text-gray-600 hover:bg-gray-50',
            )}
          >
            <MessageCircleWarning className="h-3 w-3" />
            Sem resposta
          </button>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {/* Filtro por atendente */}
          <div ref={userFilterRef} className="relative">
            <button
              onClick={() => setUserDropdownOpen((v) => !v)}
              className={cn(
                'flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
                activeUserId
                  ? 'border-blue-400 bg-blue-50 text-blue-700'
                  : 'border-gray-300 bg-white text-gray-600 hover:bg-gray-50',
              )}
            >
              <UserCircle className="h-3 w-3" />
              {activeUser ? activeUser.name.split(' ')[0] : 'Atendente'}
              {activeUserId ? (
                <X
                  className="h-3 w-3"
                  onClick={(e) => { e.stopPropagation(); setActiveUserId(null) }}
                />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </button>

            {userDropdownOpen && (
              <div className="absolute left-0 top-full z-50 mt-1 w-56 rounded-lg border bg-white shadow-lg">
                <div className="p-2">
                  <input
                    autoFocus
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Buscar atendente..."
                    className="w-full rounded-md border px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div className="max-h-52 overflow-y-auto pb-1">
                  {!userSearch && (
                    <button
                      onClick={() => { setActiveUserId(null); setUserDropdownOpen(false) }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50"
                    >
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs text-gray-500">
                        —
                      </div>
                      <span className="flex-1 text-left text-gray-600">Todos</span>
                      {activeUserId === null && (
                        <span className="h-1.5 w-1.5 rounded-full bg-blue-500 shrink-0" />
                      )}
                    </button>
                  )}
                  {filteredUsers.map((u) => (
                    <button
                      key={u.id}
                      onClick={() => {
                        setActiveUserId(activeUserId === u.id ? null : u.id)
                        setUserDropdownOpen(false)
                        setUserSearch('')
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50"
                    >
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gray-200 text-xs font-semibold text-gray-600">
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="flex-1 text-left truncate">{u.name}</span>
                      {activeUserId === u.id && (
                        <span className="h-1.5 w-1.5 rounded-full bg-blue-500 shrink-0" />
                      )}
                    </button>
                  ))}
                  {filteredUsers.length === 0 && (
                    <p className="px-3 py-2 text-xs text-gray-400">Nenhum atendente encontrado</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Filtro por departamento */}
          <div ref={departmentFilterRef} className="relative">
            <button
              onClick={() => setDepartmentDropdownOpen((v) => !v)}
              className={cn(
                'flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors',
                activeDepartmentId || unassignedOnly
                  ? 'border-purple-400 bg-purple-50 text-purple-700'
                  : 'border-gray-300 bg-white text-gray-600 hover:bg-gray-50',
              )}
            >
              {unassignedOnly
                ? 'Sem atendente'
                : departments.find((d) => d.id === activeDepartmentId)?.name ?? 'Departamento'}
              {(activeDepartmentId || unassignedOnly) ? (
                <X
                  className="h-3 w-3"
                  onClick={(e) => { e.stopPropagation(); setActiveDepartmentId(null); setUnassignedOnly(false) }}
                />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </button>

            {departmentDropdownOpen && (
              <div className="absolute left-0 top-full z-50 mt-1 w-56 rounded-lg border bg-white shadow-lg">
                <div className="max-h-60 overflow-y-auto py-1">
                  <button
                    onClick={() => { setActiveDepartmentId(null); setUnassignedOnly(false); setDepartmentDropdownOpen(false) }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50"
                  >
                    <span className="flex-1 text-left text-gray-600">Todos</span>
                    {!activeDepartmentId && !unassignedOnly && <span className="h-1.5 w-1.5 rounded-full bg-purple-500 shrink-0" />}
                  </button>
                  <button
                    onClick={() => { setUnassignedOnly(!unassignedOnly); setActiveDepartmentId(null); setDepartmentDropdownOpen(false) }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50"
                  >
                    <span className="flex-1 text-left text-gray-600">Sem atendente (fila)</span>
                    {unassignedOnly && <span className="h-1.5 w-1.5 rounded-full bg-purple-500 shrink-0" />}
                  </button>
                  <div className="my-1 border-t" />
                  {departments.map((d) => (
                    <button
                      key={d.id}
                      onClick={() => {
                        setActiveDepartmentId(activeDepartmentId === d.id ? null : d.id)
                        setUnassignedOnly(false)
                        setDepartmentDropdownOpen(false)
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-gray-50"
                    >
                      <span className="flex-1 text-left truncate">{d.name}</span>
                      {activeDepartmentId === d.id && <span className="h-1.5 w-1.5 rounded-full bg-purple-500 shrink-0" />}
                    </button>
                  ))}
                  {departments.length === 0 && (
                    <p className="px-3 py-2 text-xs text-gray-400">Nenhum departamento criado</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Filtro por tag */}
          {tagsData.map((tag) => (
            <button
              key={tag.id}
              onClick={() => setActiveTagId(activeTagId === tag.id ? null : tag.id)}
              className={cn(
                'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium text-white transition-opacity',
                activeTagId !== null && activeTagId !== tag.id && 'opacity-40',
              )}
              style={{ backgroundColor: tag.color }}
            >
              {tag.name}
            </button>
          ))}
        </div>
      </div>

      {showNew && (
        <div className="border-b bg-teal-50 px-6 py-4">
          <div className="flex items-center justify-between mb-3">
            <p className="font-medium text-gray-900">Nova conversa via template</p>
            <button
              onClick={() => {
                setShowNew(false)
                setForm({ whatsappNumberId: '', to: '', templateName: '', templateLanguage: '' })
                setTemplateVars([])
              }}
              className="rounded p-1 hover:bg-black/5"
            >
              <X className="h-4 w-4 text-gray-400 hover:text-gray-600" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs">Número de envio</Label>
              <Select
                value={form.whatsappNumberId}
                onValueChange={(v) => {
                  setForm((f) => ({ ...f, whatsappNumberId: v, templateName: '', templateLanguage: '' }))
                  setTemplateVars([])
                }}
              >
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="Selecione o número" />
                </SelectTrigger>
                <SelectContent>
                  {numbers?.map((n) => (
                    <SelectItem key={n.id} value={n.id}>
                      {n.displayName} ({n.phoneNumber})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Número do destinatário</Label>
              <Input
                className="bg-white"
                placeholder="5561984402868"
                value={form.to}
                onChange={(e) => setForm((f) => ({ ...f, to: e.target.value.replace(/\D/g, '') }))}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs">{newIsQr ? 'Mensagem' : 'Template'}</Label>
              {newIsQr ? (
                <Textarea
                  className="bg-white"
                  rows={3}
                  placeholder="Escreva a primeira mensagem"
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                />
              ) : !form.whatsappNumberId ? (
                <p className="text-xs text-muted-foreground py-1">Selecione um número primeiro</p>
              ) : approvedTemplates.length === 0 ? (
                <p className="text-xs text-muted-foreground py-1">
                  Nenhum template aprovado. Sincronize em Configurações → Números.
                </p>
              ) : (
                <>
                  <Select
                    value={form.templateName ? `${form.templateName}|${form.templateLanguage}` : ''}
                    onValueChange={(v) => {
                      const [name, language] = v.split('|')
                      setForm((f) => ({ ...f, templateName: name, templateLanguage: language }))
                      const tpl = approvedTemplates.find((t) => t.name === name && t.language === language)
                      setTemplateVars(Array(tpl?.variablesCount ?? 0).fill(''))
                    }}
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="Selecione um template" />
                    </SelectTrigger>
                    <SelectContent>
                      {approvedTemplates.map((t) => (
                        <SelectItem key={t.id} value={`${t.name}|${t.language}`}>
                          <span className="font-medium">{t.name}</span>
                          <span className="ml-2 text-xs text-muted-foreground">{t.language}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedTemplate?.bodyText && (
                    <p className="mt-1 rounded border bg-white px-3 py-2 text-xs text-gray-600 whitespace-pre-wrap">
                      {(() => {
                        let preview = selectedTemplate.bodyText
                        templateVars.forEach((val, i) => {
                          preview = preview!.replace(new RegExp(`\\{\\{${i + 1}\\}\\}`, 'g'), val || `{{${i + 1}}}`)
                        })
                        return preview
                      })()}
                    </p>
                  )}
                  {selectedTemplate && (selectedTemplate.variablesCount ?? 0) > 0 && (
                    <div className="mt-2 space-y-1.5">
                      {Array.from({ length: selectedTemplate.variablesCount! }, (_, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <span className="shrink-0 rounded bg-gray-100 px-2 py-1 text-xs font-mono text-gray-500">{`{{${i + 1}}}`}</span>
                          <Input
                            className="flex-1 bg-white"
                            placeholder={`Valor para {{${i + 1}}}`}
                            value={templateVars[i] ?? ''}
                            onChange={(e) => setTemplateVars((v) => {
                              const next = [...v]
                              next[i] = e.target.value
                              return next
                            })}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            O destinatário deve estar no formato internacional sem + (ex: 5561984402868)
          </p>
          <div className="mt-3 flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => sendMutation.mutate()}
              disabled={
                !form.whatsappNumberId || !form.to || sendMutation.isPending ||
                (newIsQr ? !newText.trim() : !form.templateName || templateVars.some((v) => !v.trim()))
              }
            >
              {sendMutation.isPending ? 'Enviando...' : newIsQr ? 'Enviar e iniciar conversa' : 'Enviar template e iniciar conversa'}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setShowNew(false)
                setForm({ whatsappNumberId: '', to: '', templateName: '', templateLanguage: '' })
                setTemplateVars([])
              }}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {view === 'kanban' && (
        <KanbanBoard
          deals={filteredKanbanDeals}
          columns={kanbanColumns}
          onColumnsChange={() => qc.invalidateQueries({ queryKey: ['kanban-columns'] })}
          onDealMove={() => qc.invalidateQueries({ queryKey: ['deals-kanban'] })}
          lostCount={lostDeals.length}
        />
      )}

      {view === 'list' && <div ref={listContainerRef} className="flex-1 overflow-auto">
        {isLoading && (
          <div className="flex h-32 items-center justify-center text-muted-foreground">
            Carregando...
          </div>
        )}
        {!isLoading && !conversations.length && (
          <div className="flex h-64 flex-col items-center justify-center gap-3 text-muted-foreground">
            <MessageSquare className="h-10 w-10 opacity-30" />
            <p>Nenhuma conversa encontrada</p>
            {windowFilter === 'all' && (
              <Button size="sm" variant="outline" onClick={() => setShowNew(true)}>
                Iniciar primeira conversa
              </Button>
            )}
          </div>
        )}
        {conversations.map((conv, i) => {
          const ws = windowOf(conv)
          const wLabel = windowLabelOf(conv)
          const isNext = conv.id === nextId
          const next = conversations[i + 1] ?? null

          function handleOpen() {
            const nextConvId = next?.id ?? null
            if (nextConvId) sessionStorage.setItem('conversations-next', nextConvId)
            else sessionStorage.removeItem('conversations-next')
            setNextId(nextConvId)
            router.push(`/conversations/${conv.id}`)
          }

          return (
            <button
              key={conv.id}
              onClick={handleOpen}
              className={cn(
                'flex w-full items-center gap-4 border-b px-6 py-4 text-left transition-colors',
                isNext ? 'bg-teal-50 hover:bg-teal-100' : 'hover:bg-gray-50',
              )}
            >
              <div className={cn(
                'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-semibold',
                isNext ? 'bg-teal-600 text-white ring-2 ring-teal-300' : 'bg-gray-200 text-gray-600',
              )}>
                {conv.contact?.name?.charAt(0).toUpperCase() || '?'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-gray-900 flex items-center gap-2">
                    {conv.contact?.name || formatPhone(conv.contact?.phone || '')}
                    {isNext && (
                      <span className="shrink-0 rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                        Próximo
                      </span>
                    )}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    {(() => {
                      const assigned = conv.assignedUser ?? users.find((u) => u.id === conv.assignedUserId)
                      if (!assigned) return null
                      return (
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <div className="flex h-4 w-4 items-center justify-center rounded-full bg-gray-200 text-[10px] font-semibold text-gray-600">
                            {assigned.name.charAt(0).toUpperCase()}
                          </div>
                          {assigned.name.split(' ')[0]}
                        </span>
                      )
                    })()}
                    <span className="text-xs text-muted-foreground">
                      {timeAgo(conv.lastMessageAt || conv.updatedAt)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                  <span className="truncate text-sm text-muted-foreground">
                    {formatPhone(conv.contact?.phone || '')}
                    {conv.whatsappNumber?.phoneNumber && (
                      <span className="ml-1.5 text-xs opacity-60">
                        via {conv.whatsappNumber.phoneNumber}
                        {conv.whatsappNumber?.id && ` #${conv.whatsappNumber.id.slice(0, 4)}`}
                      </span>
                    )}
                  </span>
                  <Badge variant={statusVariant[conv.status]}>{statusLabel[conv.status]}</Badge>

                  {/* Badge de janela */}
                  <span className={cn(
                    'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
                    ws === 'open' && 'bg-gray-100 text-gray-600',
                    ws === 'closing' && 'bg-amber-100 text-amber-800 font-semibold',
                    ws === 'closed' && 'bg-gray-100 text-gray-400',
                  )}>
                    <Clock className="h-3 w-3 shrink-0" />
                    {wLabel}
                  </span>

                  {conv.campaignPrompt && conv.campaignExpiresAt && new Date(conv.campaignExpiresAt) > new Date() && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                      <Zap className="h-3 w-3" />
                      Campanha
                    </span>
                  )}
                  {conv.tags?.map((tag) => (
                    <span
                      key={tag.id}
                      className="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium text-white"
                      style={{ backgroundColor: tag.color }}
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>
              </div>
            </button>
          )
        })}
        <div ref={bottomSentinelRef} />
        {isFetchingNextPage && (
          <div className="flex items-center justify-center py-4 text-xs text-muted-foreground">
            Carregando mais conversas...
          </div>
        )}
      </div>}
    </div>
  )
}
