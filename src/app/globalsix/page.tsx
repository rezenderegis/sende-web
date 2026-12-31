import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowRight,
  ArrowDown,
  BadgeCheck,
  Code2,
  Sparkles,
  Compass,
  Search,
  PenTool,
  Workflow,
  Rocket,
  TrendingUp,
  Mail,
  Phone,
  MapPin,
} from 'lucide-react'
import GlobalSixNav from '@/components/globalsix/nav'
import GlobalSixFooter from '@/components/globalsix/footer'
import GlobalSixWhatsAppFloat from '@/components/globalsix/whatsapp-float'
import GlobalSixLeadForm from '@/components/globalsix/lead-form'
import { notFound } from 'next/navigation'
import { isLandingPageActive } from '@/lib/landing-pages'

const GS_URL = 'https://www.globalsix.com.br'
const GS_TITLE = 'GlobalSix Technology — Sistemas, IA e o Sende'
const GS_DESCRIPTION =
  'GlobalSix é uma empresa de tecnologia especializada em sistemas sob medida, inteligência artificial e consultoria em projetos. Conheça também o Sende, nosso CRM conversacional para WhatsApp.'

const globalsixJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'GlobalSix Technology',
  url: GS_URL,
  logo: `${GS_URL}/brand/globalsix-logo-full.png`,
  description: GS_DESCRIPTION,
  brand: { '@type': 'Brand', name: 'Sende', url: 'https://sende.app.br' },
}

export const metadata: Metadata = {
  metadataBase: new URL(GS_URL),
  title: GS_TITLE,
  description: GS_DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    url: GS_URL,
    siteName: 'GlobalSix Technology',
    locale: 'pt_BR',
    title: GS_TITLE,
    description: GS_DESCRIPTION,
    images: [{ url: '/og/globalsix.png', width: 1200, height: 630, alt: GS_TITLE }],
  },
  twitter: { card: 'summary_large_image', title: GS_TITLE, description: GS_DESCRIPTION, images: ['/og/globalsix.png'] },
  verification: {
    other: {
      'msvalidate.01': '26A4610878C073C6344B5E972B548DCD',
    },
  },
}

