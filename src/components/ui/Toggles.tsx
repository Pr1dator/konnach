import { Moon, Pause, Play, Sun } from 'lucide-react'
import { useLang } from '@/lib/i18n'
import { useMotionPrefs } from '@/lib/motion'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/utils'

const button = 'grid h-10 min-w-10 place-items-center rounded-lg text-sm transition-colors hover:bg-current/10'

/** Language, theme and motion. They inherit their colour, so they work on ink and on paper. */
export function Toggles({ className }: { className?: string }) {
  const { dict, lang, toggleLang } = useLang()
  const { theme, toggleTheme } = useTheme()
  const { motionOn, toggleMotion } = useMotionPrefs()
  const themeLabel = theme === 'dark' ? dict.ui.themeLight : dict.ui.themeDark
  const motionLabel = motionOn ? dict.ui.motionOff : dict.ui.motionOn
  const ThemeIcon = theme === 'dark' ? Sun : Moon
  const MotionIcon = motionOn ? Pause : Play
  return (
    <div className={cn('flex items-center', className)}>
      <button type="button" onClick={toggleLang} aria-label={dict.ui.langLabel} lang={lang === 'fr' ? 'ar' : 'fr'} className={cn(button, 'px-2.5')}>
        {dict.ui.lang}
      </button>
      <button type="button" onClick={toggleTheme} aria-label={themeLabel} title={themeLabel} className={button}>
        <ThemeIcon aria-hidden="true" className="size-4" />
      </button>
      <button type="button" onClick={toggleMotion} aria-label={motionLabel} title={motionLabel} className={button}>
        <MotionIcon aria-hidden="true" className="size-4" />
      </button>
    </div>
  )
}
