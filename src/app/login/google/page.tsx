'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import api from '@/lib/api'
import { useAuthStore } from '@/store/auth.store'

// O backend volta para cá com o token no fragmento (#token=...&next=...).
export default function GoogleReturnPage() {
  const router = useRouter()
  const { setAuth } = useAuthStore()

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1))
    const token = params.get('token')
    const next = params.get('next')
    history.replaceState(null, '', '/login/google')
    if (!token) {
      router.replace('/login?erro=falhou')
      return
    }
    api
      .get('/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => {
        setAuth(r.data, token)
        router.replace(next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : '/dashboard')
      })
      .catch(() => router.replace('/login?erro=falhou'))
  }, [router, setAuth])

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 text-sm text-muted-foreground">
      Entrando...
    </div>
  )
}
