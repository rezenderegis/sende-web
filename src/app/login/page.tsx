'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import api from '@/lib/api'
import { useAuthStore } from '@/store/auth.store'
import { toast } from '@/hooks/use-toast'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { GoogleButton, OrDivider } from '@/components/auth/google-button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const schema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(1, 'Senha obrigatória'),
})

type FormData = z.infer<typeof schema>

const GOOGLE_ERRORS: Record<string, (email?: string | null) => string> = {
  sem_acesso: (email) =>
    `Não achamos uma compra para ${email ?? 'esse e-mail'}. Entre com o mesmo e-mail usado na compra ou fale com o suporte.`,
  cancelado: () => 'Login com o Google cancelado.',
  google_off: () => 'Login com o Google indisponível no momento.',
  falhou: () => 'Não foi possível entrar com o Google. Tente de novo.',
}

export default function LoginPage() {
  const router = useRouter()
  const { setAuth } = useAuthStore()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    const erro = q.get('erro')
    if (erro && GOOGLE_ERRORS[erro]) {
      toast({ title: 'Não foi possível entrar', description: GOOGLE_ERRORS[erro](q.get('email')), variant: 'destructive' })
    }
  }, [])

  async function onSubmit(data: FormData) {
    try {
      const res = await api.post('/auth/login', data)
      setAuth(res.data.user, res.data.accessToken)
      // ?next=/caminho volta pra onde a pessoa estava (ex.: autorizar o Claude).
      // Só aceita caminho interno, nunca outro site.
      const next = new URLSearchParams(window.location.search).get('next')
      router.push(next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : '/dashboard')
    } catch {
      toast({ title: 'Erro', description: 'Email ou senha incorretos', variant: 'destructive' })
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1 text-center">
          <div className="flex justify-center">
            <Image src="/brand/sende-simbolo.svg" alt="Sende" width={48} height={48} priority />
          </div>
          <CardTitle className="text-2xl font-display">sende.</CardTitle>
          <CardDescription>Entre na sua conta</CardDescription>
        </CardHeader>
        <CardContent>
          <GoogleButton label="Entrar com Google" />
          <OrDivider text="ou com e-mail e senha" />
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="seu@email.com" {...register('email')} />
              {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input id="password" type="password" placeholder="••••••" {...register('password')} />
              {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Entrando...' : 'Entrar'}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Não tem conta?{' '}
            <Link href="/register" className="text-primary hover:underline">
              Criar agora
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
