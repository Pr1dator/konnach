import { useState, type FormEvent } from 'react'
import { Plus, X } from 'lucide-react'
import { linesTotal, type ClientOption, type Order, type OrderInput } from '@shared/types'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { Input, Select, Textarea } from '@/components/ui/Field'
import { ErrorPanel, FormError, Loading } from '@/components/ui/States'
import { api, toApiError, type ApiError } from '@/lib/api'
import { useLang } from '@/lib/i18n'
import { fromDinars, toDinars } from '@/lib/money'
import { useRemote } from '@/lib/useRemote'

type Line = { key: number; label: string; qty: string; price: string }
let nextKey = 0
const line = (label = '', qty = '1', price = ''): Line => ({ key: (nextKey += 1), label, qty, price })

type Props = { order?: Order; clientId?: string; onClose: () => void; onSaved: (order: Order) => void }

/** Creates an order, or edits `order` when given. Mounted only while open, so it always starts fresh. */
export function OrderForm({ order, clientId, onClose, onSaved }: Props) {
  const { dict } = useLang()
  const clients = useRemote<{ items: ClientOption[] }>('/api/clients/options')
  return (
    <Dialog open wide onClose={onClose} title={order ? dict.orders.edit : dict.orders.add}>
      {clients.error ? (
        <ErrorPanel error={clients.error} onRetry={clients.reload} />
      ) : clients.data ? (
        <Fields clients={clients.data.items} {...{ order, clientId, onClose, onSaved }} />
      ) : (
        <Loading />
      )}
    </Dialog>
  )
}

function Fields({ clients, order, clientId, onClose, onSaved }: Props & { clients: ClientOption[] }) {
  const { dict, format } = useLang()
  const text = dict.orders
  const [client, setClient] = useState(order?.client.id ?? clientId ?? '')
  const [lines, setLines] = useState<Line[]>(() =>
    order ? order.lines.map((item) => line(item.label, String(item.qty), toDinars(item.unitPrice))) : [line()],
  )
  const [notes, setNotes] = useState(order?.notes ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiError | null>(null)

  const parsed = lines.map((item) => ({ label: item.label, qty: Number(item.qty) || 0, unitPrice: fromDinars(item.price) }))
  const change = (key: number, patch: Partial<Line>) =>
    setLines((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)))

  async function submit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    const input: OrderInput = { client, lines: parsed, notes }
    try {
      const saved = await api<{ order: Order }>(order ? `/api/orders/${order.id}` : '/api/orders', order ? 'PUT' : 'POST', input)
      onSaved(saved.order)
    } catch (reason) {
      setError(toApiError(reason))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      <Select
        label={text.client}
        required
        value={client}
        onChange={(event) => setClient(event.target.value)}
        error={Boolean(error?.fields.client)}
        options={[['', text.chooseClient], ...clients.map((item): [string, string] => [item.id, `${item.name} · ${dict.city[item.city]}`])]}
      />

      <fieldset>
        <legend className="mb-2 text-sm font-medium">{text.lines}</legend>
        <div className="grid gap-3">
          {lines.map((item, index) => (
            <div key={item.key} className="grid grid-cols-[5rem_1fr_2.75rem] items-start gap-2 border-b border-rule pb-3 sm:grid-cols-[1fr_5.5rem_9rem_2.75rem] sm:border-0 sm:pb-0">
              <Input
                label={text.label}
                hideLabel={index > 0}
                required
                minLength={2}
                maxLength={80}
                value={item.label}
                onChange={(event) => change(item.key, { label: event.target.value })}
                error={Boolean(error?.fields[`lines.${index}.label`])}
                className="max-sm:col-span-3"
              />
              <Input
                label={text.qty}
                hideLabel={index > 0}
                required
                type="number"
                inputMode="numeric"
                min={1}
                max={10000}
                value={item.qty}
                onChange={(event) => change(item.key, { qty: event.target.value })}
                error={Boolean(error?.fields[`lines.${index}.qty`])}
              />
              <Input
                label={text.price}
                hideLabel={index > 0}
                required
                inputMode="decimal"
                placeholder="0,000"
                dir="ltr"
                value={item.price}
                onChange={(event) => change(item.key, { price: event.target.value })}
                error={Boolean(error?.fields[`lines.${index}.unitPrice`])}
              />
              <button
                type="button"
                aria-label={text.removeLine}
                disabled={lines.length === 1}
                onClick={() => setLines((current) => current.filter((other) => other.key !== item.key))}
                className={`grid size-11 place-items-center rounded-lg text-muted hover:bg-soft hover:text-margin disabled:invisible md:size-10 ${index === 0 ? 'mt-[1.65rem]' : ''}`}
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
          ))}
        </div>
        <Button variant="ghost" className="mt-2 -ms-2" disabled={lines.length >= 30} onClick={() => setLines((current) => [...current, line()])}>
          <Plus aria-hidden="true" className="size-4" />
          {text.addLine}
        </Button>
      </fieldset>

      <Textarea label={text.notes} optional value={notes} onChange={setNotes} />
      <FormError error={error} />

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule pt-5">
        <p>
          <span className="text-sm text-muted">{text.total} </span>
          <span className="num font-display text-xl font-semibold">{format.money(linesTotal(parsed))}</span>
        </p>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose}>{dict.ui.cancel}</Button>
          <Button type="submit" disabled={busy}>{busy ? dict.ui.saving : dict.ui.save}</Button>
        </div>
      </div>
    </form>
  )
}
