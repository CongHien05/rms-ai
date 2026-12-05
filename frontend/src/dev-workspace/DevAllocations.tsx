import { useState } from 'react'
import { HrReadStatus } from '../hr-workspace/HrReadStatus'
import { useHrData } from '../hr-workspace/useHrData'
import { displayExactHours } from '../layout/exactHours'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { decodeDevAllocations, isWeekStart } from './dev-allocations'
import './dev-allocations.css'

const pageSize = 20

export function DevAllocations({ overview = false }: { overview?: boolean }) {
  const [week, setWeek] = useState('')
  const [draft, setDraft] = useState('')
  const [offset, setOffset] = useState(0)
  const query = new URLSearchParams({ limit: String(pageSize), offset: String(offset) })
  if (week) query.set('weekStart', week)
  const { state, retry } = useHrData(`/api/auth/me/allocations?${query}`, decodeDevAllocations)
  const invalid = draft !== '' && !isWeekStart(draft)
  return (
    <section className="dev-allocations" aria-label="Quỹ giờ và phân bổ cá nhân">
      {!overview && (
        <form className="panel dev-week-form" onSubmit={event => {
          event.preventDefault()
          if (invalid) return
          if (week === draft && offset === 0) retry()
          setWeek(draft)
          setOffset(0)
        }}>
          <label>Thứ Hai của tuần<input type="date" min="1000-01-01" max="9999-12-31" value={draft}
            onChange={event => setDraft(event.target.value)} /></label>
          <button type="submit" className="button button--secondary" disabled={invalid}>Xem tuần</button>
          {invalid && <span role="status">Chọn một ngày thứ Hai.</span>}
        </form>
      )}
      {state.status === 'loading' && <HrReadStatus status="loading" message="Đang tải quỹ giờ và phân bổ…" />}
      {state.status === 'error' && <HrReadStatus status="error" message="Không tải được quỹ giờ và phân bổ." retry={retry} />}
      {state.status === 'ready' && (
        <>
          <section className="panel dev-capacity">
            <h2>Quỹ giờ cá nhân</h2>
            <p className="muted">Tuần từ {formatCalendarDate(state.data.capacity.weekStart)}</p>
            <dl>
              <div><dt>Khai báo</dt><dd>{hours(state.data.capacity.declaredHoursExact)}</dd></div>
              <div><dt>Đã phân bổ</dt><dd>{hours(state.data.capacity.allocatedHoursExact)}</dd></div>
              <div><dt>Còn lại</dt><dd>{hours(state.data.capacity.remainingHoursExact)}</dd></div>
            </dl>
            {state.data.capacity.status === 'MISSING' && <p className="muted">Không có khai báo cho tuần này.</p>}
            {state.data.capacity.status === 'OVER_ALLOCATED' && <p className="muted">Vượt quỹ giờ khai báo.</p>}
          </section>
          {!overview && state.data.items.length === 0 && <HrReadStatus status="empty"
            message={offset ? 'Trang này không có dữ liệu.' : 'Tuần này chưa có phân bổ đã áp dụng.'} />}
          {!overview && state.data.items.length > 0 && (
            <ul className="data-list panel dev-allocation-list">
              {state.data.items.map(({ projectName, skillName, weekStart, hoursExact }, index) => (
                <li key={offset + index}>
                  <div><strong>{projectName}</strong><span>{skillName}</span></div>
                  <div><time dateTime={weekStart}>{formatCalendarDate(weekStart)}</time><strong>{hours(hoursExact)}</strong></div>
                </li>
              ))}
            </ul>
          )}
          {!overview && (offset > 0 || state.data.hasMore) && (
            <div className="action-group" aria-label="Phân trang phân bổ">
              <button type="button" className="button button--secondary" disabled={offset === 0}
                onClick={() => setOffset(offset - pageSize)}>Trang trước</button>
              <button type="button" className="button button--secondary" disabled={!state.data.hasMore}
                onClick={() => setOffset(offset + pageSize)}>Trang sau</button>
            </div>
          )}
        </>
      )}
    </section>
  )
}

function hours(value: string | null) {
  return value === null ? '—' : `${displayExactHours(value)} giờ`
}
