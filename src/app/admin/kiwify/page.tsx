'use client'

import { Fragment, useEffect, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { RefreshCw, Save } from 'lucide-react'
import api from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from '@/hooks/use-toast'
import type { AccessGrant, KiwifyEvent, KiwifyProduct, PlatformSettings } from '@/types'

const MODULES = [
  { key: 'crm', label: 'CRM + WhatsApp' },
  { key: 'pages', label: 'Páginas' },
]

const RESULT_LABEL: Record<string, { text: string; cls: string }> = {
  liberado: { text: 'Liberado', cls: 'bg-green-100 text-green-800' },
  atrasado: { text: 'Em atraso', cls: 'bg-amber-100 text-amber-800' },
  bloqueado: { text: 'Bloqueado', cls: 'bg-red-100 text-red-800' },
  ignorado: { text: 'Ignorado', cls: 'bg-gray-100 text-gray-600' },
  produto_nao_configurado: { text: 'Produto sem módulo', cls: 'bg-amber-100 text-amber-800' },
  sem_email: { text: 'Sem e-mail', cls: 'bg-red-100 text-red-800' },
  sem_produto: { text: 'Sem produto', cls: 'bg-red-100 text-red-800' },
  recebido: { text: 'Recebido', cls: 'bg-gray-100 text-gray-600' },
}

const STATUS_LABEL: Record<AccessGrant['status'], { text: string; cls: string }> = {
  active: { text: 'Ativo', cls: 'bg-green-100 text-green-800' },
  late: { text: 'Em atraso', cls: 'bg-amber-100 text-amber-800' },
  revoked: { text: 'Bloqueado', cls: 'bg-red-100 text-red-800' },
}

const WEBHOOK_URL = 'https://api.sende.app.br/api/v1/webhooks/kiwify'

function fmt(date: string | null) {
  return date ? new Date(date).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—'
}

function Pill({ text, cls }: { text: string; cls: string }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${cls}`}>{text}</span>
}

export default function AdminKiwifyPage() {
  const qc = useQueryClient()
  const [grace, setGrace] = useState('5')
  const [trialOpen, setTrialOpen] = useState(false)
  const [trialDays, setTrialDays] = useState('7')
  const [openEvent, setOpenEvent] = useState<string | null>(null)

  const { data: settings } = useQuery<PlatformSettings>({
    queryKey: ['admin-settings'],
    queryFn: () => api.get('/admin/settings').then((r) => r.data),
  })
  const { data: products = [] } = useQuery<KiwifyProduct[]>({
    queryKey: ['admin-kiwify-products'],
    queryFn: () => api.get('/admin/kiwify/products').then((r) => r.data),
  })
  const { data: events = [], refetch: refetchEvents, isFetching } = useQuery<KiwifyEvent[]>({
    queryKey: ['admin-kiwify-events'],
    queryFn: () => api.get('/admin/kiwify/events').then((r) => r.data),
  })
  const { data: grants = [] } = useQuery<AccessGrant[]>({
    queryKey: ['admin-kiwify-grants'],
    queryFn: () => api.get('/admin/kiwify/grants').then((r) => r.data),
  })

  useEffect(() => {
    if (!settings) return
    setGrace(String(settings.kiwifyLateGraceDays ?? 5))
    setTrialOpen(!!settings.trialOpen)
    setTrialDays(String(settings.trialDays ?? 7))
  }, [settings])

  const refreshAll = () => {
    qc.invalidateQueries({ queryKey: ['admin-kiwify-products'] })
    qc.invalidateQueries({ queryKey: ['admin-kiwify-events'] })
    qc.invalidateQueries({ queryKey: ['admin-kiwify-grants'] })
  }

  const saveSettings = useMutation({
    mutationFn: () =>
      api.patch('/admin/settings', {
        kiwifyLateGraceDays: Math.max(0, parseInt(grace, 10) || 0),
        trialOpen,
        trialDays: Math.max(1, parseInt(trialDays, 10) || 7),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-settings'] })
      toast({ title: 'Configurações salvas', variant: 'success' })
    },
    onError: () => toast({ title: 'Erro ao salvar', variant: 'destructive' }),
  })

  const setProduct = useMutation({
    mutationFn: (p: { productId: string; modules: string[] }) =>
      api.put(`/admin/kiwify/products/${encodeURIComponent(p.productId)}`, { modules: p.modules }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-kiwify-products'] }),
    onError: () => toast({ title: 'Erro ao salvar o produto', variant: 'destructive' }),
  })

  const reprocess = useMutation({
    mutationFn: (id: string) => api.post(`/admin/kiwify/events/${id}/reprocess`).then((r) => r.data as KiwifyEvent),
    onSuccess: (ev) => {
      refreshAll()
      toast({ title: `Reprocessado: ${RESULT_LABEL[ev.result]?.text ?? ev.result}`, variant: 'success' })
    },
    onError: () => toast({ title: 'Erro ao reprocessar', variant: 'destructive' }),
  })

  const toggleModule = (p: KiwifyProduct, mod: string) => {
    const modules = p.modules.includes(mod) ? p.modules.filter((m) => m !== mod) : [...p.modules, mod]
    setProduct.mutate({ productId: p.productId, modules })
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-6">
      <section>
        <h1 className="mb-1 text-xl font-semibold text-teal-900">Kiwify e acesso</h1>
        <p className="text-sm text-muted-foreground">
          Cada compra aprovada na Kiwify libera os módulos do produto para a conta com o mesmo e-mail. Reembolso, chargeback
          e cancelamento bloqueiam na hora; assinatura em atraso bloqueia depois da folga.
        </p>
        <p className="mt-2 text-xs text-gray-500">
          Endereço do webhook: <code className="rounded bg-gray-100 px-1.5 py-0.5">{WEBHOOK_URL}</code>
        </p>
      </section>

      <section className="rounded-lg border bg-white p-5">
        <h2 className="mb-4 text-sm font-semibold text-gray-800">Regras</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">Folga no atraso (dias)</label>
            <Input type="number" min={0} max={60} value={grace} onChange={(e) => setGrace(e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">Dias de teste</label>
            <Input type="number" min={1} max={90} value={trialDays} onChange={(e) => setTrialDays(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 pt-5 text-sm text-gray-700">
            <input type="checkbox" checked={trialOpen} onChange={(e) => setTrialOpen(e.target.checked)} />
            Teste grátis aberto (cadastro livre)
          </label>
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          Teste e cadastro livre entram na próxima etapa; por enquanto esse campo só fica guardado.
        </p>
        <Button
          className="mt-4 bg-teal-600 text-white hover:bg-teal-700"
          disabled={saveSettings.isPending}
          onClick={() => saveSettings.mutate()}
        >
          <Save className="mr-1.5 h-3.5 w-3.5" />
          {saveSettings.isPending ? 'Salvando...' : 'Salvar regras'}
        </Button>
      </section>

      <section className="rounded-lg border bg-white p-5">
        <h2 className="mb-1 text-sm font-semibold text-gray-800">Produtos</h2>
        <p className="mb-4 text-xs text-muted-foreground">
          O produto aparece aqui sozinho no primeiro aviso da Kiwify. Marque o que cada um libera.
        </p>
        {products.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhum produto ainda. Use “Testar webhook” na Kiwify ou espere a primeira venda.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-gray-500">
                <th className="py-2">Produto</th>
                {MODULES.map((m) => (
                  <th key={m.key} className="py-2 text-center">{m.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.productId} className="border-b last:border-0">
                  <td className="py-2">
                    <div className="font-medium text-gray-800">{p.name || 'Sem nome'}</div>
                    <div className="text-[11px] text-gray-400">{p.productId}</div>
                  </td>
                  {MODULES.map((m) => (
                    <td key={m.key} className="py-2 text-center">
                      <input
                        type="checkbox"
                        checked={p.modules.includes(m.key)}
                        disabled={setProduct.isPending}
                        onChange={() => toggleModule(p, m.key)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="rounded-lg border bg-white p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-800">Avisos recebidos</h2>
          <Button variant="outline" size="sm" onClick={() => refetchEvents()} disabled={isFetching}>
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>
        {events.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhum aviso ainda.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-gray-500">
                <th className="py-2">Quando</th>
                <th className="py-2">Evento</th>
                <th className="py-2">Cliente</th>
                <th className="py-2">Produto</th>
                <th className="py-2">Resultado</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {events.map((ev) => {
                const r = RESULT_LABEL[ev.result] ?? { text: ev.result, cls: 'bg-gray-100 text-gray-600' }
                return (
                  <Fragment key={ev.id}>
                    <tr className="border-b align-top">
                      <td className="py-2 text-xs text-gray-500">{fmt(ev.createdAt)}</td>
                      <td className="py-2 text-xs">{ev.eventType ?? '—'}</td>
                      <td className="py-2">
                        <div className="text-gray-800">{ev.customerName ?? '—'}</div>
                        <div className="text-[11px] text-gray-400">{ev.email ?? ''}</div>
                      </td>
                      <td className="py-2 text-xs">{ev.productName ?? ev.productId ?? '—'}</td>
                      <td className="py-2"><Pill {...r} /></td>
                      <td className="space-x-2 whitespace-nowrap py-2 text-right text-xs">
                        <button className="text-gray-500 hover:text-gray-800" onClick={() => setOpenEvent(openEvent === ev.id ? null : ev.id)}>
                          {openEvent === ev.id ? 'Fechar' : 'Ver dados'}
                        </button>
                        <button
                          className="text-teal-700 hover:text-teal-900 disabled:opacity-50"
                          disabled={reprocess.isPending}
                          onClick={() => reprocess.mutate(ev.id)}
                        >
                          Reprocessar
                        </button>
                      </td>
                    </tr>
                    {openEvent === ev.id && (
                      <tr className="border-b">
                        <td colSpan={6} className="pb-3">
                          <pre className="max-h-80 overflow-auto rounded bg-gray-50 p-3 text-[11px] text-gray-700">
                            {JSON.stringify(ev.payload, null, 2)}
                          </pre>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        )}
      </section>

      <section className="rounded-lg border bg-white p-5">
        <h2 className="mb-4 text-sm font-semibold text-gray-800">Acessos</h2>
        {grants.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhum acesso ainda.</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-gray-500">
                <th className="py-2">E-mail</th>
                <th className="py-2">Origem</th>
                <th className="py-2">Módulos</th>
                <th className="py-2">Situação</th>
                <th className="py-2">Conta</th>
                <th className="py-2">Atualizado</th>
              </tr>
            </thead>
            <tbody>
              {grants.map((g) => (
                <tr key={g.id} className="border-b last:border-0">
                  <td className="py-2 text-gray-800">{g.email}</td>
                  <td className="py-2 text-xs">{g.source}</td>
                  <td className="py-2 text-xs">
                    {g.modules.map((m) => MODULES.find((x) => x.key === m)?.label ?? m).join(', ') || '—'}
                  </td>
                  <td className="py-2">
                    <Pill {...STATUS_LABEL[g.status]} />
                    {g.note && <div className="mt-0.5 text-[11px] text-gray-400">{g.note}</div>}
                  </td>
                  <td className="py-2 text-xs">{g.companyId ? 'Vinculada' : 'Ainda sem conta'}</td>
                  <td className="py-2 text-xs text-gray-500">{fmt(g.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}
