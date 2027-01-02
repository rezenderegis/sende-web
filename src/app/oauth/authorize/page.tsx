'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Image from 'next/image'
import { Button } from '@/components/ui/button'

const API = `${process.env.NEXT_PUBLIC_API_URL}/api/v1`

type State =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; clientName: string; redirectHost: string; userName: string | null }
  | { kind: 'sending' }

function goLogin() {
  const next = window.location.pathname + window.location.search
  window.location.href = `/login?next=${encodeURIComponent(next)}`
}

// Tela de "Autorizar" do conector: o Claude manda a pessoa pra cá quando ela
// adiciona o Sende como conector. Usa o login normal do painel.
function AuthorizeInner() {
  const params = useSearchParams()
  const [state, setState] = useState<State>({ kind: 'loading' })

  const clientId = params.get('client_id') ?? ''
  const redirectUri = params.get('redirect_uri') ?? ''

  useEffect(() => {
    const token = localStorage.getItem('sendi_token')
    if (!token) return goLogin()
    if (!clientId || !redirectUri || params.get('response_type') !== 'code') {
      setState({ kind: 'error', message: 'Link de autorização incompleto. Volte ao Claude e tente conectar de novo.' })
      return
    }
    const qs = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri })
    fetch(`${API}/claude-connector/client?${qs}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (res) => {
        if (res.status === 401) return goLogin()
        const data = await res.json().catch(() => ({}))
        if (!res.ok) return setState({ kind: 'error', message: data?.message || 'Não foi possível validar o pedido.' })
        let userName: string | null = null
        try {
          userName = JSON.parse(localStorage.getItem('sendi_user') ?? 'null')?.name ?? null
        } catch {}
        setState({ kind: 'ready', clientName: data.name, redirectHost: data.redirectHost, userName })
      })
      .catch(() => setState({ kind: 'error', message: 'Sem conexão com o Sende. Tente de novo.' }))
  }, [clientId, redirectUri, params])

  function deny() {
    const url = new URL(redirectUri)
    url.searchParams.set('error', 'access_denied')
    const st = params.get('state')
    if (st) url.searchParams.set('state', st)
    window.location.href = url.toString()
  }

  async function approve() {
    setState({ kind: 'sending' })
    const token = localStorage.getItem('sendi_token')
    const body: Record<string, string> = { client_id: clientId, redirect_uri: redirectUri, code_challenge: params.get('code_challenge') ?? '' }
    for (const k of ['code_challenge_method', 'state', 'scope', 'resource']) {
      const v = params.get(k)
      if (v) body[k] = v
    }
    try {
      const res = await fetch(`${API}/claude-connector/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (res.status === 401) return goLogin()
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        const msg = Array.isArray(data?.message) ? data.message.join('; ') : data?.message
        return setState({ kind: 'error', message: msg || 'Não foi possível autorizar.' })
      }
      window.location.href = data.redirectTo
    } catch {
      setState({ kind: 'error', message: 'Sem conexão com o Sende. Tente de novo.' })
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-sm">
        <div className="mb-5 flex justify-center">
          <Image src="/brand/sende-simbolo.svg" alt="Sende" width={44} height={44} priority />
        </div>

        {state.kind === 'loading' && <p className="text-center text-sm text-muted-foreground">Carregando...</p>}

        {state.kind === 'error' && (
          <div className="text-center">
            <h1 className="text-lg font-semibold text-gray-900">Não deu para conectar</h1>
            <p className="mt-2 text-sm text-gray-600">{state.message}</p>
          </div>
        )}

        {(state.kind === 'ready' || state.kind === 'sending') && (
          <>
            <h1 className="text-center text-xl font-bold text-gray-900">
              Conectar {state.kind === 'ready' ? state.clientName : ''} ao Sende
            </h1>
            <p className="mt-2 text-center text-sm text-gray-600">
              {state.kind === 'ready' && state.userName ? `Você está entrando como ${state.userName}. ` : ''}
              Ao autorizar, o Claude poderá, em nome da sua empresa:
            </p>
            <ul className="mt-4 space-y-2 rounded-xl bg-gray-50 p-4 text-sm text-gray-700">
              <li>• Ver as suas páginas e os posts do blog</li>
              <li>• Criar páginas e alterar o conteúdo delas</li>
              <li>• Criar e publicar posts no blog</li>
              <li>• Publicar rascunhos e voltar versões antigas</li>
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">
              Ele não acessa conversas, contatos nem outras áreas do Sende. Você pode desconectar quando quiser em Minhas
              Páginas.
              {state.kind === 'ready' ? ` Depois de autorizar, você volta para ${state.redirectHost}.` : ''}
            </p>
            <div className="mt-6 flex gap-2">
              <Button variant="outline" className="flex-1" onClick={deny} disabled={state.kind === 'sending'}>
                Cancelar
              </Button>
              <Button className="flex-1 bg-teal-600 text-white hover:bg-teal-700" onClick={approve} disabled={state.kind === 'sending'}>
                {state.kind === 'sending' ? 'Autorizando...' : 'Autorizar'}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default function AuthorizePage() {
  return (
    <Suspense fallback={null}>
      <AuthorizeInner />
    </Suspense>
  )
}
