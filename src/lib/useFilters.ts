import { useSearchParams } from 'react-router-dom'

/** Filters live in the address bar: they survive a reload, the back button and a shared link. */
export function useFilters() {
  const [params, setParams] = useSearchParams()
  const set = (key: string, value: string) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(key, value)
        else next.delete(key)
        if (key !== 'page') next.delete('page')
        return next
      },
      { replace: key !== 'page' },
    )
  return { query: params.toString(), get: (key: string) => params.get(key) ?? '', set, clear: () => setParams({}, { replace: true }) }
}
