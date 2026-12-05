import { HrReadStatus } from '../hr-workspace/HrReadStatus'
import { useState } from 'react'
import { useHrData } from '../hr-workspace/useHrData'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { PageHeading } from '../layout/PageHeading'
import { Icon } from '../layout/Icon'
import { Pagination } from '../layout/Pagination'
import { usePagination } from '../layout/usePagination'
import { displayExactHours } from '../layout/exactHours'
import { matchesVietnameseText } from '../layout/matchesVietnameseText'
import { CapacityBar } from '../projects/CapacityBar'
import { CreateResourceForm, EmployeeMaintenance } from '../hr-workspace/HrMaintenanceForms'
import { isWeekStart } from '../dev-workspace/dev-allocations'
import { ResourcePlanningSummary } from './ResourcePlanningSummary'
import { decodeResourcePlanningSummary } from './resource-planning-summary'
import './employees.css'

type EmployeeDirectory = {
  weekStart: string
  weekEnd: string
  currentWeekStart?: string
  lastEditableWeekStart?: string
  editable?: boolean
  employees: {
    id: string
    displayName: string
    skills: { id: string; name: string }[]
    availability: { weekStart: string; hours: number } | null
    revision?: number | null
    capacity: {
      declaredHoursExact: string | null; allocatedHoursExact: string; remainingHoursExact: string | null
      status: 'MISSING' | 'AVAILABLE' | 'EXHAUSTED' | 'OVER_ALLOCATED'
    }
  }[]
}

const hoursFormat = new Intl.NumberFormat('vi-VN', { maximumSignificantDigits: 15 })
function WeekDate({ value }: { value: string }) {
  return <time dateTime={value}>{formatCalendarDate(value)}</time>
}

