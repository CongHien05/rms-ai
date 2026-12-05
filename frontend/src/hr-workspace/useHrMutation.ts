import { useEffect, useRef, useState } from 'react'
import { apiFetch } from '../auth/session'
import { displayExactHours } from '../layout/exactHours'

type Feedback = { message: string; reload: boolean }

function describeError(status: number, value: unknown): Feedback {
  const body = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  if (body.code === 'AVAILABILITY_BELOW_ALLOCATED' && typeof body.allocatedHoursExact === 'string') {
    return { message: `Giờ khai báo phải ít nhất bằng ${displayExactHours(body.allocatedHoursExact)} giờ đã phân bổ.`, reload: false }
  }
  const reload = status >= 500 || status === 404 || status === 428 ||
    body.code === 'AVAILABILITY_WEEK_MISMATCH' || body.code === 'AVAILABILITY_STALE'
  const message = Array.isArray(body.message) ? body.message.filter(item => typeof item === 'string').join(' ')
    : typeof body.message === 'string' ? body.message : ''
  return { message: message || 'Không lưu được dữ liệu. Hãy thử lại.', reload }
}

export function useHrMutation() {
  const active = useRef<AbortController | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<Feedback | null>(null)
  useEffect(() => () => active.current?.abort(), [])

  async function submit(path: string, method: 'POST' | 'PATCH', body: object, onSaved: () => void) {
    if (active.current || error?.reload) return
    const request = new AbortController()
    active.current = request
    setPending(true)
    setError(null)
    try {
      const response = await apiFetch(path, {
        method, body: JSON.stringify(body), signal: request.signal, headers: { 'Content-Type': 'application/json' },
      })
      if (request.signal.aborted) return
      if (!response.ok) {
        const value: unknown = await response.json().catch(() => null)
        if (!request.signal.aborted) setError(describeError(response.status, value))
        return
      }
      onSaved()
    } catch {
      if (!request.signal.aborted) {
        setError({ message: 'Chưa xác nhận được kết quả. Hãy tải lại để đối chiếu trước khi gửi lại.', reload: true })
      }
    } finally {
      if (active.current === request) active.current = null
      if (!request.signal.aborted) setPending(false)
    }
  }

  return { submit, pending, error, clearError: () => setError(null) }
}