/* ─── Hero ──────────────────────────────────────────────── */
function Hero() {
  return (
    <section className="relative overflow-hidden pb-20 pt-16 sm:pt-24">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-[#8257E5]/10 blur-3xl" />
        <div className="absolute -bottom-40 left-1/4 h-[420px] w-[420px] rounded-full bg-[#8257E5]/[0.07] blur-3xl" />
      </div>

      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-14 px-6 sm:px-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-1.5 text-xs font-semibold text-black/60">
              <Sparkles className="h-3.5 w-3.5 text-[#8257E5]" />
              Tecnologia · Automação · Inteligência Artificial
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-black px-4 py-1.5 text-xs font-semibold text-white">
              <BadgeCheck className="h-3.5 w-3.5 text-[#B399F0]" />
              Meta Business Partner — Tech Provider
            </span>
          </div>

          <h1 className="mt-6 font-display text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
            <span className="text-black">GlobalSix</span>
            <br />
            <span className="text-[#8257E5]">Technology</span>
          </h1>

          <p className="mt-6 max-w-lg text-base leading-relaxed text-black/60">
            Somos uma empresa de tecnologia especializada em oferecer soluções inovadoras para
            impulsionar negócios. Desenvolvemos sistemas e aplicativos sob medida, implementamos
            inteligência artificial, criamos funis de vendas e landing pages, e apoiamos projetos
            tecnológicos com consultoria estratégica — unindo inovação, eficiência e inteligência
            digital.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link
              href="#contato"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#8257E5] px-7 py-3.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-[#6f45cc]"
            >
              Agendar diagnóstico gratuito
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="#servicos"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-black/15 px-7 py-3.5 text-sm font-semibold text-black/70 transition-colors hover:bg-black/5"
            >
              Ver o que fazemos
            </Link>
          </div>

          <ul className="mt-8 flex flex-wrap gap-2">
            {['Sistemas sob medida', 'Inteligência Artificial', 'Landing Pages', 'Funis de Vendas', 'Consultoria'].map(
              (item) => (
                <li
                  key={item}
                  className="rounded-full border border-black/10 bg-white px-4 py-1.5 text-xs font-semibold text-black/70"
                >
                  {item}
                </li>
              ),
            )}
          </ul>
        </div>

        <div className="flex justify-center lg:justify-end">
          <Link
            href="#produtos"
            className="group flex h-56 w-56 shrink-0 flex-col items-center justify-center gap-2 rounded-full bg-[#8257E5] px-7 text-center text-white shadow-xl shadow-[#8257E5]/25 transition-transform hover:scale-[1.03] sm:h-64 sm:w-64"
          >
            <span className="text-lg font-bold leading-tight sm:text-xl">Conheça o Sende</span>
            <span className="text-[11px] font-medium leading-snug text-white/80 sm:text-xs">
              Nossa plataforma de atendimento conectada à API da Meta
            </span>
            <ArrowDown className="mt-1 h-5 w-5 transition-transform group-hover:translate-y-1" />
          </Link>
        </div>
      </div>
    </section>
  )
}

/* ─── Serviços ──────────────────────────────────────────── */
const services = [
  {
    icon: Code2,
    title: 'Desenvolvimento de Sistemas',
    desc: 'Projetamos e desenvolvemos aplicativos móveis, landing pages e sistemas corporativos sob medida. Nossas soluções combinam usabilidade, desempenho e escalabilidade para apoiar o crescimento da sua empresa.',
  },
  {
    icon: Sparkles,
    title: 'Inteligência Artificial',
    desc: 'Desenvolvemos agentes de IA e soluções de automação que aprimoram a tomada de decisões, otimizam fluxos de trabalho e aumentam a eficiência — de chatbots a modelos preditivos.',
  },
  {
    icon: Compass,
    title: 'Consultoria em Projetos',
    desc: 'Apoiamos o planejamento, a estratégia e a execução de projetos tecnológicos, incluindo a estruturação de aplicativos Android e iOS, alinhados aos objetivos do seu negócio.',
  },
]

function Services() {
  return (
    <section id="servicos" className="bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-6 sm:px-10">
        <div className="mb-14 max-w-xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8257E5]">Serviços</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-black sm:text-4xl">
            Nossos serviços
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {services.map((service) => {
            const Icon = service.icon
            return (
              <div
                key={service.title}
                className="rounded-3xl border border-black/5 bg-[#F5F4F2] p-8 transition-shadow hover:shadow-lg hover:shadow-black/5"
              >
                <div className="mb-5 inline-flex rounded-2xl bg-[#8257E5]/10 p-3 text-[#8257E5]">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="font-display text-lg font-bold text-black">{service.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-black/60">{service.desc}</p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ─── Produtos ──────────────────────────────────────────── */
function Products() {
  return (
    <section id="produtos" className="bg-[#F5F4F2] py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-6 sm:px-10">
        <div className="mb-14 max-w-xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8257E5]">Produto</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-black sm:text-4xl">
            Nosso produto
          </h2>
        </div>

        {/* Sende — carro-chefe */}
        <div className="relative overflow-hidden rounded-3xl bg-black p-8 text-white sm:p-10">
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#8257E5]/30 blur-3xl" />
          <span className="relative inline-flex items-center gap-2 rounded-full bg-[#8257E5] px-3.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
            Principal produto
          </span>
          <h3 className="relative mt-4 font-display text-2xl font-extrabold text-white sm:text-3xl">Sende</h3>
          <p className="relative mt-3 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
            O Sende é o nosso CRM conversacional para WhatsApp: atende clientes com inteligência
            artificial, organiza conversas em um inbox único, dispara campanhas segmentadas e
            automatiza cobrança, recompra e lembretes — tudo isso 24 horas por dia, mesmo quando
            sua equipe não está online.
          </p>
          <a
            href="https://sende.app.br"
            target="_blank"
            rel="noopener noreferrer"
            className="relative mt-6 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-black transition-colors hover:bg-white/90"
          >
            Conhecer o Sende
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </div>
    </section>
  )
}

/* ─── Números ───────────────────────────────────────────── */
const stats = [
  { label: 'Clientes atendidos', value: '+1.000' },
  { label: 'Projetos', value: '+50' },
  { label: 'Experiência', value: '+10 anos' },
  { label: 'Satisfação', value: '100%' },
]

function Stats() {
  return (
    <section id="sobre" className="bg-black py-16 text-white sm:py-20">
      <div className="mx-auto max-w-6xl px-6 sm:px-10">
        <p className="text-center text-xs font-bold uppercase tracking-[0.18em] text-[#B399F0]">
          Sobre nós
        </p>
        <h2 className="mt-3 text-center font-display text-2xl font-extrabold text-white sm:text-3xl">
          Alguns dos nossos números
        </h2>

        <div className="mt-12 grid grid-cols-2 gap-8 sm:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="font-display text-4xl font-extrabold text-[#B399F0] sm:text-5xl">
                {stat.value}
              </p>
              <p className="mt-2 text-sm font-medium text-white/50">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ─── Processo ──────────────────────────────────────────── */
const process = [
  {
    icon: Search,
    title: 'Descoberta',
    desc: 'Entendemos seu negócio, objetivos e desafios reais antes de propor qualquer solução.',
    deliverable: 'Diagnóstico do problema',
  },
  {
    icon: PenTool,
    title: 'Plano e Validação',
    desc: 'Desenhamos o caminho certo e validamos com você antes de construir — com plano, protótipo ou prova de conceito.',
    deliverable: 'Plano de execução validado',
  },
  {
    icon: Workflow,
    title: 'Execução',
    desc: 'Colocamos a solução em prática com entregas incrementais e comunicação constante — sem surpresa no final.',
    deliverable: 'Entregas parciais acompanhadas',
  },
  {
    icon: Rocket,
    title: 'Entrega',
    desc: 'Lançamos a solução no ar, testada e documentada, pronta pra gerar resultado de verdade.',
    deliverable: 'Solução em produção',
  },
  {
    icon: TrendingUp,
    title: 'Evolução Contínua',
    desc: 'Acompanhamos os resultados reais de perto e ajustamos com base no uso — o trabalho não termina na entrega.',
    deliverable: 'Acompanhamento pós-entrega',
  },
]

function Process() {
  return (
    <section className="bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-6 sm:px-10">
        <div className="mb-14 max-w-xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8257E5]">Metodologia</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-black sm:text-4xl">
            Nosso processo
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-black/60">
            O mesmo método vale pra sistemas sob medida, projetos de IA ou consultoria — o que muda é o entregável, não a forma de trabalhar.
          </p>
        </div>

        <div className="relative grid gap-10 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
          <div
            aria-hidden
            className="pointer-events-none absolute left-0 right-0 top-5 hidden h-px bg-black/10 lg:block"
          />
          {process.map((step, i) => {
            const Icon = step.icon
            return (
              <div key={step.title} className="relative">
                <div className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#8257E5] text-sm font-bold text-white">
                  {i + 1}
                </div>
                <Icon className="mb-3 mt-4 h-5 w-5 text-[#8257E5]" />
                <h3 className="font-display text-base font-bold text-black">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-black/60">{step.desc}</p>
                <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-[#8257E5]">
                  Você recebe: <span className="font-medium normal-case text-black/50">{step.deliverable}</span>
                </p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ─── Contato ───────────────────────────────────────────── */
function Contact() {
  return (
    <section id="contato" className="bg-[#F5F4F2] py-20 sm:py-24">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-6 sm:px-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8257E5]">Contato</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-black sm:text-4xl">
            Vamos conversar sobre o seu projeto
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-black/60">
            Preencha o formulário ou fale direto pelo WhatsApp. Agendamos um diagnóstico gratuito
            para entender o seu desafio.
          </p>

          <div className="mt-8 space-y-4">
            <p className="flex items-center gap-3 text-sm text-black/70">
              <Mail className="h-4 w-4 text-[#8257E5]" />
              comercial@globalsix.com.br
            </p>
            <p className="flex items-center gap-3 text-sm text-black/70">
              <Phone className="h-4 w-4 text-[#8257E5]" />
              +55 61 99379-6669
            </p>
            <p className="flex items-center gap-3 text-sm text-black/70">
              <MapPin className="h-4 w-4 text-[#8257E5]" />
              Brasília-DF, Brasil
            </p>
          </div>
        </div>

        <GlobalSixLeadForm />
      </div>
    </section>
  )
}

/* ─── Page ──────────────────────────────────────────────── */
export default async function GlobalSixPage() {
  if (!(await isLandingPageActive('globalsix'))) notFound()

  return (
    <div className="min-h-screen bg-[#F5F4F2] text-black">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(globalsixJsonLd) }} />
      <GlobalSixNav />
      <Hero />
      <Services />
      <Products />
      <Stats />
      <Process />
      <Contact />
      <GlobalSixFooter />
      <GlobalSixWhatsAppFloat />
    </div>
  )
}
