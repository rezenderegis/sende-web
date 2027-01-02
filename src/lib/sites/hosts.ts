// Hosts do próprio Sende (não são domínio de cliente). Usado pelo
// middleware e pelas rotas /sites/* pra saber se a página está sendo
// servida dentro do sende.app.br ou no domínio do cliente.
export const SENDE_HOSTS = ['sende.app.br', 'www.sende.app.br', 'localhost', '127.0.0.1']

export function isSendeHost(host: string): boolean {
  const h = host.split(':')[0].toLowerCase()
  return SENDE_HOSTS.includes(h) || h.endsWith('.vercel.app')
}

// Página de cliente servida dentro do sende.app.br roda numa origem isolada
// (sandbox sem allow-same-origin): o HTML dela não consegue ler o login de
// quem está logado no painel. No domínio do cliente isso não é preciso.
export const SANDBOX_CSP =
  'sandbox allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads allow-top-navigation-by-user-activation'
