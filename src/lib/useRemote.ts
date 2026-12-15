import { useCallback, useEffect, useState } from 'react'
import { api, toApiError, type ApiError } from './api'

type State<T> = { path: string; data: T | null; error: ApiError | null }

/**
 * Loads `path` and reloads when it changes. The previous data stays visible
 * (with `loading` true) while new filters load, so tables never flash empty.
 */
export function useRemote<T>(path: string) {
  const [state, setState] = useState<State<T>>({ path: '', data: null, error: null })
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    let alive = true
    api<T>(path).then(
      (data) => alive && setState({ path, data, error: null }),
      (error: unknown) => alive && setState({ path, data: null, error: toApiError(error) }),
    )
    return () => {
      alive = false
    }
  }, [path, nonce])

  const reload = useCallback(() => setNonce((value) => value + 1), [])
  const setData = useCallback((data: T) => setState((current) => ({ ...current, data, error: null })), [])

  return { data: state.data, error: state.error, loading: state.path !== path, reload, setData }
}
