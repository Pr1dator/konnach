import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Lang } from '@shared/types'
import { ar } from './dict.ar'
import { fr, type Dictionary } from './dict.fr'

const STORAGE_KEY = 'konnach.lang'

function readStored(): Lang {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'ar' ? 'ar' : 'fr'
  } catch {
    return 'fr'
  }
}

/** Replaces `{name}` in a translated sentence. */
export function fill(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))
}

function formatters(lang: Lang) {
  const locale = lang === 'ar' ? 'ar-TN' : 'fr-FR'
  const options = { timeZone: 'Africa/Tunis' } as const
  const exact = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  const round = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
  const day = new Intl.DateTimeFormat(locale, { ...options, day: 'numeric', month: 'short', year: 'numeric' })
  const moment = new Intl.DateTimeFormat(locale, { ...options, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  const month = new Intl.DateTimeFormat(locale, { ...options, month: 'short' })
  const unit = lang === 'ar' ? 'د.ت' : 'DT'
  // Isolated left-to-right, so amounts keep their order inside Arabic sentences.
  const isolate = (value: string) => (lang === 'ar' ? `\u2066${value}\u2069\u00a0${unit}` : `${value}\u00a0${unit}`)
  return {
    /** Millimes → "1 234,500 DT" */
    money: (millimes: number) => isolate(exact.format(millimes / 1000)),
    /** Millimes → "1 235 DT", for headlines and charts. */
    dinars: (millimes: number) => isolate(round.format(millimes / 1000)),
    number: (value: number) => round.format(value),
    day: (iso: string) => day.format(new Date(iso)),
    moment: (iso: string) => moment.format(new Date(iso)),
    month: (key: string) => month.format(new Date(`${key}-15T12:00:00Z`)),
  }
}

type LanguageContextValue = {
  lang: Lang
  dict: Dictionary
  toggleLang: () => void
  format: ReturnType<typeof formatters>
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(readStored)

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    try {
      window.localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      /* storage blocked: the choice still lasts this visit */
    }
  }, [lang])

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      dict: lang === 'ar' ? ar : fr,
      toggleLang: () => setLang((current) => (current === 'fr' ? 'ar' : 'fr')),
      format: formatters(lang),
    }),
    [lang],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLang(): LanguageContextValue {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('useLang must be used inside LanguageProvider')
  return context
}
