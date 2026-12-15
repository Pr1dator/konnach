import { useState } from 'react'
import { ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { ClientRow, OrderRow } from '@shared/types'
import { ClientForm } from '@/components/app/ClientForm'
import { PageHeader } from '@/components/app/Filters'
import { OrderForm } from '@/components/app/OrderForm'
import { OrderTable } from '@/components/app/OrderTable'
import { Button } from '@/components/ui/Button'
import { Confirm } from '@/components/ui/Dialog'
import { Empty, ErrorPanel, SkeletonRows } from '@/components/ui/States'
import { api } from '@/lib/api'
import { fill, useLang } from '@/lib/i18n'
import { useSession } from '@/lib/session'
import { useRemote } from '@/lib/useRemote'
import { cn } from '@/lib/utils'

export default function ClientDetail() {
  const { id = '' } = useParams()
  const { dict, format } = useLang()
  const text = dict.clients
  const { user } = useSession()
  const navigate = useNavigate()
  const remote = useRemote<{ client: ClientRow; orders: OrderRow[] }>(`/api/clients/${id}`)
  const [open, setOpen] = useState<'edit' | 'order' | 'delete' | null>(null)
  const close = () => setOpen(null)

  if (remote.error) return <ErrorPanel error={remote.error} onRetry={remote.reload} />
  if (!remote.data || remote.loading) return <SkeletonRows />
  const { client, orders } = remote.data

  return (
    <>
      <Link to="/app/clients" className="mb-4 inline-flex h-8 items-center gap-2 text-sm text-muted hover:text-ink">
        <ArrowLeft aria-hidden="true" className="size-4 rtl:-scale-x-100" />
        {text.title}
      </Link>
      <PageHeader title={client.name} note={fill(text.since, { date: format.day(client.createdAt) })}>
        {user?.role === 'admin' && orders.length === 0 ? (
          <Button variant="danger" onClick={() => setOpen('delete')}>
            <Trash2 aria-hidden="true" className="size-4" />
            {dict.ui.remove}
          </Button>
        ) : null}
        <Button variant="line" onClick={() => setOpen('edit')}>
          <Pencil aria-hidden="true" className="size-4" />
          {dict.ui.edit}
        </Button>
        <Button onClick={() => setOpen('order')}>
          <Plus aria-hidden="true" className="size-4" />
          {text.newOrder}
        </Button>
      </PageHeader>

      <dl className="card mb-6 grid grid-cols-2 gap-x-4 gap-y-5 p-5 text-sm md:grid-cols-5">
        {[
          [text.balance, <span key="balance" className={cn('num text-base font-semibold', client.balance > 0 ? 'text-margin' : 'text-ok')}>{format.money(client.balance)}</span>],
          [text.contact, client.contact],
          [text.phone, <a key="phone" href={`tel:${client.phone.replace(/\s/g, '')}`} dir="ltr" className="num hover:underline">{client.phone}</a>],
          [text.type, dict.type[client.type]],
          [dict.ui.city, dict.city[client.city]],
        ].map(([label, value]) => (
          <div key={String(label)}>
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="mt-1">{value}</dd>
          </div>
        ))}
        {client.notes ? <p className="col-span-full whitespace-pre-line border-t border-rule pt-4 text-muted">{client.notes}</p> : null}
      </dl>

      <h2 className="mb-3 text-xl">{text.orders}</h2>
      {orders.length === 0 ? <Empty title={text.noOrders} /> : <OrderTable items={orders} hideClient />}

      {open === 'edit' ? (
        <ClientForm
          client={client}
          onClose={close}
          onSaved={(saved) => {
            remote.setData({ orders, client: { ...client, ...saved } })
            close()
          }}
        />
      ) : null}
      {open === 'order' ? <OrderForm clientId={client.id} onClose={close} onSaved={(order) => navigate(`/app/commandes/${order.id}`)} /> : null}
      <Confirm
        open={open === 'delete'}
        onClose={close}
        title={fill(text.deleteAsk, { name: client.name })}
        body={text.deleteBody}
        action={dict.ui.remove}
        onConfirm={async () => {
          await api(`/api/clients/${client.id}`, 'DELETE')
          navigate('/app/clients', { replace: true })
        }}
      />
    </>
  )
}
