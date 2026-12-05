import { useRef, useState } from 'react'
import { apiFetch } from '../auth/session.ts'
import { useHrData } from '../hr-workspace/useHrData'
import { formatCalendarDate } from '../layout/formatCalendarDate'

export type TaskAssignee = { employeeId: string; displayName: string }
type Candidates = { weekStart: string; items: TaskAssignee[]; hasMore: boolean }

export function TaskAssignmentForm({ path, title, assignee, revision, onClose, onRefresh }: {
  path: string; title: string; assignee: TaskAssignee | null; revision: number; onClose: () => void;
  onRefresh: (notice?: string) => Promise<void>;
}) {
  const [selected, setSelected] = useState(assignee?.employeeId ?? '')
  const [offset, setOffset] = useState(0)
  const { state, retry } = useHrData<Candidates>(`${path}/assignment-candidates?limit=20&offset=${offset}`)
  const pending = useRef(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save(employeeId: string | null) {
    if (pending.current || (employeeId !== null && state.status !== 'ready')) return
    pending.current = true
    setSaving(true)
    setError('')
    try {
      const response = await apiFetch(`${path}/assignment`, { method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assigneeEmployeeId: employeeId, expectedRevision: revision,
          ...(employeeId !== null && state.status === 'ready' ? { eligibilityWeekStart: state.data.weekStart } : {}) }) })
      if (response.ok) {
        await onRefresh(employeeId ? 'Đã lưu người phụ trách.' : 'Đã bỏ phân công.')
        onClose()
      } else if (response.status === 409 || response.status === 503 || response.status === 404) {
        const details = await response.json().catch(() => null)
        setError(details?.message ?? 'Công việc đã thay đổi. Hãy kiểm tra lại trước khi lưu.')
        await onRefresh()
        retry()
      } else {
        setError('Không lưu được người phụ trách.')
      }
    } catch {
      setError('Chưa xác nhận được phân công. Dữ liệu sẽ được tải lại.')
      await onRefresh()
      retry()
    } finally {
      pending.current = false
      setSaving(false)
    }
  }

  const candidates = state.status === 'ready' ? state.data.items : []
  return <form className="task-inline-create task-assignment-form" aria-label={`Phân công ${title}`}
    onSubmit={event => { event.preventDefault(); if (selected) void save(selected) }}>
    <h3>Phân công · {title}</h3>
    {state.status === 'loading' && <p role="status">Đang tải ứng viên…</p>}
    {state.status === 'error' && <p role="alert">Không tải được ứng viên. <button type="button" className="button button--secondary button--sm" onClick={retry}>Thử lại</button></p>}
    {state.status === 'ready' && <>
      <p className="muted">Tuần bắt đầu {formatCalendarDate(state.data.weekStart)}</p>
      {!candidates.length && <p className="empty-copy">Chưa có nhân sự đủ điều kiện.</p>}
      {!!candidates.length && <label className="task-form-field">Người phụ trách
        <select value={candidates.some(candidate => candidate.employeeId === selected) ? selected : ''}
          onChange={event => setSelected(event.target.value)} disabled={saving}>
          <option value="">Chọn nhân sự</option>
          {candidates.map(candidate => <option key={candidate.employeeId} value={candidate.employeeId}>{candidate.displayName}</option>)}
        </select>
      </label>}
      {(offset > 0 || state.data.hasMore) && <div className="action-group">
        <button type="button" className="button button--quiet button--sm" onClick={() => setOffset(offset - 20)} disabled={saving || offset === 0}>Trước</button>
        <button type="button" className="button button--quiet button--sm" onClick={() => setOffset(offset + 20)} disabled={saving || !state.data.hasMore}>Sau</button>
      </div>}
    </>}
    <div className="action-group">
      <button type="submit" className="button button--primary button--sm" disabled={saving || !candidates.some(candidate => candidate.employeeId === selected)}>{saving ? 'Đang lưu…' : 'Lưu phân công'}</button>
      {assignee && <button type="button" className="button button--secondary button--sm" disabled={saving} onClick={() => void save(null)}>Bỏ phân công</button>}
      <button type="button" className="button button--quiet button--sm" disabled={saving} onClick={onClose}>Đóng</button>
    </div>
    {error && <p role="alert" className="field-error">{error}</p>}
  </form>
}
