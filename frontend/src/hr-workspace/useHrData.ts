import { apiFetch } from '../auth/session.ts'
import { useEffect, useState } from 'react'

type LoadState<T> =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: T }

export function useHrData<T>(path: string, decode?: (value: unknown) => T) {
  const [loaded, setLoaded] = useState<{ path: string; state: LoadState<T> }>({ path, state: { status: 'loading' } })
  const state: LoadState<T> = loaded.path === path ? loaded.state : { status: 'loading' }
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const request = new AbortController()

    async function load() {
      try {
        const response = await apiFetch(path, { signal: request.signal })
        if (!response.ok) throw new Error('HR data request failed.')
        const body = await response.json()
        const data: T = decode ? decode(body) : body
        if (!request.signal.aborted) setLoaded({ path, state: { status: 'ready', data } })
      } catch {
        if (!request.signal.aborted) setLoaded({ path, state: { status: 'error' } })
      }
    }

    void load()
    return () => request.abort()
  }, [path, attempt, decode])

  function retry() {
    setLoaded({ path, state: { status: 'loading' } })
    setAttempt(current => current + 1)
  }

  return { state, retry }
}
