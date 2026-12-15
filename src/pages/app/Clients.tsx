import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { CITIES, CLIENT_TYPES, type ClientRow, type Paged } from '@shared/types'
import { ClientForm } from '@/components/app/ClientForm'
import { FilterSelect, PageHeader, SearchBox } from '@/components/app/Filters'
import { Button } from '@/components/ui/Button'
import { Pagination } from '@/components/ui/Pagination'
import { Empty, ErrorPanel, SkeletonRows } from '@/components/ui/States'
import { fill, useLang } from '@/lib/i18n'
import { useFilters } from '@/lib/useFilters'
import { useRemote } from '@/lib/useRemote'
import { cn } from '@/lib/utils'

export default function Clients() {
  const { dict, format } = useLang()
  const text = dict.clients
  const navigate = useNavigate()
  const filters = useFilters()
  const clients = useRemote<Paged<ClientRow>>(`/api/clients?${filters.query}`)
  const [creating, setCreating] = useState(false)

  return (
    <>
      <PageHeader title={text.title} note={clients.data ? fill(text.count, { n: format.number(clients.data.total) }) : undefined}>
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden="true" className="size-4" />
          {text.add}
        </Button>
      </PageHeader>

      <div className="mb-5 grid grid-cols-2 gap-2 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="max-md:col-span-2">
          <SearchBox label={text.search} value={filters.get('q')} onChange={(value) => filters.set('q', value)} />
        </div>
        <FilterSelect label={text.type} all={`${text.type} : ${dict.ui.all}`} value={filters.get('type')} onChange={(value) => filters.set('type', value)} options={CLIENT_TYPES.map((key) => [key, dict.type[key]])} />
        <FilterSelect label={dict.ui.city} all={`${dict.ui.city} : ${dict.ui.all}`} value={filters.get('city')} onChange={(value) => filters.set('city', value)} options={CITIES.map((key) => [key, dict.city[key]])} />
        <FilterSelect label={dict.ui.sort} value={filters.get('sort') || 'name'} onChange={(value) => filters.set('sort', value)} options={Object.entries(text.sorts)} />
      </div>

      {clients.error ? (
        <ErrorPanel error={clients.error} onRetry={clients.reload} />
      ) : !clients.data ? (
        <SkeletonRows rows={10} />
      ) : clients.data.items.length === 0 ? (
        <Empty title={text.empty} body={text.emptyBody}>
          <Button variant="line" onClick={filters.clear}>{dict.ui.clear}</Button>
        </Empty>
      ) : (
        <>
          <div className={cn('card overflow-hidden transition-opacity', clients.loading && 'opacity-60')} aria-busy={clients.loading}>
            <table className="w-full table-fixed text-sm">
              <thead>
                <tr className="border-b border-rule text-xs text-muted">
                  <th scope="col" className="px-4 py-3 text-start font-medium">{text.name}</th>
                  <th scope="col" className="px-4 py-3 text-start font-medium max-md:hidden">{text.contact}</th>
                  <th scope="col" className="px-4 py-3 text-start font-medium max-lg:hidden">{text.phone}</th>
                  <th scope="col" className="w-28 px-4 py-3 text-end font-medium max-md:hidden">{text.orders}</th>
                  <th scope="col" className="w-36 px-4 py-3 text-end font-medium sm:w-40">{text.balance}</th>
                </tr>
              </thead>
              <tbody>
                {clients.data.items.map((client) => (
                  <tr key={client.id} className="relative border-b border-line last:border-0 hover:bg-soft/60">
                    <td className="truncate px-4 py-3">
                      <Link to={`/app/clients/${client.id}`} className="font-medium text-brand after:absolute after:inset-0">{client.name}</Link>
                      <span className="block truncate text-xs text-muted">{dict.type[client.type]}, {dict.city[client.city]}</span>
                    </td>
                    <td className="truncate px-4 py-3 max-md:hidden">{client.contact}</td>
                    <td className="num px-4 py-3 text-muted max-lg:hidden"><bdi dir="ltr">{client.phone}</bdi></td>
                    <td className="num px-4 py-3 text-end max-md:hidden">{client.orders}</td>
                    <td className={cn('num whitespace-nowrap px-4 py-3 text-end', client.balance > 0 ? 'font-medium' : 'text-muted')}>
                      {client.balance > 0 ? format.money(client.balance) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={clients.data.page} pages={clients.data.pages} onChange={(page) => filters.set('page', page > 1 ? String(page) : '')} />
        </>
      )}

      {creating ? <ClientForm onClose={() => setCreating(false)} onSaved={(client) => navigate(`/app/clients/${client.id}`)} /> : null}
    </>
  )
}
