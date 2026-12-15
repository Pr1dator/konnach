import { useState } from 'react'
import { Download, Plus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { CITIES, ORDER_STATUSES, PAYMENT_FILTERS, type OrderRow, type Paged } from '@shared/types'
import { FilterSelect, PageHeader, SearchBox } from '@/components/app/Filters'
import { OrderForm } from '@/components/app/OrderForm'
import { OrderTable } from '@/components/app/OrderTable'
import { Button } from '@/components/ui/Button'
import { Pagination } from '@/components/ui/Pagination'
import { Empty, ErrorPanel, FormError, SkeletonRows } from '@/components/ui/States'
import { download, toApiError, type ApiError } from '@/lib/api'
import { fill, useLang } from '@/lib/i18n'
import { useFilters } from '@/lib/useFilters'
import { useRemote } from '@/lib/useRemote'

export default function Orders() {
  const { dict, format } = useLang()
  const text = dict.orders
  const navigate = useNavigate()
  const filters = useFilters()
  const orders = useRemote<Paged<OrderRow>>(`/api/orders?${filters.query}`)
  const [creating, setCreating] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState<ApiError | null>(null)

  async function exportCsv() {
    setExporting(true)
    setExportError(null)
    try {
      await download(`/api/orders/export.csv?${filters.query}`)
    } catch (reason) {
      setExportError(toApiError(reason))
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <PageHeader title={text.title} note={orders.data ? fill(text.count, { n: format.number(orders.data.total) }) : undefined}>
        <Button variant="line" onClick={exportCsv} disabled={exporting || orders.data?.total === 0}>
          <Download aria-hidden="true" className="size-4" />
          {exporting ? text.exporting : text.export}
        </Button>
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden="true" className="size-4" />
          {text.add}
        </Button>
      </PageHeader>
      <FormError error={exportError} className="mb-4" />

      <div className="mb-5 grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-[1.6fr_repeat(4,1fr)]">
        <div className="col-span-2 md:col-span-4 xl:col-span-1">
          <SearchBox label={text.search} value={filters.get('q')} onChange={(value) => filters.set('q', value)} />
        </div>
        <FilterSelect label={text.status} all={`${text.status} : ${dict.ui.all}`} value={filters.get('status')} onChange={(value) => filters.set('status', value)} options={ORDER_STATUSES.map((key) => [key, dict.status[key]])} />
        <FilterSelect label={text.payment} all={`${text.payment} : ${dict.ui.all}`} value={filters.get('payment')} onChange={(value) => filters.set('payment', value)} options={PAYMENT_FILTERS.map((key) => [key, dict.payment[key]])} />
        <FilterSelect label={dict.ui.city} all={`${dict.ui.city} : ${dict.ui.all}`} value={filters.get('city')} onChange={(value) => filters.set('city', value)} options={CITIES.map((key) => [key, dict.city[key]])} />
        <FilterSelect label={dict.ui.sort} value={filters.get('sort') || 'recent'} onChange={(value) => filters.set('sort', value)} options={Object.entries(text.sorts)} />
        <div className="col-span-2 grid grid-cols-2 items-end gap-2 text-sm text-muted md:col-span-4 md:flex md:items-center md:gap-4 xl:col-span-5">
          {(['from', 'to'] as const).map((key) => (
            <label key={key} className="grid min-w-0 gap-1 md:flex md:items-center md:gap-2">
              {dict.ui[key]}
              <input type="date" value={filters.get(key)} onChange={(event) => filters.set(key, event.target.value)} className="control min-w-0 md:w-auto" />
            </label>
          ))}
          {filters.query ? (
            <button type="button" onClick={filters.clear} className="h-10 font-medium text-brand underline-offset-4 hover:underline">
              {dict.ui.clear}
            </button>
          ) : null}
        </div>
      </div>

      {orders.error ? (
        <ErrorPanel error={orders.error} onRetry={orders.reload} />
      ) : !orders.data ? (
        <SkeletonRows rows={10} />
      ) : orders.data.items.length === 0 ? (
        <Empty title={text.empty} body={text.emptyBody} />
      ) : (
        <>
          <OrderTable items={orders.data.items} busy={orders.loading} />
          <Pagination page={orders.data.page} pages={orders.data.pages} onChange={(page) => filters.set('page', page > 1 ? String(page) : '')} />
        </>
      )}

      {creating ? <OrderForm onClose={() => setCreating(false)} onSaved={(order) => navigate(`/app/commandes/${order.id}`)} /> : null}
    </>
  )
}
