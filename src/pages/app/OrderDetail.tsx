import { useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { NEXT_STATUS, PAYMENT_METHODS, orderCode, paymentState, type Order, type OrderStatus, type PaymentMethod } from '@shared/types'
import { PageHeader } from '@/components/app/Filters'
import { OrderForm } from '@/components/app/OrderForm'
import { PaymentBadge, StatusBadge } from '@/components/ui/Badges'
import { Button } from '@/components/ui/Button'
import { Confirm } from '@/components/ui/Dialog'
import { Input, Select } from '@/components/ui/Field'
import { ErrorPanel, FormError, SkeletonRows } from '@/components/ui/States'
import { api, toApiError, type ApiError } from '@/lib/api'
import { fill, useLang } from '@/lib/i18n'
import { fromDinars, toDinars } from '@/lib/money'
import { useSession } from '@/lib/session'
import { useRemote } from '@/lib/useRemote'
import { cn } from '@/lib/utils'

const FLOW: OrderStatus[] = ['new', 'preparing', 'shipped', 'delivered']

export default function OrderDetail() {
  const { id = '' } = useParams()
  const { dict, format } = useLang()
  const text = dict.orders
  const { user } = useSession()
  const navigate = useNavigate()
  const remote = useRemote<{ order: Order }>(`/api/orders/${id}`)
  const [editing, setEditing] = useState(false)
  const [asking, setAsking] = useState<'cancel' | 'delete' | null>(null)
  const [moving, setMoving] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)

  if (remote.error) return <ErrorPanel error={remote.error} onRetry={remote.reload} />
  if (!remote.data || remote.loading) return <SkeletonRows />

  const { order } = remote.data
  const code = orderCode(order.number)
  const cancelled = order.status === 'cancelled'
  const left = cancelled ? 0 : order.total - order.paid
  const update = (next: Order) => remote.setData({ order: next })
  const setStatus = async (status: OrderStatus) =>
    update((await api<{ order: Order }>(`/api/orders/${order.id}/status`, 'PATCH', { status })).order)

  async function move(status: OrderStatus) {
    setMoving(true)
    setError(null)
    try {
      await setStatus(status)
    } catch (reason) {
      setError(toApiError(reason))
    } finally {
      setMoving(false)
    }
  }

  return (
    <>
      <Link to="/app/commandes" className="mb-4 inline-flex h-8 items-center gap-2 text-sm text-muted hover:text-ink">
        <ArrowLeft aria-hidden="true" className="size-4 rtl:-scale-x-100" />
        {text.title}
      </Link>
      <PageHeader title={code} note={fill(text.by, { date: format.day(order.date) })}>
        {cancelled ? null : (
          <Button variant="line" onClick={() => setEditing(true)}>
            <Pencil aria-hidden="true" className="size-4" />
            {dict.ui.edit}
          </Button>
        )}
        {user?.role === 'admin' && order.paid === 0 ? (
          <Button variant="danger" onClick={() => setAsking('delete')}>
            <Trash2 aria-hidden="true" className="size-4" />
            {dict.ui.remove}
          </Button>
        ) : null}
      </PageHeader>

      <div className="grid items-start gap-5 lg:grid-cols-[1.7fr_1fr]">
        <div className="grid gap-5">
          <section className="card p-5" aria-label={text.status}>
            {cancelled ? (
              <StatusBadge status="cancelled" />
            ) : (
              <ol className="grid grid-cols-4 gap-1.5">
                {FLOW.map((step, index) => {
                  const done = index <= FLOW.indexOf(order.status)
                  return (
                    <li key={step} aria-current={step === order.status ? 'step' : undefined} className="min-w-0">
                      <span className={cn('block h-1.5 rounded-full transition-colors duration-500', done ? 'bg-brand' : 'bg-soft')} />
                      <span className={cn('mt-2 block text-xs sm:text-sm', step === order.status ? 'font-semibold' : 'text-muted')}>{dict.status[step]}</span>
                    </li>
                  )
                })}
              </ol>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              {NEXT_STATUS[order.status].map((status, index) => {
                if (status === 'cancelled') {
                  return order.paid === 0 ? (
                    <Button key={status} variant="ghost" className="text-margin" disabled={moving} onClick={() => setAsking('cancel')}>
                      {text.cancelOrder}
                    </Button>
                  ) : null
                }
                const back = FLOW.indexOf(status) < FLOW.indexOf(order.status)
                const Icon = back ? ArrowLeft : ArrowRight
                return (
                  <Button key={status} variant={index === 0 && !back ? 'solid' : 'line'} className={back ? 'flex-row-reverse' : undefined} disabled={moving} onClick={() => move(status)}>
                    {cancelled ? text.reopen : `${text.move} : ${dict.status[status]}`}
                    {cancelled ? null : <Icon aria-hidden="true" className="size-4 rtl:-scale-x-100" />}
                  </Button>
                )
              })}
            </div>
            <FormError error={error} className="mt-4" />
          </section>

          <section className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-rule text-xs text-muted">
                  <th scope="col" className="px-4 py-3 text-start font-medium sm:px-5">{text.label}</th>
                  <th scope="col" className="px-2 py-3 text-end font-medium">{text.qty}</th>
                  <th scope="col" className="px-2 py-3 text-end font-medium max-sm:hidden">{text.price}</th>
                  <th scope="col" className="px-4 py-3 text-end font-medium sm:px-5">{text.amount}</th>
                </tr>
              </thead>
              <tbody>
                {order.lines.map((item, index) => (
                  <tr key={index} className="border-b border-line">
                    <td className="px-4 py-3 sm:px-5">{item.label}</td>
                    <td className="num px-2 py-3 text-end">{format.number(item.qty)}</td>
                    <td className="num px-2 py-3 text-end text-muted max-sm:hidden">{format.money(item.unitPrice)}</td>
                    <td className="num whitespace-nowrap px-4 py-3 text-end sm:px-5">{format.money(item.qty * item.unitPrice)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" colSpan={2} className="px-4 py-4 text-start font-medium sm:px-5">{text.total}</th>
                  <td className="max-sm:hidden" />
                  <td className="num whitespace-nowrap px-4 py-4 text-end font-display text-lg font-semibold sm:px-5">{format.money(order.total)}</td>
                </tr>
              </tfoot>
            </table>
            {order.notes ? <p className="whitespace-pre-line border-t border-rule px-4 py-4 text-sm text-muted sm:px-5">{order.notes}</p> : null}
          </section>
        </div>

        <div className="grid gap-5">
          <section className="card p-5 text-sm">
            <h2 className="text-lg">
              <Link to={`/app/clients/${order.client.id}`} className="text-brand underline-offset-4 hover:underline">
                {order.client.name}
              </Link>
            </h2>
            <p className="mt-1 text-muted">{dict.city[order.client.city]}</p>
            <a href={`tel:${order.phone.replace(/\s/g, '')}`} dir="ltr" className="num mt-2 inline-block py-1 hover:underline">
              {order.phone}
            </a>
          </section>

          <section className="card p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg">{text.payments}</h2>
              <PaymentBadge order={order} />
            </div>
            <dl className="num mt-4 grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-xs text-muted">{text.received}</dt>
                <dd className="mt-0.5 font-medium">{format.money(order.paid)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted">{text.left}</dt>
                <dd className={cn('mt-0.5 font-medium', left > 0 ? 'text-margin' : 'text-ok')}>{format.money(left)}</dd>
              </div>
            </dl>
            {order.payments.length === 0 ? (
              <p className="mt-4 border-t border-rule pt-4 text-sm text-muted">{text.noPayments}</p>
            ) : (
              <ul className="mt-4 border-t border-rule">
                {order.payments.map((payment, index) => (
                  <li key={index} className="border-b border-line py-3 text-sm">
                    <span className="flex justify-between gap-3">
                      <span>{dict.method[payment.method]}</span>
                      <span className="num font-medium">{format.money(payment.amount)}</span>
                    </span>
                    <span className="num mt-0.5 block text-xs text-muted">
                      {format.moment(payment.at)}, {fill(text.paidBy, { by: payment.by })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {!cancelled && paymentState(order) !== 'paid' ? <PaymentForm key={order.paid} order={order} left={left} onSaved={update} /> : null}
          </section>
        </div>
      </div>

      {editing ? (
        <OrderForm
          order={order}
          onClose={() => setEditing(false)}
          onSaved={(next) => {
            update(next)
            setEditing(false)
          }}
        />
      ) : null}
      <Confirm
        open={asking === 'cancel'}
        onClose={() => setAsking(null)}
        title={fill(text.cancelAsk, { code })}
        body={text.cancelBody}
        action={text.cancelOrder}
        onConfirm={() => setStatus('cancelled')}
      />
      <Confirm
        open={asking === 'delete'}
        onClose={() => setAsking(null)}
        title={fill(text.deleteAsk, { code })}
        body={text.deleteBody}
        action={dict.ui.remove}
        onConfirm={async () => {
          await api(`/api/orders/${order.id}`, 'DELETE')
          navigate('/app/commandes', { replace: true })
        }}
      />
    </>
  )
}

function PaymentForm({ order, left, onSaved }: { order: Order; left: number; onSaved: (order: Order) => void }) {
  const { dict } = useLang()
  const text = dict.orders
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState<PaymentMethod>('cash')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      onSaved((await api<{ order: Order }>(`/api/orders/${order.id}/payments`, 'POST', { amount: fromDinars(amount), method })).order)
    } catch (reason) {
      setError(toApiError(reason))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="mt-5 grid gap-3">
      <div className="relative">
        <Input label={text.payAmount} required inputMode="decimal" dir="ltr" placeholder="0,000" value={amount} onChange={(event) => setAmount(event.target.value)} error={Boolean(error?.fields.amount)} />
        <button type="button" onClick={() => setAmount(toDinars(left))} className="absolute end-0 top-0 text-sm font-medium text-brand underline-offset-4 hover:underline">
          {text.payAll}
        </button>
      </div>
      <Select label={text.payMethod} value={method} onChange={(event) => setMethod(event.target.value as PaymentMethod)} options={PAYMENT_METHODS.map((key) => [key, dict.method[key]])} />
      <FormError error={error} />
      <Button type="submit" disabled={busy}>{busy ? dict.ui.saving : text.pay}</Button>
    </form>
  )
}
