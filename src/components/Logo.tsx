import { useLang } from '@/lib/i18n'
import { cn } from '@/lib/utils'

/** A notebook page: ruled lines and the red margin. */
export function Logo({ className }: { className?: string }) {
  const { dict } = useLang()
  return (
    <span className={cn('inline-flex items-center gap-2.5 font-display text-xl font-semibold tracking-tight', className)}>
      <svg viewBox="0 0 28 28" aria-hidden="true" className="size-7">
        <rect x="3" y="1.5" width="22" height="25" rx="4" fill="#fff" />
        <path d="M12 9h9M12 14h9M12 19h5.5" stroke="#2433a6" strokeWidth="2" strokeLinecap="round" />
        <path d="M8.2 1.5v25" stroke="#d42c45" strokeWidth="1.8" />
        <rect x="3" y="1.5" width="22" height="25" rx="4" fill="none" stroke="#2433a6" strokeOpacity=".25" />
      </svg>
      {dict.brand}
    </span>
  )
}
