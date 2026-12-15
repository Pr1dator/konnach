import * as Radix from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { FormError } from '@/components/ui/States'
import { toApiError, type ApiError } from '@/lib/api'
import { useLang } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type DialogProps = {
  open: boolean
  onClose: () => void
  title: string
  body?: string
  wide?: boolean
  children: ReactNode
}

export function Dialog({ open, onClose, title, body, wide, children }: DialogProps) {
  const { dict } = useLang()
  return (
    <Radix.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Radix.Portal>
        <Radix.Overlay className="fixed inset-0 z-40 grid items-end overflow-y-auto bg-[#0a0d24]/60 sm:place-items-center sm:p-6">
          <Radix.Content
            {...(body ? {} : { 'aria-describedby': undefined })}
            className={cn(
              'rise relative w-full rounded-t-2xl bg-surface p-5 shadow-[0_24px_70px_-20px_rgba(10,13,36,0.55)] [animation-duration:0.28s] sm:rounded-2xl sm:p-7',
              wide ? 'sm:max-w-3xl' : 'sm:max-w-lg',
            )}
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <Radix.Title className="text-2xl">{title}</Radix.Title>
                {body ? <Radix.Description className="mt-2 text-sm text-muted">{body}</Radix.Description> : null}
              </div>
              <Radix.Close aria-label={dict.ui.close} className="-me-2 -mt-1 grid size-10 shrink-0 place-items-center rounded-lg text-muted hover:bg-soft hover:text-ink">
                <X aria-hidden="true" className="size-5" />
              </Radix.Close>
            </div>
            {children}
          </Radix.Content>
        </Radix.Overlay>
      </Radix.Portal>
    </Radix.Root>
  )
}

/** Asks before an action that removes something, and shows why if the server refuses. */
export function Confirm({
  open,
  onClose,
  title,
  body,
  action,
  onConfirm,
}: Omit<DialogProps, 'children' | 'wide'> & { action: string; onConfirm: () => Promise<void> }) {
  const { dict } = useLang()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)

  const close = () => {
    setError(null)
    onClose()
  }
  async function confirm() {
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
      onClose()
    } catch (reason) {
      setError(toApiError(reason))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onClose={close} title={title} body={body}>
      <FormError error={error} className="mb-4" />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={close}>
          {dict.ui.back}
        </Button>
        <Button variant="danger" disabled={busy} onClick={confirm}>
          {action}
        </Button>
      </div>
    </Dialog>
  )
}
