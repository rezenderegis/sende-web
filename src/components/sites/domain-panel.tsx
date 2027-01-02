'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Clock, Copy, ExternalLink, Globe, History, RefreshCw, XCircle } from 'lucide-react'
import api from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from '@/hooks/use-toast'
import type { Site } from '@/types'

export interface DnsRecord {
  type: 'A' | 'CNAME' | 'TXT'
  name: string
  value: string
  purpose?: string
  found?: string[]
  ok?: boolean
}

export interface DomainCheck {
  at: string
  status: 'pending_dns' | 'pending_verification' | 'active' | 'error'
  source: 'painel' | 'claude' | 'auto'
  https: boolean | null
  detail: string
}

const CHECK_SOURCE: Record<string, string> = { painel: 'pelo painel', claude: 'pelo Claude', auto: 'automática' }

export interface DomainInfo {
  domain: string | null
  status: 'pending_dns' | 'pending_verification' | 'active' | 'error' | 'manual' | null
  records: DnsRecord[]
  checkedAt: string | null
  https: boolean | null
  checks: DomainCheck[]
  managed: boolean
  automationEnabled: boolean
}

function errMsg(err: any, fallback: string): string {
  const m = err?.response?.data?.message
  return (Array.isArray(m) ? m.join('; ') : m) || fallback
}

const STATUS: Record<string, { label: string; cls: string }> = {
  active: { label: 'Domínio ativo', cls: 'bg-teal-100 text-teal-800' },
  manual: { label: 'Domínio ativo (configurado pela equipe)', cls: 'bg-teal-100 text-teal-800' },
  pending_dns: { label: 'Aguardando o DNS', cls: 'bg-amber-100 text-amber-800' },
  pending_verification: { label: 'Aguardando verificação', cls: 'bg-amber-100 text-amber-800' },
  error: { label: 'Erro', cls: 'bg-red-100 text-red-700' },
}

