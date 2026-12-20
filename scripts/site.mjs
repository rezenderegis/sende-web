#!/usr/bin/env node
// Edita sites do gerenciador (tabela `sites`) a partir de arquivos locais.
//
//   npm run site:listar
//   npm run site:baixar -- <slug>      → baixa pra sites/<slug>/index.html
//   npm run site:enviar -- <slug>      → publica o arquivo local (na hora, sem deploy)
//   npm run site:enviar -- <slug> --forcar   → publica mesmo se o site mudou no gerenciador
//
// Por padrão fala com produção. Acrescente --local pra usar o backend rodando
// na máquina (NEXT_PUBLIC_API_URL do .env.local).
//
// Credenciais (de um usuário admin da plataforma) em .env.local:
//   SENDE_EMAIL=...
//   SENDE_PASSWORD=...

import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const SITES_DIR = path.join(ROOT, 'sites')

function loadEnvLocal() {
  const file = path.join(ROOT, '.env.local')
  if (!fs.existsSync(file)) return
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (!m || process.env[m[1]] !== undefined) continue
    process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}

function fail(msg) {
  console.error(`\n✖ ${msg}\n`)
  process.exit(1)
}

loadEnvLocal()
const PRODUCTION_API = 'https://api.sende.app.br'
const API = (process.argv.includes('--local') ? process.env.NEXT_PUBLIC_API_URL : process.env.SENDE_API_URL || PRODUCTION_API || '').replace(/\/+$/, '')
const EMAIL = process.env.SENDE_EMAIL
const PASSWORD = process.env.SENDE_PASSWORD

async function request(method, url, { token, body } = {}) {
  const res = await fetch(`${API}/api/v1${url}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const msg = Array.isArray(data?.message) ? data.message.join(', ') : data?.message
    fail(`${method} ${url} → ${res.status} ${msg ?? ''}`)
  }
  return data
}

async function login() {
  if (!API) fail('NEXT_PUBLIC_API_URL não definida no .env.local (necessária com --local)')
  if (!EMAIL || !PASSWORD) fail('Defina SENDE_EMAIL e SENDE_PASSWORD no .env.local (usuário admin da plataforma)')
  const { accessToken } = await request('POST', '/auth/login', { body: { email: EMAIL, password: PASSWORD } })
  return accessToken
}

async function findSite(token, slug) {
  const sites = await request('GET', '/admin/sites', { token })
  const site = sites.find((s) => s.slug === slug)
  if (!site) fail(`Nenhum site com slug "${slug}". Rode npm run site:listar pra ver os disponíveis.`)
  return site
}

const paths = (slug) => {
  const dir = path.join(SITES_DIR, slug)
  return { dir, html: path.join(dir, 'index.html'), meta: path.join(dir, '.site.json') }
}

async function listar() {
  const token = await login()
  const sites = await request('GET', '/admin/sites', { token })
  console.log(`\nAPI: ${API}\n`)
  for (const s of sites) {
    const local = fs.existsSync(paths(s.slug).html) ? '  [baixado]' : ''
    const status = s.isActive ? '' : '  (inativo)'
    console.log(`  ${s.slug.padEnd(28)} ${s.name} — ${s.companyName}${s.domain ? ` — ${s.domain}` : ''}${status}${local}`)
  }
  console.log()
}

async function baixar(slug) {
  const token = await login()
  const site = await findSite(token, slug)
  const p = paths(slug)

  if (fs.existsSync(p.html) && !process.argv.includes('--forcar')) {
    const local = fs.readFileSync(p.html, 'utf8')
    if (local !== site.content) {
      fail(`sites/${slug}/index.html tem alterações locais diferentes do gerenciador.\n  Envie antes (site:enviar) ou rode de novo com --forcar pra sobrescrever.`)
    }
  }

  fs.mkdirSync(p.dir, { recursive: true })
  fs.writeFileSync(p.html, site.content)
  fs.writeFileSync(p.meta, JSON.stringify({ id: site.id, slug, api: API, updatedAt: site.updatedAt }, null, 2) + '\n')
  console.log(`\n✔ Baixado: sites/${slug}/index.html  (${site.name} — ${site.companyName})\n`)
}

async function enviar(slug) {
  const p = paths(slug)
  if (!fs.existsSync(p.html)) fail(`sites/${slug}/index.html não existe. Rode npm run site:baixar -- ${slug} primeiro.`)
  const meta = fs.existsSync(p.meta) ? JSON.parse(fs.readFileSync(p.meta, 'utf8')) : null
  if (meta?.api && meta.api !== API) {
    fail(`Esse arquivo foi baixado de ${meta.api}, mas a API atual é ${API}. Use --local se baixou do backend local.`)
  }

  const token = await login()
  const site = await findSite(token, slug)
  const content = fs.readFileSync(p.html, 'utf8')

  if (content === site.content) {
    console.log('\nNada mudou — o gerenciador já tem esse conteúdo.\n')
    return
  }

  // Proteção contra sobrescrever edição feita pelo cliente no gerenciador
  // depois que o arquivo foi baixado.
  if (meta?.updatedAt && meta.updatedAt !== site.updatedAt && !process.argv.includes('--forcar')) {
    fail(
      `O site foi alterado no gerenciador depois que você baixou (${meta.updatedAt} → ${site.updatedAt}).\n` +
        `  Enviar agora apagaria essa alteração. Baixe de novo (salve suas mudanças antes) ou use --forcar.`,
    )
  }

  const updated = await request('PATCH', `/admin/sites/${site.id}`, { token, body: { content } })
  fs.writeFileSync(p.meta, JSON.stringify({ id: site.id, slug, api: API, updatedAt: updated.updatedAt }, null, 2) + '\n')
  console.log(`\n✔ Publicado: ${site.name}${site.domain ? ` (${site.domain})` : ''} — pode levar até ~30s pra aparecer.\n`)
}

const [cmd, slug] = process.argv.slice(2).filter((a) => !a.startsWith("--"))
const commands = { listar, baixar, enviar }

if (!commands[cmd]) fail('Uso: site.mjs <listar|baixar|enviar> [slug]')
if (cmd !== 'listar' && !slug) fail(`Informe o slug: npm run site:${cmd} -- <slug>`)
await commands[cmd](slug)
