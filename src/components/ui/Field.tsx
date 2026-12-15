import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'
import { useLang } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Shared = {
  label: string
  /** Set when the server or the form refuses the value. */
  error?: boolean | string
  hideLabel?: boolean
  optional?: boolean
  className?: string
}

function Wrap({ label, error, hideLabel, optional, className, id, children }: Shared & { id: string; children: ReactNode }) {
  const { dict } = useLang()
  return (
    <div className={className}>
      <label htmlFor={id} className={cn('mb-1.5 block text-sm font-medium', hideLabel && 'sr-only')}>
        {label}
        {optional ? <span className="font-normal text-muted"> ({dict.ui.optional})</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-xs text-margin">
          {typeof error === 'string' ? error : dict.errors.field}
        </p>
      ) : null}
    </div>
  )
}

const aria = (id: string, error: Shared['error']) =>
  error ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {}

export function Input({ label, error, hideLabel, optional, className, ...props }: Shared & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return (
    <Wrap {...{ label, error, hideLabel, optional, className, id }}>
      <input id={id} className="control" {...aria(id, error)} {...props} />
    </Wrap>
  )
}

export function Select({
  label,
  error,
  hideLabel,
  optional,
  className,
  options,
  ...props
}: Shared & SelectHTMLAttributes<HTMLSelectElement> & { options: [value: string, label: string][] }) {
  const id = useId()
  return (
    <Wrap {...{ label, error, hideLabel, optional, className, id }}>
      <select id={id} className="control" {...aria(id, error)} {...props}>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </Wrap>
  )
}

export function Textarea({ label, optional, value, onChange }: Shared & { value: string; onChange: (value: string) => void }) {
  const id = useId()
  return (
    <Wrap {...{ label, optional, id }}>
      <textarea
        id={id}
        rows={2}
        maxLength={500}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="control h-auto resize-y py-2 md:h-auto"
      />
    </Wrap>
  )
}
