import { Suspense, useEffect } from 'react'
import { BookOpen, ClipboardList, LayoutDashboard, LogOut, UserRoundCog, Users, type LucideIcon } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Logo } from '@/components/Logo'
import { Loading } from '@/components/ui/States'
import { Toggles } from '@/components/ui/Toggles'
import { useLang } from '@/lib/i18n'
import { useSession } from '@/lib/session'
import { cn } from '@/lib/utils'

/** The sidebar is the margin of the notebook: one red line separates it from the page. */
export default function AppLayout() {
  const { dict } = useLang()
  const text = dict.app.nav
  const { user, demo, logout } = useSession()
  const { pathname } = useLocation()

  // Braces matter: recent browsers return a promise here, which React would take for a cleanup.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const links: [string, string, LucideIcon][] = [
    ['/app', text.home, LayoutDashboard],
    ['/app/commandes', text.orders, ClipboardList],
    ['/app/clients', text.clients, Users],
  ]
  if (user?.role === 'admin') links.push(['/app/journal', text.activity, BookOpen], ['/app/equipe', text.team, UserRoundCog])

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[14.5rem_1fr]">
      <a href="#contenu" className="sr-only z-50 rounded-lg bg-brand px-4 py-2 text-brand-ink focus:not-sr-only focus:fixed focus:start-4 focus:top-4">
        {dict.ui.skip}
      </a>

      <aside className="sticky top-0 hidden h-svh flex-col border-e-2 border-margin/70 bg-surface px-4 py-5 lg:flex">
        <Link to="/" title={text.site} className="px-2">
          <Logo />
        </Link>
        <nav className="mt-8 grid gap-1">
          {links.map(([to, label, Icon]) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/app'}
              className={({ isActive }) =>
                cn('flex h-10 items-center gap-3 rounded-lg px-3 text-[0.92rem] transition-colors', isActive ? 'bg-brand font-medium text-brand-ink' : 'text-muted hover:bg-soft hover:text-ink')
              }
            >
              <Icon aria-hidden="true" className="size-[1.1rem]" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t border-rule pt-4">
          <p className="truncate px-2 text-sm font-medium">{user?.name}</p>
          <p className="px-2 text-xs text-muted">{user ? dict.role[user.role] : ''}</p>
          <button type="button" onClick={logout} className="mt-3 flex h-10 w-full items-center gap-3 rounded-lg px-2 text-sm text-muted hover:bg-soft hover:text-ink">
            <LogOut aria-hidden="true" className="size-4 rtl:-scale-x-100" />
            {text.logout}
          </button>
        </div>
      </aside>

      <div className="min-w-0 pb-24 lg:pb-10">
        <header className="flex h-16 items-center gap-3 border-b border-line px-4 md:px-8">
          <Link to="/" className="lg:hidden" aria-label={dict.brand}>
            <Logo />
          </Link>
          {demo ? <p className="hidden truncate text-sm text-muted lg:block">{dict.app.demo}</p> : null}
          <Toggles className="ms-auto text-muted" />
          <button type="button" onClick={logout} aria-label={text.logout} className="grid size-10 place-items-center rounded-lg text-muted hover:bg-soft lg:hidden">
            <LogOut aria-hidden="true" className="size-4 rtl:-scale-x-100" />
          </button>
        </header>
        <main id="contenu" className="mx-auto max-w-[78rem] px-4 pt-6 md:px-8 md:pt-8">
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
          <p className="mt-10 border-t border-rule py-4 text-center text-sm text-muted">
            © {new Date().getFullYear()} · {dict.credit}
          </p>
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t-2 border-margin/70 bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
        {links.map(([to, label, Icon]) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/app'}
            className={({ isActive }) => cn('flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 text-[0.68rem]', isActive ? 'font-semibold text-brand' : 'text-muted')}
          >
            <Icon aria-hidden="true" className="size-5" />
            <span className="max-w-full truncate">{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
