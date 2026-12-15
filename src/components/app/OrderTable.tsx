import { Link } from 'react-router-dom'
import { orderCode, type OrderRow } from '@shared/types'
import { PaymentBadge, StatusBadge } from '@/components/ui/Badges'
import { useLang } from '@/lib/i18n'
import { cn } from '@/lib/utils'

/** A table on wide screens, stacked entries on phones. */
export function OrderTable({ items, hideClient, busy }: { items: OrderRow[]; hideClient?: boolean; busy?: boolean }) {
  const { dict, format } = useLang()
  const text = dict.orders
  const left = (order: OrderRow) => (order.status === 'cancelled' ? 0 : order.total - order.paid)

  return (
    <div className={cn('card overflow-hidden transition-opacity', busy && 'opacity-60')} aria-busy={busy}>
      <table className="hidden w-full text-sm md:table">
        <thead>
          <tr className="border-b border-rule text-start text-xs text-muted">
            <th scope="col" className="px-2.5 py-3 xl:px-4 text-start font-medium">{text.number}</th>
            {hideClient ? null : <th scope="col" className="px-2.5 py-3 xl:px-4 text-start font-medium">{text.client}</th>}
            <th scope="col" className="px-2.5 py-3 xl:px-4 text-start font-medium max-xl:hidden">{text.date}</th>
            <th scope="col" className="px-2.5 py-3 xl:px-4 text-start font-medium">{text.status}</th>
            <th scope="col" className="px-2.5 py-3 xl:px-4 text-start font-medium">{text.payment}</th>
            <th scope="col" className="px-2.5 py-3 xl:px-4 text-end font-medium">{text.total}</th>
            <th scope="col" className="px-2.5 py-3 xl:px-4 text-end font-medium">{text.left}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((order) => (
            <tr key={order.id} className="relative border-b border-line last:border-0 hover:bg-soft/60">
              <td className="num whitespace-nowrap px-2.5 py-3 xl:px-4 font-medium">
                {/* The link covers the whole row. */}
                <Link to={`/app/commandes/${order.id}`} className="text-brand after:absolute after:inset-0">
                  <bdi>{orderCode(order.number)}</bdi>
                </Link>
                <span className="block text-xs font-normal text-muted xl:hidden">{format.day(order.date)}</span>
              </td>
              {hideClient ? null : (
                <td className="max-w-56 truncate px-2.5 py-3 xl:px-4">
                  {order.client.name}
                  <span className="block text-xs text-muted">{dict.city[order.client.city]}</span>
                </td>
              )}
              <td className="num whitespace-nowrap px-2.5 py-3 xl:px-4 text-muted max-xl:hidden">{format.day(order.date)}</td>
              <td className="px-2.5 py-3 xl:px-4"><StatusBadge status={order.status} /></td>
              <td className="px-2.5 py-3 xl:px-4"><PaymentBadge order={order} /></td>
              <td className="num whitespace-nowrap px-2.5 py-3 xl:px-4 text-end">{format.money(order.total)}</td>
              <td className={cn('num whitespace-nowrap px-2.5 py-3 xl:px-4 text-end', left(order) > 0 ? 'font-medium' : 'text-muted')}>
                {left(order) > 0 ? format.money(left(order)) : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <ul className="divide-y divide-line md:hidden">
        {items.map((order) => (
          <li key={order.id}>
            <Link to={`/app/commandes/${order.id}`} className="grid gap-2 px-4 py-3.5 active:bg-soft">
              <span className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate font-medium">{hideClient ? <bdi>{orderCode(order.number)}</bdi> : order.client.name}</span>
                <span className="num shrink-0 text-sm">{format.money(order.total)}</span>
              </span>
              <span className="flex items-center gap-3 text-xs text-muted">
                {hideClient ? null : <bdi className="num">{orderCode(order.number)}</bdi>}
                <span className="num">{format.day(order.date)}</span>
              </span>
              <span className="flex items-center justify-between gap-3">
                <StatusBadge status={order.status} />
                <PaymentBadge order={order} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
