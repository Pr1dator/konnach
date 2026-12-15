import { Ban, Check, CircleDashed, CircleDot, Inbox, PackageOpen, Truck, type LucideIcon } from 'lucide-react'
import { paymentState, type OrderRow, type OrderStatus, type PaymentState } from '@shared/types'
import { useLang } from '@/lib/i18n'
import { cn } from '@/lib/utils'

const STATUS: Record<OrderStatus, [LucideIcon, string]> = {
  new: [Inbox, 'text-brand bg-brand/10'],
  preparing: [PackageOpen, 'text-warn bg-warn/10'],
  shipped: [Truck, 'text-sea bg-sea/10'],
  delivered: [Check, 'text-ok bg-ok/10'],
  cancelled: [Ban, 'text-muted bg-muted/10'],
}

const PAYMENT: Record<PaymentState, [LucideIcon, string]> = {
  unpaid: [CircleDashed, 'text-margin'],
  partial: [CircleDot, 'text-warn'],
  paid: [Check, 'text-ok'],
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { dict } = useLang()
  const [Icon, tone] = STATUS[status]
  return (
    <span className={cn('inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-[0.8rem] font-medium', tone)}>
      <Icon aria-hidden="true" className="size-3.5" />
      {dict.status[status]}
    </span>
  )
}

export function PaymentBadge({ order }: { order: Pick<OrderRow, 'total' | 'paid' | 'status'> }) {
  const { dict } = useLang()
  if (order.status === 'cancelled') return <span className="text-muted">—</span>
  const state = paymentState(order)
  const [Icon, tone] = PAYMENT[state]
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap text-[0.8rem] font-medium', tone)}>
      <Icon aria-hidden="true" className="size-3.5" />
      {dict.payment[state]}
    </span>
  )
}
