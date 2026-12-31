'use client'

import { useRef, useState } from 'react'
import { Loader2, X } from 'lucide-react'

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
  }
}

const GAD_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID
const GAD_CONVERSION_LABEL = process.env.NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL
// Parâmetros de campanha repassados ao checkout para a Kiwify atribuir a venda
const TRACK = ['src', 'sck', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']

type Props = {
  plan: string
  price: string
  href: string
  label: string
  className: string
}

/**
 * Botão de assinatura: antes de ir para a Kiwify, pede nome, WhatsApp e e-mail,
 * grava o lead no Sende e abre o checkout com esses dados já preenchidos
 * (a Kiwify lê ?name=&email=&phone=).
 */
export default function PlanCheckoutButton({ plan, price, href, label, className }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [form, setForm] = useState({ name: '', phone: '', email: '', website: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function open(e: React.MouseEvent) {
    const dlg = dialogRef.current
    if (!dlg || typeof dlg.showModal !== 'function') return // navegador antigo: segue direto pro link
    e.preventDefault()
    setError('')
    dlg.showModal()
  }

  function formatPhone(raw: string) {
    const digits = raw.replace(/\D/g, '').slice(0, 11)
    if (digits.length <= 2) return digits
    if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const name = form.name.trim()
    const email = form.email.trim()
    let phone = form.phone.replace(/\D/g, '')
    if (phone.length > 11 && phone.startsWith('55')) phone = phone.slice(2)
    if (name.length < 2) return setError('Informe seu nome.')
    if (!/^(\d{10}|\d{11})$/.test(phone)) return setError('Informe o WhatsApp com DDD.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError('Informe um e-mail válido.')

    setError('')
    setLoading(true)
    // Grava o lead, mas não segura a pessoa: em no máximo 2,5s segue pro pagamento
    const save = fetch('/api/trial-lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, phone, website: form.website }),
      keepalive: true,
    }).catch(() => null)
    await Promise.race([save, new Promise((r) => setTimeout(r, 2500))])

    if (window.gtag && GAD_ID && GAD_CONVERSION_LABEL) {
      window.gtag('event', 'conversion', { send_to: `${GAD_ID}/${GAD_CONVERSION_LABEL}` })
    }

    const page = new URLSearchParams(window.location.search)
    const params: Record<string, string> = { name, email, phone }
    TRACK.forEach((k) => {
      const v = page.get(k)
      if (v) params[k] = v
    })
    // encodeURIComponent (espaço vira %20, não "+") pra o nome chegar certo no checkout
    const qs = Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')
    window.location.href = `${href.split('?')[0]}?${qs}`
  }

  const input =
    'w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-900 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600'

  return (
    <>
      <a href={href} onClick={open} className={className}>
        {label}
      </a>

      <dialog
        ref={dialogRef}
        onClick={(e) => e.target === dialogRef.current && dialogRef.current?.close()}
        className="w-[min(440px,calc(100vw-32px))] rounded-card p-0 shadow-2xl backdrop:bg-teal-900/70"
        aria-labelledby={`checkout-title-${plan}`}
      >
        <form onSubmit={handleSubmit} noValidate className="relative flex flex-col gap-4 p-6 text-left">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Fechar"
            className="absolute right-3 top-3 rounded-full p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
          >
            <X className="h-5 w-5" />
          </button>

          {/* honeypot — invisível para humanos, bots costumam preencher todo input */}
          <input
            type="text"
            name="website"
            value={form.website}
            onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="absolute -left-[9999px] h-px w-px opacity-0"
          />

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
              Plano {plan} · {price}/mês
            </p>
            <h3 id={`checkout-title-${plan}`} className="mt-1 text-xl font-bold text-teal-900">
              Falta pouco para começar
            </h3>
          </div>

          <label className="flex flex-col gap-1.5 text-sm font-medium text-gray-700">
            Nome
            <input
              autoComplete="name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className={input}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-gray-700">
            WhatsApp
            <input
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="(61) 99999-9999"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: formatPhone(e.target.value) }))}
              className={input}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-gray-700">
            E-mail
            <input
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className={input}
            />
          </label>

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-pill bg-coral px-8 py-3.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-coral-hover disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'CONTINUAR PARA O PAGAMENTO'}
          </button>
          <p className="text-center text-xs text-gray-400">
            Seus dados já vão preenchidos no pagamento seguro da Kiwify.
          </p>
        </form>
      </dialog>
    </>
  )
}
