'use client'

import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, Loader2, Smartphone, X } from 'lucide-react'
import api from '@/lib/api'
import { Button } from '@/components/ui/button'
import { toast } from '@/hooks/use-toast'

interface QrStatus {
  status: 'qr' | 'connected' | 'disconnected'
  qrBase64: string | null
  phoneNumber: string | null
}

/**
 * Mostra o QR Code de um número por QR Code e atualiza sozinho até o celular
 * conectar (o WhatsApp troca o QR a cada ~20 s).
 */
export function QrConnectDialog({
  numberId,
  displayName,
  initialQr,
  onClose,
}: {
  numberId: string
  displayName: string
  initialQr?: string | null
  onClose: () => void
}) {
  const qc = useQueryClient()
  const { data, isError } = useQuery<QrStatus>({
    queryKey: ['whatsapp-qr', numberId],
    queryFn: () => api.get(`/whatsapp/numbers/${numberId}/qr`).then((r) => r.data),
    refetchInterval: (q) => (q.state.data?.status === 'connected' ? false : 4000),
    refetchOnWindowFocus: false,
  })

  const connected = data?.status === 'connected'
  const qr = data?.qrBase64 ?? initialQr ?? null

  useEffect(() => {
    if (!connected) return
    qc.invalidateQueries({ queryKey: ['whatsapp-numbers'] })
    toast({ title: 'WhatsApp conectado!', variant: 'success' })
  }, [connected, qc])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="relative w-full max-w-md rounded-2xl border bg-white p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-muted-foreground hover:text-gray-900"
          aria-label="Fechar"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 className="font-semibold text-teal-900">Conectar “{displayName}”</h2>

        {connected ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <CheckCircle2 className="h-14 w-14 text-teal-600" />
            <p className="font-medium text-gray-900">Conectado</p>
            {data?.phoneNumber && <p className="text-sm text-muted-foreground">+{data.phoneNumber}</p>}
            <Button className="mt-2" onClick={onClose}>Concluir</Button>
          </div>
        ) : (
          <>
            <ol className="mt-3 space-y-1 text-sm text-gray-700">
              <li>1. Abra o WhatsApp no celular da empresa</li>
              <li>2. Toque em <b>Mais opções ⋮</b> ou <b>Configurações</b> → <b>Aparelhos conectados</b></li>
              <li>3. Toque em <b>Conectar um aparelho</b> e aponte para o código</li>
            </ol>
            <div className="mt-4 flex h-72 items-center justify-center rounded-xl border bg-gray-50">
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr} alt="QR Code do WhatsApp" className="h-64 w-64" />
              ) : isError ? (
                <p className="px-6 text-center text-sm text-red-600">
                  Não foi possível gerar o QR Code. Feche e tente de novo.
                </p>
              ) : (
                <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
              )}
            </div>
            <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
              <Smartphone className="h-3.5 w-3.5" />
              O código se renova sozinho. Mantenha esta janela aberta até conectar.
            </p>
          </>
        )}
      </div>
    </div>
  )
}
