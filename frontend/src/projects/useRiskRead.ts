import { useEffect, useState } from 'react'
import { apiFetch } from '../auth/session.ts'

type Result = { status: 'ready'; body: unknown } | { status: 'error' | 'unavailable' }

export function useRiskRead(path: string | null, revision = 0) {
  const [response, setResponse] = useState<{ path: string; revision: number; result: Result } | null>(null)
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    const finish = (result: Result) => {
      if (!controller.signal.aborted) setResponse({ path, revision, result })
    }
    void (async () => {
      try {
        const response = await apiFetch(path, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]) })
        if (response.status === 404) return finish({ status: 'unavailable' })
        if (!response.ok) return finish({ status: 'error' })
        finish({ status: 'ready', body: await response.json() })
      } catch { finish({ status: 'error' }) }
    })()
    return () => controller.abort()
  }, [path, revision])
  const result = response?.path === path ? response.result : null
  return { result, loading: !!path && (response?.path !== path || response.revision !== revision) }
}