export function domainStatusBadge(status: DomainInfo['status'] | string | null | undefined) {
  if (!status) return null
  const s = STATUS[status]
  return s ? <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${s.cls}`}>{s.label}</span> : null
}

function copy(text: string) {
  navigator.clipboard.writeText(text).then(
    () => toast({ title: 'Copiado' }),
    () => toast({ title: 'Não deu para copiar', variant: 'destructive' }),
  )
}

// Campo de domínio + instruções de DNS. Usado na aba "Domínio" da página.
export function DomainPanel({ site }: { site: Site }) {
  const qc = useQueryClient()
  const [value, setValue] = useState('')
  const key = ['site-domain', site.id]
  const { data: info, isLoading } = useQuery<DomainInfo>({
    queryKey: key,
    queryFn: () => api.get(`/sites-mine/${site.id}/domain`).then((r) => r.data),
  })

  const onDone = (data: DomainInfo) => {
    qc.setQueryData(key, data)
    qc.invalidateQueries({ queryKey: ['my-sites'] })
  }

  const connect = useMutation({
    mutationFn: (domain: string) => api.put(`/sites-mine/${site.id}/domain`, { domain }).then((r) => r.data as DomainInfo),
    onSuccess: (d) => {
      onDone(d)
      setValue('')
      toast({ title: 'Domínio adicionado — agora crie os registros no DNS', variant: 'success' })
    },
    onError: (e) => toast({ title: errMsg(e, 'Não deu para ligar o domínio'), variant: 'destructive' }),
  })

  const check = useMutation({
    mutationFn: () => api.post(`/sites-mine/${site.id}/domain/check`).then((r) => r.data as DomainInfo),
    onSuccess: (d) => {
      onDone(d)
      toast({
        title:
          d.status === 'active'
            ? d.https
              ? 'Domínio funcionando!'
              : 'DNS certo — o https ainda está sendo preparado'
            : 'Ainda não ficou pronto — o DNS pode levar algumas horas',
      })
    },
    onError: (e) => toast({ title: errMsg(e, 'Erro ao verificar'), variant: 'destructive' }),
  })

  const disconnect = useMutation({
    mutationFn: () => api.delete(`/sites-mine/${site.id}/domain`).then((r) => r.data as DomainInfo),
    onSuccess: (d) => {
      onDone(d)
      toast({ title: 'Domínio desligado' })
    },
    onError: (e) => toast({ title: errMsg(e, 'Erro ao desligar'), variant: 'destructive' }),
  })

  if (isLoading || !info) return <div className="rounded-xl border bg-white p-6 text-sm text-muted-foreground">Carregando...</div>

  const pending = info.status === 'pending_dns' || info.status === 'pending_verification'

  return (
    <div className="rounded-xl border bg-white p-6">
      <h2 className="mb-1 text-lg font-semibold text-gray-900">Domínio próprio</h2>

      {!info.domain ? (
        <>
          <p className="mb-4 text-sm text-muted-foreground">
            Sem domínio, a página fica no endereço provisório{' '}
            <a href={`/sites/${site.slug}`} target="_blank" rel="noreferrer" className="text-teal-600 hover:underline">
              sende.app.br/sites/{site.slug}
            </a>
            . Se você já tem um domínio (ex.: comprado no Registro.br), digite abaixo.
          </p>
          {!info.automationEnabled ? (
            <p className="text-sm text-amber-700">Fale com a gente para ligar o seu domínio.</p>
          ) : (
            <div className="flex max-w-xl flex-col gap-2 sm:flex-row">
              <Input value={value} onChange={(e) => setValue(e.target.value)} placeholder="minhaempresa.com.br" />
              <Button
                className="shrink-0 bg-teal-600 text-white hover:bg-teal-700"
                disabled={value.trim().length < 4 || connect.isPending}
                onClick={() => connect.mutate(value)}
              >
                {connect.isPending ? 'Verificando...' : 'Ligar domínio'}
              </Button>
            </div>
          )}
          {!site.isActive && <p className="mt-2 text-xs text-amber-700">A página precisa estar ativa para ligar um domínio.</p>}
        </>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Globe className="h-4 w-4 text-gray-500" />
            <a href={`https://${info.domain}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 font-medium text-teal-700 hover:underline">
              {info.domain} <ExternalLink className="h-3 w-3" />
            </a>
            {domainStatusBadge(info.status)}
          </div>
          <p className="-mt-2 mb-4 text-xs text-gray-500">
            O endereço provisório continua funcionando:{' '}
            <a href={`/sites/${site.slug}`} target="_blank" rel="noreferrer" className="text-teal-600 hover:underline">
              sende.app.br/sites/{site.slug}
            </a>
          </p>

          {info.status === 'manual' ? (
            <p className="flex items-center gap-1.5 text-sm text-teal-800">
              <CheckCircle2 className="h-4 w-4" /> Tudo certo: a página e o blog já abrem nesse domínio, com cadeado (https).
            </p>
          ) : info.status === 'active' ? (
            info.https === false ? (
              <p className="flex items-center gap-1.5 text-sm text-amber-800">
                <Clock className="h-4 w-4" /> O DNS está certo. O cadeado (https) ainda está sendo preparado — costuma levar alguns minutos.
              </p>
            ) : (
              <p className="flex items-center gap-1.5 text-sm text-teal-800">
                <CheckCircle2 className="h-4 w-4" /> Tudo certo: a página e o blog já abrem nesse domínio, com cadeado (https).
              </p>
            )
          ) : (
            <p className="mb-3 text-sm text-gray-700">
              Falta um passo: no painel onde o domínio foi comprado (Registro.br → Domínios → <b>{info.domain}</b> → DNS →
              Editar zona), crie {info.records.length === 1 ? 'este registro' : 'estes registros'}:
            </p>
          )}

          {info.managed && info.records.length > 0 && (
            <>
              {info.status === 'active' && <p className="mb-2 mt-4 text-xs font-medium text-gray-500">Registros de DNS</p>}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b text-xs text-muted-foreground">
                      <th className="py-2 pr-3">Tipo</th>
                      <th className="py-2 pr-3">Nome</th>
                      <th className="py-2 pr-3">Valor</th>
                      <th className="py-2 pr-3">Hoje no DNS</th>
                      <th className="py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {info.records.map((r, i) => (
                      <tr key={i} className="border-b last:border-0 align-top">
                        <td className="py-2 pr-3 font-mono">{r.type}</td>
                        <td className="py-2 pr-3 font-mono">{r.name || <span className="text-muted-foreground">(deixe vazio)</span>}</td>
                        <td className="py-2 pr-3 font-mono text-xs break-all">{r.value}</td>
                        <td className="py-2 pr-3 text-xs">
                          {r.ok === undefined ? (
                            <span className="text-muted-foreground">—</span>
                          ) : r.ok ? (
                            <span className="flex items-center gap-1 text-teal-700">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Certo
                            </span>
                          ) : (
                            <span className="flex items-start gap-1 text-red-600">
                              <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                              <span className="break-all">{r.found?.length ? `Está: ${r.found.join(', ')}` : 'Ainda não existe'}</span>
                            </span>
                          )}
                        </td>
                        <td className="py-2">
                          <Button size="sm" variant="outline" onClick={() => copy(r.value)}>
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {pending && (
                <>
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" />
                    Depois de salvar no DNS, pode levar de alguns minutos a algumas horas. O Sende confere sozinho a cada 10 minutos.
                  </p>
                  {info.records.some((r) => r.type === 'A') && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Se já existir outro registro A ou CNAME com o mesmo nome, apague antes — senão o domínio não funciona. Não apague os
                      registros de e-mail (MX).
                    </p>
                  )}
                </>
              )}
            </>
          )}

          {info.checks.length > 0 && (
            <div className="mt-5">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-gray-500">
                <History className="h-3.5 w-3.5" /> Histórico de verificações
              </p>
              <ul className="space-y-1.5">
                {info.checks.slice(0, 10).map((c, i) => (
                  <li key={i} className="flex flex-wrap items-start gap-x-2 gap-y-0.5 text-xs">
                    <span className="shrink-0 text-muted-foreground">
                      {new Date(c.at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })} · {CHECK_SOURCE[c.source] ?? c.source}
                    </span>
                    {domainStatusBadge(c.status)}
                    <span className="min-w-0 break-words text-gray-700">{c.detail}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-2">
            {info.managed && (
              <Button size="sm" variant="outline" disabled={check.isPending} onClick={() => check.mutate()}>
                <RefreshCw className={`mr-1 h-3.5 w-3.5 ${check.isPending ? 'animate-spin' : ''}`} />
                {check.isPending ? 'Consultando...' : pending ? 'Verificar agora' : 'Consultar domínio'}
              </Button>
            )}
            {info.checkedAt && (
              <span className="self-center text-xs text-muted-foreground">
                Última verificação: {new Date(info.checkedAt).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
              </span>
            )}
            {info.managed && (
              <Button
                size="sm"
                variant="outline"
                className="text-red-600"
                disabled={disconnect.isPending}
                onClick={() => confirm(`Desligar ${info.domain} desta página? Ela volta para o endereço provisório.`) && disconnect.mutate()}
              >
                Desligar domínio
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
