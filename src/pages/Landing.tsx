import { Suspense, lazy, useState } from 'react'
import { ArrowDown, ArrowRight, NotebookPen } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import type { Role } from '@shared/types'
import { Logo } from '@/components/Logo'
import { HeroDesk } from '@/components/landing/HeroDesk'
import { PaperHills } from '@/components/landing/PaperHills'
import { Button, buttonClass } from '@/components/ui/Button'
import { FormError } from '@/components/ui/States'
import { Toggles } from '@/components/ui/Toggles'
import { toApiError, type ApiError } from '@/lib/api'
import { useLang } from '@/lib/i18n'
import { usePageMeta } from '@/lib/seo'
import { useSession } from '@/lib/session'

const LandingSections = lazy(() => import('@/components/landing/LandingSections'))

const SHOPS = ['Épicerie El Amen', 'Café du Port', 'Pâtisserie Yasmine', 'Hôtel Dar Jasmin', 'Restaurant La Voile', 'Superette Ennour', 'Café Panorama', 'Épicerie du Marché']

export default function Landing() {
  const { dict } = useLang()
  const text = dict.landing
  const { user, demo, enterDemo } = useSession()
  const navigate = useNavigate()
  const [opening, setOpening] = useState<Role | null>(null)
  const [error, setError] = useState<ApiError | null>(null)

  usePageMeta({ title: text.metaTitle, description: text.metaBody })

  async function open(role: Role) {
    if (!demo) {
      navigate('/connexion')
      return
    }
    setOpening(role)
    setError(null)
    try {
      await enterDemo(role)
      navigate('/app')
    } catch (reason) {
      setError(toApiError(reason))
      setOpening(null)
    }
  }

  return (
    <>
      <a href="#contenu" className="sr-only z-50 rounded-lg bg-white px-4 py-2 text-[#1b2785] focus:not-sr-only focus:fixed focus:start-4 focus:top-4">
        {dict.ui.skip}
      </a>

      <div className="on-sky relative overflow-hidden bg-sky text-white">
        <header className="shell flex h-[4.5rem] items-center gap-8">
          <Link to="/" aria-label={dict.brand}>
            <Logo />
          </Link>
          <nav className="hidden gap-7 text-sm text-white/85 lg:flex">
            <a href="#principe" className="hover:text-white">{text.nav.how}</a>
            <a href="#chiffres" className="hover:text-white">{text.nav.figures}</a>
            <a href="#equipe" className="hover:text-white">{text.nav.team}</a>
          </nav>
          <Toggles className="ms-auto" />
          <Link to={user ? '/app' : '/connexion'} className="hidden h-10 items-center rounded-lg border border-white/35 px-4 text-sm font-medium hover:bg-white/10 sm:inline-flex">
            {user ? dict.app.nav.home : text.nav.login}
          </Link>
        </header>

        <main id="contenu">
          <div className="shell pt-8 text-center sm:pt-12">
            <p className="rise mx-auto inline-flex h-9 items-center gap-2 rounded-full border border-white/30 pe-4 ps-1.5 text-sm">
              <span className="grid size-6 place-items-center rounded-full bg-white text-[#2433a6]">
                <NotebookPen aria-hidden="true" className="size-3.5" />
              </span>
              {text.badge}
            </p>
            <h1 className="rise mt-6 text-[clamp(2.35rem,6vw,4.6rem)] [--delay:0.07s]">
              {text.title[0]}
              <br />
              {text.title[1]}
            </h1>
            <p className="rise mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/85 [--delay:0.14s] sm:text-lg">{text.lead}</p>
            <div className="rise mt-7 flex flex-wrap items-center justify-center gap-3 [--delay:0.21s]">
              <Button variant="paper" className="md:h-11" disabled={opening !== null} onClick={() => open('admin')}>
                {opening === 'admin' ? text.opening : text.try}
                <ArrowRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
              </Button>
              <a href="#principe" className="inline-flex h-11 items-center gap-2 rounded-lg px-4 text-[0.9rem] font-medium hover:bg-white/10">
                {text.how}
                <ArrowDown aria-hidden="true" className="size-4" />
              </a>
            </div>
            {error ? <FormError error={error} className="mx-auto mt-4 max-w-md bg-white" /> : null}
          </div>

          <div className="rise relative mt-12 px-3 pb-10 [--delay:0.3s] sm:px-6 sm:pb-12 lg:pb-20">
            <HeroDesk />
          </div>
        </main>
        <PaperHills className="absolute inset-x-0 bottom-0 h-52 sm:h-72 lg:h-[21rem]" />
      </div>

      <section aria-label={text.marquee} className="marquee relative -mt-6 overflow-hidden pb-4">
        <p className="sr-only">{SHOPS.join(', ')}</p>
        <div aria-hidden="true" dir="ltr" className="marquee-track flex w-max">
          {[...SHOPS, ...SHOPS].map((shop, index) => (
            <span key={index} className="hand whitespace-nowrap px-8 py-2 text-lg text-brand">
              {shop}
            </span>
          ))}
        </div>
      </section>

      <Suspense fallback={<div className="min-h-[110rem]" />}>
        <LandingSections />
      </Suspense>

      <section className="on-sky bg-sky text-white">
        <div className="shell grid gap-8 py-16 md:grid-cols-[1.3fr_1fr] md:items-end md:py-24">
          <div>
            <h2 className="text-[clamp(2.2rem,6vw,4.4rem)]">{text.end.title}</h2>
            <p className="mt-4 max-w-lg text-white/85 md:text-lg">{text.end.body}</p>
          </div>
          <div className="flex flex-wrap gap-3 md:justify-end">
            <Button variant="paper" className="md:h-11" disabled={opening !== null} onClick={() => open('admin')}>
              {text.end.admin}
            </Button>
            <button type="button" disabled={opening !== null} onClick={() => open('employee')} className={buttonClass('ghost', 'border border-white/35 text-white hover:bg-white/10 md:h-11')}>
              {text.end.employee}
            </button>
            {error ? <FormError error={error} className="w-full bg-white" /> : null}
          </div>
        </div>
        <footer className="shell flex flex-wrap items-center justify-between gap-4 border-t border-white/20 py-6 text-sm text-white/80">
          <Logo className="text-base text-white" />
          <p>{text.footer}</p>
          <p className="w-full text-center font-medium text-white">
            © {new Date().getFullYear()} · {dict.credit}
          </p>
        </footer>
      </section>
    </>
  )
}
