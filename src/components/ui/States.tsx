import { RefreshCw } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import type { ApiError } from '@/lib/api'
import { useLang } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export function Loading() {
  const { dict } = useLang()
  return (
    <div role="status" className="grid min-h-[60vh] place-items-center text-sm text-muted">
      {dict.ui.loading}
    </div>
  )
}

export function SkeletonRows({ rows = 8 }: { rows?: number }) {
  const { dict } = useLang()
  return (
    <div role="status" aria-label={dict.ui.loading} className="card animate-pulse divide-y divide-line">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-6 px-4 py-4">
          <div className="h-4 w-20 rounded bg-soft" />
          <div className="h-4 flex-1 rounded bg-soft" />
          <div className="h-4 w-24 rounded bg-soft" />
        </div>
      ))}
    </div>
  )
}

export function ErrorPanel({ error, onRetry }: { error: ApiError; onRetry: () => void }) {
  const { dict } = useLang()
  return (
    <div role="alert" className="card px-6 py-12 text-center">
      <p className="font-display text-xl font-semibold">{dict.errors.title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">{dict.errors[error.code] ?? dict.errors.server_error}</p>
      <Button variant="line" onClick={onRetry} className="mt-6">
        <RefreshCw aria-hidden="true" className="size-4" />
        {dict.ui.retry}
      </Button>
    </div>
  )
}

export function Empty({ title, body, children }: { title: string; body?: string; children?: ReactNode }) {
  return (
    <div className="card px-6 py-14 text-center">
      <p className="font-display text-xl font-semibold">{title}</p>
      {body ? <p className="mt-2 text-sm text-muted">{body}</p> : null}
      {children ? <div className="mt-6 flex justify-center">{children}</div> : null}
    </div>
  )
}

/** Message under a form when the server refuses it. */
export function FormError({ error, className }: { error: ApiError | null; className?: string }) {
  const { dict } = useLang()
  if (!error) return null
  return (
    <p role="alert" className={cn('rounded-lg border border-margin/40 bg-margin/8 px-3 py-2 text-sm text-margin', className)}>
      {dict.errors[error.code] ?? dict.errors.server_error}
    </p>
  )
}
