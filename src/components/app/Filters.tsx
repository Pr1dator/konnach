import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Search } from 'lucide-react'
import { useLang } from '@/lib/i18n'
import { cn } from '@/lib/utils'

/** Search field that waits for a pause in typing. */
export function SearchBox({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const [text, setText] = useState(value)
  const timer = useRef(0)
  // Follows outside changes such as "clear filters" or the back button.
  useEffect(() => setText(value), [value])
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return (
    <div className="relative">
      <Search aria-hidden="true" className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        maxLength={80}
        value={text}
        onChange={(event) => {
          const next = event.target.value
          setText(next)
          window.clearTimeout(timer.current)
          timer.current = window.setTimeout(() => onChange(next.trim()), 300)
        }}
        className="control ps-9"
      />
    </div>
  )
}

export function FilterSelect({ label, value, onChange, options, all }: { label: string; value: string; onChange: (value: string) => void; options: [string, string][]; all?: string }) {
  return (
    <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} className={cn('control', value && all && 'border-brand bg-soft font-medium')}>
      {all ? <option value="">{all}</option> : null}
      {options.map(([key, text]) => (
        <option key={key} value={key}>
          {text}
        </option>
      ))}
    </select>
  )
}

export function PageHeader({ title, note, children }: { title: string; note?: string; children?: ReactNode }) {
  const { dict } = useLang()
  useEffect(() => {
    document.title = `${title} · ${dict.brand}`
  }, [title, dict.brand])
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl md:text-[2.1rem]">{title}</h1>
        {note ? <p className="num mt-1.5 text-sm text-muted">{note}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:*:flex-1">{children}</div> : null}
    </div>
  )
}
