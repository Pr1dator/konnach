import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { fill, useLang } from '@/lib/i18n'

export function Pagination({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) {
  const { dict } = useLang()
  if (pages <= 1) return null
  const label = fill(dict.ui.page, { page, pages })
  return (
    <nav aria-label={label} className="mt-5 flex items-center justify-between gap-3">
      <Button variant="line" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ArrowLeft aria-hidden="true" className="size-4 rtl:-scale-x-100" />
        <span className="max-sm:sr-only">{dict.ui.prev}</span>
      </Button>
      <span className="num text-sm text-muted">{label}</span>
      <Button variant="line" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        <span className="max-sm:sr-only">{dict.ui.next}</span>
        <ArrowRight aria-hidden="true" className="size-4 rtl:-scale-x-100" />
      </Button>
    </nav>
  )
}
