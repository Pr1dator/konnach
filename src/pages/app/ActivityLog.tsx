import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Activity, OrderStatus, Paged } from '@shared/types'
import { PageHeader } from '@/components/app/Filters'
import { Pagination } from '@/components/ui/Pagination'
import { Empty, ErrorPanel, SkeletonRows } from '@/components/ui/States'
import { useLang } from '@/lib/i18n'
import { useRemote } from '@/lib/useRemote'
import { cn } from '@/lib/utils'

export default function ActivityLog() {
  const { dict } = useLang()
  const text = dict.activity
  const [page, setPage] = useState(1)
  const log = useRemote<Paged<Activity>>(`/api/activity?page=${page}`)

  return (
    <>
      <PageHeader title={text.title} note={text.body} />
      {log.error ? (
        <ErrorPanel error={log.error} onRetry={log.reload} />
      ) : !log.data ? (
        <SkeletonRows rows={12} />
      ) : log.data.items.length === 0 ? (
        <Empty title={text.empty} />
      ) : (
        <>
          <ol className={cn('card divide-y divide-line transition-opacity', log.loading && 'opacity-60')}>
            {log.data.items.map((entry) => (
              <Entry key={entry.id} entry={entry} />
            ))}
          </ol>
          <Pagination page={log.data.page} pages={log.data.pages} onChange={setPage} />
        </>
      )}
    </>
  )
}

function Entry({ entry }: { entry: Activity }) {
  const { dict, format } = useLang()
  const target = <bdi>{entry.target}</bdi>
  const parts: Record<string, React.ReactNode> = {
    target: entry.link ? <Link to={entry.link} className="font-medium text-brand underline-offset-4 hover:underline">{target}</Link> : <b className="font-medium">{target}</b>,
    amount: <span className="num whitespace-nowrap">{format.money(entry.amount ?? 0)}</span>,
    from: dict.status[entry.from as OrderStatus],
    to: dict.status[entry.to as OrderStatus],
  }
  return (
    <li className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-[8.5rem_1fr] sm:gap-4">
      <time dateTime={entry.at} className="num text-muted">{format.moment(entry.at)}</time>
      <p>
        <b className="font-medium">{entry.by}</b>{' '}
        {dict.activity.actions[entry.action].split(/\{(\w+)\}/).map((piece, index) => (
          <span key={index}>{index % 2 ? parts[piece] : piece}</span>
        ))}
      </p>
    </li>
  )
}