export function EmployeesView() {
  const [week, setWeek] = useState('')
  const [draftWeek, setDraftWeek] = useState('')
  const { state, retry } = useHrData<EmployeeDirectory>('/api/employees/availability' + (week ? '?weekStart=' + week : ''))
  const summary = useHrData('/api/employees/availability/summary', decodeResourcePlanningSummary)
  const directory = state.status === 'ready' ? state.data : null
  const [query, setQuery] = useState('')
  const [editor, setEditor] = useState<{ employee: EmployeeDirectory['employees'][number]; week: string } | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const employee = directory?.employees.find(row => row.id === editor?.employee.id)
  const legacy = !!directory && (!isWeekStart(directory.currentWeekStart) || !isWeekStart(directory.lastEditableWeekStart) || typeof directory.editable !== 'boolean')
  const invalidWeek = draftWeek !== '' && !isWeekStart(draftWeek)
  function refresh() {
    if (!week && editor) {
      setWeek(editor.week)
      setDraftWeek(editor.week)
    }
    retry()
    summary.retry()
  }
  function saved(message: string) {
    setNotice(message)
    refresh()
  }
  const matches = directory?.employees.filter(employee => [employee.displayName, ...employee.skills.map(skill => skill.name)]
    .some(value => matchesVietnameseText(value, query))) ?? []
  const { items, page, pageCount, setPage } = usePagination(matches, 8)
  function selectWeek(selected: string) {
    if (selected === week) retry()
    setWeek(selected)
    setDraftWeek(selected)
    setEditor(null)
    setNotice(null)
    setPage(1)
  }

  return (
    <section aria-labelledby="employees-view-title">
      <PageHeading id="employees-view-title" title="Nhân sự" description="Lập kế hoạch nguồn lực và theo dõi quỹ giờ theo tuần." />
      <CreateResourceForm resource="employee" reload={refresh} onSaved={() => saved('Đã thêm nhân sự.')} />
      <ResourcePlanningSummary summary={summary} selected={week} onSelect={selectWeek} legacy={legacy} />
      {legacy && <p role="status" className="feedback-panel">Có thể xem dữ liệu tuần hiện tại. Chức năng chỉnh sửa quỹ giờ theo tuần cần backend 012.</p>}
      {!legacy && (directory || week) && <form className="panel dev-week-form" onSubmit={event => {
        event.preventDefault()
        if (!invalidWeek) selectWeek(draftWeek)
      }}>
        <label>Thứ Hai của tuần<input type="date" min="1000-01-01" max="9999-12-31" value={draftWeek} onChange={event => setDraftWeek(event.target.value)} /></label>
        <button type="submit" className="button button--secondary" disabled={invalidWeek}>Xem tuần</button>
        {invalidWeek && <span role="status">Chọn một ngày thứ Hai.</span>}
      </form>}
      {notice && <p className="feedback-panel" role="status">{notice}</p>}
      {editor && (
        <EmployeeMaintenance key={editor.employee.id + ':' + editor.week} employeeId={editor.employee.id} name={editor.employee.displayName}
          weekStart={editor.week} declared={(employee ?? editor.employee).capacity?.declaredHoursExact ?? null}
          allocated={(employee ?? editor.employee).capacity?.allocatedHoursExact ?? '0'}
          revision={employee?.revision} editable={directory?.editable === true && directory.weekStart === editor.week && !legacy}
          onSaving={() => setNotice(null)} onUpdated={saved} reload={refresh} onClose={() => setEditor(null)} />
      )}

      {state.status === 'loading' && <HrReadStatus status="loading" message="Đang tải nhân sự…" />}
      {state.status === 'error' && (
        <HrReadStatus status="error" message="Không tải được dữ liệu nhân sự." retry={retry} />
      )}
      {directory && (
        <>
          <p className="employee-week" id="hr-availability-week">
            <Icon name="tasks" size={17} /> {directory.weekStart === directory.currentWeekStart || legacy ? 'Tuần hiện tại' : 'Tuần đang xem'} <strong><WeekDate value={directory.weekStart} /> – <WeekDate value={directory.weekEnd} /></strong>
            <span className="muted"> · Giờ Việt Nam</span>
            {!legacy && directory.editable === false && <span className="muted"> · Chỉ đọc</span>}
          </p>
          {directory.employees.length === 0 ? (
            <HrReadStatus status="empty" message="Chưa có nhân sự để hiển thị." />
          ) : (
            <div className="data-panel employee-directory">
              <div className="employee-toolbar">
                <label className="project-search">
                  <Icon name="search" size={17} /><span className="visually-hidden">Tìm nhân sự theo tên hoặc kỹ năng</span>
                  <input type="search" value={query} placeholder="Tìm theo tên hoặc kỹ năng" onChange={event => {
                    setQuery(event.target.value)
                    setPage(1)
                  }} />
                </label>
                <p className="muted employee-toolbar__legend">Thanh quỹ giờ biểu diễn giờ đã phân bổ / giờ khai báo.</p>
                <p className="muted" role="status">{matches.length} / {directory.employees.length} nhân sự</p>
              </div>
              {items.length === 0 ? <p className="directory-no-results">Không tìm thấy nhân sự phù hợp.</p> : <>
              <table className="table" role="table" aria-describedby="hr-availability-week">
                <thead role="rowgroup">
                  <tr role="row">
                    <th scope="col" role="columnheader">Tên nhân sự</th>
                    <th scope="col" role="columnheader">Kỹ năng</th>
                    <th scope="col" role="columnheader">Tuần khai báo</th>
                    <th scope="col" role="columnheader">Quỹ giờ của tuần</th>
                    <th scope="col" role="columnheader">Thao tác</th>
                  </tr>
                </thead>
                <tbody role="rowgroup">
                  {items.map(({ id, displayName, skills, availability, capacity }) => (
                    <tr key={id} role="row">
                      <th scope="row" role="rowheader"><span className="employee-name"><Icon name="users" size={17} />{displayName}</span></th>
                      <td role="cell">
                        <span className="employee-cell-label" aria-hidden="true">Kỹ năng</span>
                        {skills.length ? skills.map(skill => skill.name).join(', ') : <span className="muted">Chưa có kỹ năng</span>}
                      </td>
                      <td role="cell">
                        <span className="employee-cell-label" aria-hidden="true">Tuần khai báo</span>
                        {(legacy ? availability?.weekStart : capacity?.declaredHoursExact != null ? directory.weekStart : null)
                          ? <WeekDate value={(legacy ? availability?.weekStart : directory.weekStart) ?? directory.weekStart} />
                          : <span className="muted">Chưa khai báo</span>}
                      </td>
                      <td role="cell">
                        <span className="employee-cell-label" aria-hidden="true">Giờ trống</span>
                        {capacity ? <div className="employee-capacity">
                          <dl>
                            <div><dt>Khai báo</dt><dd>{capacity.declaredHoursExact === null ? '—' : `${displayExactHours(capacity.declaredHoursExact)} giờ`}</dd></div>
                            <div><dt>Đã phân bổ</dt><dd>{displayExactHours(capacity.allocatedHoursExact)} giờ</dd></div>
                            <div><dt>Còn lại</dt><dd>{capacity.remainingHoursExact === null ? '—' : `${displayExactHours(capacity.remainingHoursExact)} giờ`}</dd></div>
                          </dl>
                          {capacity.declaredHoursExact !== null && <CapacityBar total={Number(capacity.declaredHoursExact)}
                            value={Number(capacity.allocatedHoursExact)} label="Giờ đã phân bổ trên số giờ khai báo" />}
                          {capacity.status === 'MISSING' && <span className="status-badge">Thiếu khai báo đúng tuần</span>}
                          {capacity.status === 'EXHAUSTED' && <span className="status-badge">Hết giờ</span>}
                          {capacity.status === 'OVER_ALLOCATED' && <span className="status-badge status-badge--warning">Vượt quỹ giờ</span>}
                        </div> : availability === null ? (
                          <span className="status-badge">Chưa khai báo</span>
                        ) : availability.weekStart !== directory.weekStart ? (
                          <span className="status-badge status-badge--warning">Dữ liệu khác tuần</span>
                        ) : (
                          <strong className="employee-hours">{hoursFormat.format(availability.hours)} giờ</strong>
                        )}
                      </td>
                      <td role="cell">
                        <button type="button" className="button button--secondary button--sm"
                          aria-label={`Cập nhật nguồn lực ${displayName}`}
                          onClick={() => {
                            const row = directory.employees.find(item => item.id === id)
                            if (row) setEditor({ employee: row, week: directory.weekStart })
                            setNotice(null)
                          }}>{directory.editable ? 'Cập nhật' : 'Quản lý'}</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination label="Phân trang nhân sự" page={page} pageCount={pageCount} setPage={setPage} />
              </>}
            </div>
          )}
        </>
      )}
    </section>
  )
}
