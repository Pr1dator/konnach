import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Role, SessionUser } from '@shared/types'
import { SESSION_EXPIRED, api } from './api'

type SessionContextValue = {
  /** `undefined` while the first check runs, `null` when signed out. */
  user: SessionUser | null | undefined
  /** True when the server offers one-click demo accounts. */
  demo: boolean
  login: (email: string, password: string) => Promise<void>
  enterDemo: (role: Role) => Promise<void>
  logout: () => Promise<void>
}

const SessionContext = createContext<SessionContextValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined)
  const [demo, setDemo] = useState(false)

  useEffect(() => {
    api<{ user: SessionUser | null; demo: boolean }>('/api/auth/me').then(
      (data) => {
        setUser(data.user)
        setDemo(data.demo)
      },
      () => setUser(null),
    )
    const onExpired = () => setUser(null)
    window.addEventListener(SESSION_EXPIRED, onExpired)
    return () => window.removeEventListener(SESSION_EXPIRED, onExpired)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    setUser((await api<{ user: SessionUser }>('/api/auth/login', 'POST', { email, password })).user)
  }, [])
  const enterDemo = useCallback(async (role: Role) => {
    setUser((await api<{ user: SessionUser }>('/api/auth/demo', 'POST', { role })).user)
  }, [])
  const logout = useCallback(async () => {
    await api('/api/auth/logout', 'POST')
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, demo, login, enterDemo, logout }), [user, demo, login, enterDemo, logout])
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext)
  if (!context) throw new Error('useSession must be used inside SessionProvider')
  return context
}
