import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

/**
 * Motion preference with an override.
 *
 * The site follows the system "reduce motion" setting, but the visitor can
 * turn motion on or off from the header. The choice is stored and applied to
 * <html data-motion="on|off"> before paint by the inline script in index.html,
 * so CSS loops and Framer Motion agree on one answer.
 */
const STORAGE_KEY = 'konnach.motion'
const QUERY = '(prefers-reduced-motion: reduce)'

export type MotionMode = 'on' | 'off'

type MotionContextValue = {
  motionOn: boolean
  toggleMotion: () => void
}

const MotionContext = createContext<MotionContextValue | null>(null)

function readStored(): MotionMode | null {
  if (typeof window === 'undefined') return null
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === 'on' || saved === 'off') return saved
  } catch {
    /* storage blocked: fall back to the system setting */
  }
  return null
}

function systemWantsNoMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia(QUERY).matches
}

function readMotion(): boolean {
  const stored = readStored()
  if (stored) return stored === 'on'
  return !systemWantsNoMotion()
}

export function MotionProvider({ children }: { children: ReactNode }) {
  const [motionOn, setMotionOn] = useState(readMotion)
  const hasChoice = useRef(readStored() !== null)

  useEffect(() => {
    const mode: MotionMode = motionOn ? 'on' : 'off'
    document.documentElement.dataset.motion = mode
    if (!hasChoice.current) return
    try {
      window.localStorage.setItem(STORAGE_KEY, mode)
    } catch {
      /* storage blocked: the choice still lasts this visit */
    }
  }, [motionOn])

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia(QUERY)
    const onChange = (event: MediaQueryListEvent) => {
      if (hasChoice.current) return
      setMotionOn(!event.matches)
    }
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const toggleMotion = useCallback(() => {
    hasChoice.current = true
    setMotionOn((current) => !current)
  }, [])

  return (
    <MotionContext.Provider value={{ motionOn, toggleMotion }}>{children}</MotionContext.Provider>
  )
}

export function useMotionPrefs(): MotionContextValue {
  const context = useContext(MotionContext)
  if (!context) {
    throw new Error('useMotionPrefs must be used inside MotionProvider')
  }
  return context
}

/** True when the visitor sees motion. Drop-in replacement for Framer's hook. */
export function useReducedMotion(): boolean {
  return !useMotionPrefs().motionOn
}
