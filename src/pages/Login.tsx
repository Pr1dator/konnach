import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import type { Role } from '@shared/types'
import { Logo } from '@/components/Logo'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { FormError } from '@/components/ui/States'
import { Toggles } from '@/components/ui/Toggles'
import { toApiError, type ApiError } from '@/lib/api'
import { useLang } from '@/lib/i18n'
import { usePageMeta } from '@/lib/seo'
import { useSession } from '@/lib/session'

export default function Login() {
  const { dict } = useLang()
  const text = dict.login
  const { user, demo, login, enterDemo } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)

  usePageMeta({ title: `${text.title} · ${dict.brand}`, description: text.body, path: '/connexion' })
  if (user) return <Navigate to="/app" replace />

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (reason) {
      setError(toApiError(reason))
      setBusy(false)
    }
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    void run(() => login(email, password))
  }
  const demos: [Role, string][] = [
    ['admin', dict.landing.end.admin],
    ['employee', dict.landing.end.employee],
  ]

  return (
    <div className="grid min-h-svh grid-rows-[auto_1fr] bg-sky">
      <header className="on-sky shell flex h-[4.5rem] items-center text-white">
        <Link to="/" aria-label={dict.brand}>
          <Logo />
        </Link>
        <Toggles className="ms-auto" />
      </header>
      <main className="grid place-items-center px-4 pb-16">
        <div className="rise relative w-full max-w-md overflow-hidden rounded-2xl bg-surface py-9 pe-6 ps-14 shadow-[0_40px_90px_-30px_rgba(6,10,50,0.7)] sm:pe-9 sm:ps-[4.5rem]">
          <span aria-hidden="true" className="absolute inset-y-0 start-9 w-0.5 bg-margin/70 sm:start-12" />
          <h1 className="text-3xl">{text.title}</h1>
          <p className="mt-2 text-sm text-muted">{text.body}</p>
          <form onSubmit={submit} className="mt-7 grid gap-4">
            <Input label={text.email} type="email" autoComplete="username" required dir="ltr" value={email} onChange={(event) => setEmail(event.target.value)} />
            <Input label={text.password} type="password" autoComplete="current-password" required dir="ltr" value={password} onChange={(event) => setPassword(event.target.value)} />
            <FormError error={error} />
            <Button type="submit" disabled={busy}>
              {busy ? dict.landing.opening : text.submit}
            </Button>
          </form>
          {demo ? (
            <div className="mt-7 border-t border-rule pt-5">
              <p className="text-sm text-muted">{text.demo}</p>
              <div className="mt-3 grid gap-2">
                {demos.map(([role, label]) => (
                  <Button key={role} variant="line" disabled={busy} onClick={() => run(() => enterDemo(role))}>
                    {label}
                  </Button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
        <p className="mt-8 text-center text-sm text-white/85">
          © {new Date().getFullYear()} · {dict.credit}
        </p>
      </main>
    </div>
  )
}
