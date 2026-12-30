import { useQuery } from '@tanstack/react-query'
import api from '@/lib/api'
import type { WhatsappNumber } from '@/types'

/**
 * Números da empresa (mesmo cache ['whatsapp-numbers'] usado no resto do painel)
 * e um atalho para saber se um número é conectado por QR Code — nesses não
 * existe janela de 24h nem template.
 */
export function useWhatsappNumbers() {
  const query = useQuery<WhatsappNumber[]>({
    queryKey: ['whatsapp-numbers'],
    queryFn: () => api.get('/whatsapp/numbers').then((r) => r.data),
    staleTime: 60_000,
  })
  const numbers = query.data ?? []
  const isQrNumber = (id: string | null | undefined) =>
    !!id && numbers.some((n) => n.id === id && n.provider === 'evolution')
  return { ...query, numbers, isQrNumber }
}
