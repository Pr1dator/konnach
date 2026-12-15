import { Link } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { buttonClass } from '@/components/ui/Button'
import { useLang } from '@/lib/i18n'
import { usePageMeta } from '@/lib/seo'

export default function NotFound() {
  const { dict } = useLang()
  usePageMeta({ title: `404 · ${dict.brand}`, description: dict.notFound.body, path: '/404' })
  return (
    <main className="ruled relative grid min-h-svh content-center ps-16 pe-6 sm:ps-32">
      <span aria-hidden="true" className="absolute inset-y-0 start-10 w-0.5 bg-margin/70 sm:start-20" />
      <div className="relative w-fit max-w-xl bg-surface py-5 pe-8">
        <Logo />
        <h1 className="mt-8 text-[clamp(2rem,6vw,3.6rem)]">{dict.notFound.title}</h1>
        <p className="mt-4 text-muted">{dict.notFound.body}</p>
        <Link to="/" className={buttonClass('solid', 'mt-8')}>
          {dict.notFound.home}
        </Link>
      </div>
    </main>
  )
}
