import { useRef, useState } from 'react'
import { apiFetch } from '../auth/session.ts'
import { HrReadStatus } from '../hr-workspace/HrReadStatus'
import { useHrData } from '../hr-workspace/useHrData'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import type { TaskStatus } from '../projects/taskProgress'
import { devTaskLabels as labels, devTaskTransitions as transitions, readDevTasks, type DevTask } from './dev-tasks'

export function DevTasks() {
  const [offset, setOffset] = useState(0)
  const { state, retry } = useHrData(`/api/auth/me/tasks?limit=20&offset=${offset}`, readDevTasks)
  const [savingId, setSavingId] = useState<string | null>(null)
  const saving = useRef(false)
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null)

  function refresh() {
    if (offset) setOffset(0)
    else retry()
  }

  async function update(task: DevTask, status: TaskStatus) {
    if (saving.current) return
    saving.current = true
    setSavingId(task.id)
    setNotice(null)
    try {
      const response = await apiFetch(`/api/auth/me/tasks/${task.id}/status`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, expectedRevision: task.workflowRevision }),
      })
      if (response.ok) {
        setNotice({ text: 'Đã cập nhật trạng thái công việc.', error: false })
        refresh()
      } else if (response.status === 409 || response.status === 404 || response.status === 503) {
        setNotice({ text: 'Công việc đã thay đổi hoặc cập nhật chưa được xác nhận. Kiểm tra lại danh sách.', error: true })
        refresh()
      } else setNotice({ text: 'Không cập nhật được trạng thái.', error: true })
    } catch {
      setNotice({ text: 'Mất kết nối khi lưu. Hãy kiểm tra trạng thái sau khi tải lại.', error: true })
      refresh()
    } finally {
      saving.current = false
      setSavingId(null)
    }
  }

  return <section className="panel dev-tasks" aria-label="Công việc được giao">
    <div className="overview-heading"><h2>Task được giao</h2>
      <button type="button" className="button button--secondary button--sm" onClick={refresh} disabled={savingId !== null || state.status === 'loading'}>Làm mới</button>
    </div>
    {notice && <p role={notice.error ? 'alert' : 'status'} className={notice.error ? 'field-error' : ''}>{notice.text}</p>}
    {state.status === 'loading' && <HrReadStatus status="loading" message="Đang tải công việc…" />}
    {state.status === 'error' && <HrReadStatus status="error" message="Chưa tải được công việc." retry={retry} />}
    {state.status === 'ready' && <>
      <dl className="sprint-metrics" aria-label="Tổng số Task được giao cho tôi">
        <div><dt>Tổng số</dt><dd>{state.data.counts.total}</dd></div>
        <div><dt>Chưa làm</dt><dd>{state.data.counts.todo}</dd></div>
        <div><dt>Đang làm</dt><dd>{state.data.counts.inProgress}</dd></div>
        <div><dt>Bị chặn</dt><dd>{state.data.counts.blocked}</dd></div>
        <div><dt>Hoàn thành</dt><dd>{state.data.counts.done}</dd></div>
      </dl>
      {!state.data.items.length && <p className="empty-copy">Chưa có công việc được giao.</p>}
      {!!state.data.items.length && <ul className="data-list dev-tasks__list">
        {state.data.items.map(task => <li key={task.id}>
          <div><h3>{task.title}</h3><p className="muted">{task.projectName} · {task.sprintName}</p></div>
          <div><p>{labels[task.status]}</p><p className="muted">Hạn hoàn thành {task.dueDate
            ? <time dateTime={task.dueDate}>{formatCalendarDate(task.dueDate)}</time> : 'chưa đặt'}</p></div>
          <div className="action-group" aria-label={`Cập nhật ${task.title}`}>
            {transitions[task.status].map(status => <button key={status} className="button button--secondary button--sm"
              type="button" disabled={savingId !== null} onClick={() => void update(task, status)}>{labels[status]}</button>)}
            {savingId === task.id && <span role="status">Đang lưu…</span>}
          </div>
        </li>)}
      </ul>}
      {(offset > 0 || state.data.hasMore) && <div className="action-group">
        <button type="button" className="button button--secondary button--sm" onClick={() => setOffset(offset - 20)} disabled={offset === 0 || savingId !== null}>Trang trước</button>
        <button type="button" className="button button--secondary button--sm" onClick={() => setOffset(offset + 20)} disabled={!state.data.hasMore || savingId !== null}>Trang sau</button>
      </div>}
    </>}
  </section>
}
