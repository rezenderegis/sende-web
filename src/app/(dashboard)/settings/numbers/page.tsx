'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Phone, Trash2, Copy, Settings2, AlertTriangle, QrCode, ShieldCheck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import api from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { toast } from '@/hooks/use-toast'
import { useAuthStore } from '@/store/auth.store'
import type { WhatsappNumber } from '@/types'
import { QrConnectDialog } from '@/components/whatsapp/qr-connect-dialog'

const isQr = (n: WhatsappNumber) => n.provider === 'evolution'

function DeleteNumberDialog({
  number,
  onConfirm,
  onCancel,
  isPending,
}: {
  number: WhatsappNumber
  onConfirm: () => void
  onCancel: () => void
  isPending: boolean
}) {
  const [typed, setTyped] = useState('')
  const match = typed.trim() === number.displayName.trim()

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-full max-w-md rounded-2xl border bg-white shadow-2xl p-6">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100">
            <AlertTriangle className="h-5 w-5 text-red-600" />
          </div>
          <div>
            <h2 className="font-semibold text-teal-900">Excluir número WhatsApp</h2>
            <p className="text-xs text-muted-foreground">Esta ação é irreversível</p>
          </div>
        </div>

        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 space-y-1">
          <p className="font-medium">Ao excluir este número:</p>
          <ul className="list-disc list-inside space-y-0.5 text-xs">
            <li>Todas as conversas serão desvinculadas</li>
            {isQr(number) ? (
              <li>O WhatsApp será desconectado do Sende</li>
            ) : (
              <li>O webhook da Meta deixará de funcionar</li>
            )}
            <li>As configurações de bot serão perdidas</li>
            {!isQr(number) && <li>Os templates sincronizados serão removidos</li>}
          </ul>
        </div>

        <div className="mb-5 space-y-2">
          <label className="text-sm text-gray-700">
            Digite <span className="font-semibold text-gray-900">{number.displayName}</span> para confirmar:
          </label>
          <Input
            autoFocus
            placeholder={number.displayName}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            className={match ? 'border-red-400 focus-visible:ring-red-400' : ''}
          />
        </div>

        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onCancel} disabled={isPending}>
            Cancelar
          </Button>
          <Button
            variant="destructive"
            className="flex-1"
            disabled={!match || isPending}
            onClick={onConfirm}
          >
            {isPending ? 'Excluindo...' : 'Excluir permanentemente'}
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function NumbersPage() {
  const router = useRouter()
  const qc = useQueryClient()
  const { user } = useAuthStore()
  const isOwner = user?.role === 'owner'
  // null = fechado; 'choose' = escolher o tipo; 'meta' / 'qr' = formulário do tipo
  const [formMode, setFormMode] = useState<null | 'choose' | 'meta' | 'qr'>(null)
  const showForm = formMode === 'meta'
  const setShowForm = (open: boolean) => setFormMode(open ? 'choose' : null)
  const [qrForm, setQrForm] = useState({ displayName: '', acceptTerms: false })
  const [qrDialog, setQrDialog] = useState<{ id: string; displayName: string; qr?: string | null } | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<WhatsappNumber | null>(null)
  const [form, setForm] = useState({
    phoneNumberId: '',
    wabaId: '',
    phoneNumber: '',
    displayName: '',
    accessToken: '',
  })

  const { data: numbers, isLoading } = useQuery<WhatsappNumber[]>({
    queryKey: ['whatsapp-numbers'],
    queryFn: () => api.get('/whatsapp/numbers').then((r) => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: typeof form) => api.post('/whatsapp/numbers', data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['whatsapp-numbers'] })
      setShowForm(false)
      setForm({ phoneNumberId: '', wabaId: '', phoneNumber: '', displayName: '', accessToken: '' })
      toast({ title: 'Número cadastrado com sucesso', variant: 'success' })
    },
    onError: (err: any) => {
      toast({
        title: 'Erro ao cadastrar',
        description: err.response?.data?.message || 'Tente novamente',
        variant: 'destructive',
      })
    },
  })

  const createQrMutation = useMutation({
    mutationFn: (data: typeof qrForm) => api.post('/whatsapp/numbers/qr', data).then((r) => r.data),
    onSuccess: (res: { number: WhatsappNumber; qrBase64: string | null }) => {
      qc.invalidateQueries({ queryKey: ['whatsapp-numbers'] })
      setFormMode(null)
      setQrForm({ displayName: '', acceptTerms: false })
      setQrDialog({ id: res.number.id, displayName: res.number.displayName, qr: res.qrBase64 })
    },
    onError: (err: any) => {
      toast({
        title: 'Não foi possível conectar por QR Code',
        description: err.response?.data?.message || 'Tente novamente',
        variant: 'destructive',
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/whatsapp/numbers/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['whatsapp-numbers'] })
      setDeleteTarget(null)
      toast({ title: 'Número removido permanentemente' })
    },
    onError: () => toast({ title: 'Erro ao excluir número', variant: 'destructive' }),
  })

  function copyId(id: string) {
    navigator.clipboard.writeText(id)
    toast({ title: 'ID copiado!' })
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    createMutation.mutate(form)
  }

  return (
    <div className="p-4 md:p-6 max-w-3xl">
      {qrDialog && (
        <QrConnectDialog
          numberId={qrDialog.id}
          displayName={qrDialog.displayName}
          initialQr={qrDialog.qr}
          onClose={() => {
            setQrDialog(null)
            qc.invalidateQueries({ queryKey: ['whatsapp-numbers'] })
          }}
        />
      )}
      {deleteTarget && (
        <DeleteNumberDialog
          number={deleteTarget}
          onConfirm={() => deleteMutation.mutate(deleteTarget.id)}
          onCancel={() => setDeleteTarget(null)}
          isPending={deleteMutation.isPending}
        />
      )}
      <div className="mb-6 flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-teal-900">Números WhatsApp</h1>
          <p className="text-sm text-muted-foreground">API Oficial da Meta ou conexão por QR Code</p>
        </div>
        <Button onClick={() => setFormMode(formMode ? null : 'choose')} className="gap-2 shrink-0">
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Adicionar número</span>
        </Button>
      </div>

      {formMode === 'choose' && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Como você quer conectar?</CardTitle>
            <CardDescription>Dá para ter números dos dois tipos na mesma conta</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setFormMode('meta')}
              className="rounded-xl border p-4 text-left transition hover:border-teal-500 hover:bg-teal-50"
            >
              <ShieldCheck className="mb-2 h-6 w-6 text-teal-600" />
              <p className="font-semibold text-gray-900">API Oficial (Meta)</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Sem risco de bloqueio, ideal para campanhas. Exige conta no Meta Business e templates aprovados fora da janela de 24h.
              </p>
            </button>
            {isOwner && (
              <button
                type="button"
                onClick={() => setFormMode('qr')}
                className="rounded-xl border p-4 text-left transition hover:border-teal-500 hover:bg-teal-50"
              >
                <QrCode className="mb-2 h-6 w-6 text-teal-600" />
                <p className="font-semibold text-gray-900">QR Code</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Use o WhatsApp que você já tem, lendo um QR Code. Sem templates nem janela de 24h. Conexão não oficial.
                </p>
              </button>
            )}
          </CardContent>
        </Card>
      )}

      {formMode === 'qr' && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Conectar por QR Code</CardTitle>
            <CardDescription>Depois de salvar, aparece o QR Code para ler com o celular</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                createQrMutation.mutate(qrForm)
              }}
              className="space-y-4"
            >
              <div className="space-y-2">
                <Label>Nome do número</Label>
                <Input
                  placeholder="Atendimento Loja"
                  value={qrForm.displayName}
                  onChange={(e) => setQrForm((f) => ({ ...f, displayName: e.target.value }))}
                  required
                />
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-2">
                <p className="font-semibold">Antes de conectar, leia:</p>
                <ul className="list-disc list-inside space-y-0.5">
                  <li>É uma conexão <b>não oficial</b> com o WhatsApp, pelo mesmo mecanismo do WhatsApp Web.</li>
                  <li>O WhatsApp pode <b>bloquear o número</b>, principalmente com envio em massa ou para quem não tem você salvo.</li>
                  <li>O celular precisa ficar com internet; às vezes será preciso ler o QR Code de novo.</li>
                  <li>Para campanhas grandes, prefira a API Oficial.</li>
                </ul>
                <label className="flex items-start gap-2 pt-1 text-sm">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={qrForm.acceptTerms}
                    onChange={(e) => setQrForm((f) => ({ ...f, acceptTerms: e.target.checked }))}
                  />
                  <span>Entendi os riscos e assumo a responsabilidade pelo uso deste número.</span>
                </label>
              </div>
              <div className="flex gap-3">
                <Button type="submit" disabled={!qrForm.acceptTerms || createQrMutation.isPending}>
                  {createQrMutation.isPending ? 'Gerando QR Code...' : 'Gerar QR Code'}
                </Button>
                <Button type="button" variant="outline" onClick={() => setFormMode(null)}>
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {showForm && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Cadastrar número</CardTitle>
            <CardDescription>Informe os dados da Meta WhatsApp Business API</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Phone Number ID (Meta)</Label>
                  <Input
                    placeholder="1163333003532964"
                    value={form.phoneNumberId}
                    onChange={(e) => setForm((f) => ({ ...f, phoneNumberId: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>WABA ID</Label>
                  <Input
                    placeholder="ID da conta WABA"
                    value={form.wabaId}
                    onChange={(e) => setForm((f) => ({ ...f, wabaId: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Número de telefone</Label>
                  <Input
                    placeholder="+5561993796669"
                    value={form.phoneNumber}
                    onChange={(e) => setForm((f) => ({ ...f, phoneNumber: e.target.value }))}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Nome de exibição</Label>
                  <Input
                    placeholder="Sendi Suporte"
                    value={form.displayName}
                    onChange={(e) => setForm((f) => ({ ...f, displayName: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Access Token da Meta</Label>
                <Input
                  type="password"
                  placeholder="EAAxxxxxxxx..."
                  value={form.accessToken}
                  onChange={(e) => setForm((f) => ({ ...f, accessToken: e.target.value }))}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Token de acesso permanente gerado no Meta Business Manager
                </p>
              </div>
              <div className="flex gap-3">
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Salvando...' : 'Salvar'}
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        {isLoading && <p className="text-sm text-muted-foreground">Carregando...</p>}

        {!isLoading && !numbers?.length && (
          <Card>
            <CardContent className="flex h-40 flex-col items-center justify-center gap-3 text-muted-foreground">
              <Phone className="h-10 w-10 opacity-20" />
              <p className="text-sm">Nenhum número cadastrado</p>
              <Button size="sm" variant="outline" onClick={() => setFormMode('choose')}>
                Adicionar primeiro número
              </Button>
            </CardContent>
          </Card>
        )}

        {numbers?.map((num) => (
          <Card key={num.id} className="overflow-hidden">
            <CardContent className="p-0">
              <div className="flex items-center gap-4 p-5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal-50">
                  <Phone className="h-5 w-5 text-teal-600" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-gray-900">{num.displayName}</p>
                    <Badge variant="outline" className="text-xs">
                      {isQr(num) ? 'QR Code' : 'API Oficial'}
                    </Badge>
                    {isQr(num) ? (
                      <Badge
                        variant={num.connectionStatus === 'connected' ? 'success' : num.connectionStatus === 'qr' ? 'warning' : 'destructive'}
                        className="text-xs"
                      >
                        {num.connectionStatus === 'connected'
                          ? 'Conectado'
                          : num.connectionStatus === 'qr'
                            ? 'Aguardando QR Code'
                            : 'Desconectado'}
                      </Badge>
                    ) : (
                      <Badge variant={num.isActive ? 'success' : 'secondary'} className="text-xs">
                        {num.isActive ? 'Ativo' : 'Inativo'}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {num.phoneNumber ? (isQr(num) ? `+${num.phoneNumber}` : num.phoneNumber) : 'Telefone aparece depois de conectar'}
                  </p>
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">ID: {num.id}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isQr(num) && num.connectionStatus !== 'connected' && isOwner && (
                    <Button
                      size="sm"
                      className="gap-2"
                      onClick={() => setQrDialog({ id: num.id, displayName: num.displayName })}
                    >
                      <QrCode className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">{num.connectionStatus === 'qr' ? 'Ler QR Code' : 'Reconectar'}</span>
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-2"
                    onClick={() => router.push(`/settings/numbers/${num.id}`)}
                  >
                    <Settings2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Configurar bot</span>
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-muted-foreground hover:text-gray-900"
                    onClick={() => copyId(num.id)}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                  {isOwner && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 text-destructive hover:bg-destructive/10"
                      onClick={() => setDeleteTarget(num)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
              </div>

              {num.systemPrompt && (
                <div className="border-t bg-gray-50 px-5 py-2.5">
                  <p className="text-xs text-muted-foreground truncate">
                    <span className="font-medium text-gray-600">Prompt: </span>
                    {num.systemPrompt}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
