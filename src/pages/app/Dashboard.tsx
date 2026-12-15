import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ORDER_STATUSES, type Stats } from '@shared/types'
import { PageHeader } from '@/components/app/Filters'
import { OrderTable } from '@/components/app/OrderTable'
import { ErrorPanel, SkeletonRows } from '@/components/ui/States'
import { fill, useLang } from '@/lib/i18n'
import { useRemote } from '@/lib/useRemote'
import { cn } from '@/lib/utils'

export default function Dashboard() {
  const { dict, format } = useLang()
  const text = dict.home
  const remote = useRemote<Stats>('/api/stats')

  if (remote.error) return <ErrorPanel error={remote.error} onRetry={remote.reload} />
  if (!remote.data) return <SkeletonRows rows={10} />
  const stats = remote.data
  const count = (status: (typeof ORDER_STATUSES)[number]) => stats.statuses.find((row) => row.status === status)?.count ?? 0

  return (
    <>
      <PageHeader title={text.title} note={text.period} />

      <div className="card mb-5 grid grid-cols-2 divide-line max-lg:gap-y-px lg:grid-cols-4 lg:divide-x">
        <Figure label={text.revenue} value={format.dinars(stats.revenue.value)} trend={stats.revenue} />
        <Figure label={text.orders} value={format.number(stats.orders.value)} trend={stats.orders} />
        <Figure label={text.clients} value={format.number(stats.clients.value)} trend={stats.clients} />
        <Figure
          label={text.outstanding}
          value={format.dinars(stats.outstanding.value)}
          tone="text-margin"
          note={
            <Link to="/app/commandes?payment=due&sort=oldest" className="text-brand underline-offset-4 hover:underline">
              {fill(text.outstandingNote, { n: stats.outstanding.orders })}
            </Link>
          }
        />
      </div>

      <div className="mb-5 grid gap-5 lg:grid-cols-[1.9fr_1fr]">
        <Panel title={text.months} note={text.monthsNote}>
          <MonthsChart months={stats.months} />
        </Panel>
        <Panel title={text.debtors}>
          {stats.debtors.length === 0 ? (
            <p className="text-sm text-muted">{text.noDebtors}</p>
          ) : (
            <ol className="-mt-1">
              {stats.debtors.map((client) => (
                <li key={client.id} className="border-b border-rule last:border-0">
                  <Link to={`/app/clients/${client.id}`} className="-mx-2 flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-sm hover:bg-soft">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{client.name}</span>
                      <span className="text-xs text-muted">{dict.city[client.city]}</span>
                    </span>
                    <span className="num shrink-0 font-medium">{format.money(client.balance)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </Panel>
      </div>

      <div className="mb-8 grid gap-5 md:grid-cols-2">
        <Panel title={text.statuses}>
          <Bars rows={ORDER_STATUSES.map((status) => ({ key: status, label: dict.status[status], value: count(status), text: format.number(count(status)), to: `/app/commandes?status=${status}` }))} />
        </Panel>
        <Panel title={text.cities} note={text.citiesNote}>
          <Bars rows={stats.cities.map(({ city, total }) => ({ key: city, label: dict.city[city], value: total, text: format.number(total / 1000), to: `/app/commandes?city=${city}` }))} />
        </Panel>
      </div>

      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="text-xl">{text.recent}</h2>
        <Link to="/app/commandes" className="text-sm font-medium text-brand underline-offset-4 hover:underline">{text.seeAll}</Link>
      </div>
      <OrderTable items={stats.recent} />
    </>
  )
}

function Panel({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="card min-w-0 p-5">
      <h2 className="text-lg">{title}</h2>
      {note ? <p className="mt-1 text-xs text-muted">{note}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  )
}

function Figure({ label, value, trend, note, tone }: { label: string; value: string; trend?: { value: number; previous: number }; note?: ReactNode; tone?: string }) {
  const { dict } = useLang()
  const change = trend && trend.previous > 0 ? Math.round(((trend.value - trend.previous) / trend.previous) * 100) : null
  return (
    <div className="p-4 sm:p-5">
      <p className="text-sm text-muted">{label}</p>
      <p className={cn('num mt-1 font-display text-[1.45rem] font-semibold tracking-tight sm:text-[1.75rem]', tone)}>{value}</p>
      <p className="mt-1.5 text-xs leading-snug text-muted">
        {note ??
          (change === null ? null : fill(dict.home.versus, { delta: `⁦${change > 0 ? '+' : change < 0 ? '−' : ''}${Math.abs(change)} %⁩` }))}
      </p>
    </div>
  )
}

/** Horizontal bars in one colour, each with its figure and a link to the matching orders. */
function Bars({ rows }: { rows: { key: string; label: string; value: number; text: string; to: string }[] }) {
  const max = Math.max(1, ...rows.map((row) => row.value))
  return (
    <ul className="-my-1">
      {rows.map((row) => (
        <li key={row.key}>
          <Link to={row.to} className="-mx-2 grid grid-cols-[7rem_1fr_4rem] items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-soft">
            <span className="truncate">{row.label}</span>
            <span className="h-3">
              <span className="block h-full min-w-0.5 rounded-e-[4px] bg-(--series-1)" style={{ width: `${(row.value / max) * 100}%` }} />
            </span>
            <span className="num text-end text-muted">{row.text}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

const SERIES = [
  ['billed', 'var(--series-1)'],
  ['collected', 'var(--series-2)'],
] as const

function MonthsChart({ months }: { months: Stats['months'] }) {
  const { dict, format } = useLang()
  const text = dict.home
  const compact = (value: number) => (value === 0 ? '0' : `${format.number(value / 1_000_000)} k`)

  return (
    <>
      <ul className="mb-4 flex gap-5 text-sm">
        {SERIES.map(([key, color]) => (
          <li key={key} className="flex items-center gap-2">
            <span aria-hidden="true" className="size-2.5 rounded-sm" style={{ background: color }} />
            {text[key]}
          </li>
        ))}
      </ul>
      <div dir="ltr" aria-hidden="true" className="grow-bars h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={months} barGap={2} barCategoryGap="24%" margin={{ top: 4, right: 0, bottom: 0, left: 0 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis dataKey="month" tickFormatter={format.month} tickLine={false} axisLine={{ stroke: 'var(--rule)' }} tick={{ fill: 'var(--muted)', fontSize: 12 }} minTickGap={4} />
            <YAxis width={44} tickFormatter={compact} tickLine={false} axisLine={false} tick={{ fill: 'var(--muted)', fontSize: 12 }} />
            <Tooltip
              cursor={{ fill: 'var(--soft)' }}
              isAnimationActive={false}
              content={({ active, payload }) => {
                const row = payload?.[0]?.payload as Stats['months'][number] | undefined
                return active && row ? (
                  <div className="card px-3 py-2 text-xs shadow-lg">
                    <p className="mb-1 font-medium">{format.month(row.month)} {row.month.slice(0, 4)}</p>
                    {SERIES.map(([key, color]) => (
                      <p key={key} className="num flex items-center gap-2">
                        <span className="size-2 rounded-sm" style={{ background: color }} />
                        {text[key]} <b className="ms-auto ps-3 font-semibold">{format.dinars(row[key])}</b>
                      </p>
                    ))}
                  </div>
                ) : null
              }}
            />
            {SERIES.map(([key, color]) => (
              <Bar key={key} dataKey={key} fill={color} maxBarSize={20} radius={[4, 4, 0, 0]} isAnimationActive={false} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-3 text-sm">
        <summary className="inline-block py-1 text-muted underline-offset-4 hover:underline">{text.table}</summary>
        <div className="mt-2 max-h-64 overflow-auto">
          <table className="num w-full">
            <thead>
              <tr className="border-b border-rule text-xs text-muted">
                <th scope="col" className="py-2 text-start font-medium">{text.month}</th>
                <th scope="col" className="py-2 text-end font-medium">{text.billed}</th>
                <th scope="col" className="py-2 text-end font-medium">{text.collected}</th>
              </tr>
            </thead>
            <tbody>
              {months.map((row) => (
                <tr key={row.month} className="border-b border-line">
                  <th scope="row" className="py-2 text-start font-normal">{format.month(row.month)} {row.month.slice(0, 4)}</th>
                  <td className="py-2 text-end">{format.dinars(row.billed)}</td>
                  <td className="py-2 text-end">{format.dinars(row.collected)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  )
}
