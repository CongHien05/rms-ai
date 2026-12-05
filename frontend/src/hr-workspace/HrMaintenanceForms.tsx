import { useEffect, useRef, useState } from 'react'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { displayExactHours, exactHoursInput } from '../layout/exactHours'
import { parseAvailabilityInput } from './availability-input'
import { HrReadStatus } from './HrReadStatus'
import { useHrData } from './useHrData'
import { useHrMutation } from './useHrMutation'
import './hr-maintenance.css'

function SaveFeedback({ error, reload }: {
  error: { message: string; reload: boolean } | null
  reload: () => void
}) {
  return error && (
    <div className="feedback-panel feedback-panel--error" role="alert">
      <p>{error.message}</p>
      {error.reload && <button type="button" className="button button--secondary button--sm" onClick={reload}>Tải lại để đối chiếu</button>}
    </div>
  )
}

export function CreateResourceForm({ resource, onSaved, reload }: {
  resource: 'employee' | 'skill'
  onSaved: () => void
  reload: () => void
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const { submit, pending, error, clearError } = useHrMutation()
  const employee = resource === 'employee'
  const title = employee ? 'Thêm nhân sự' : 'Thêm kỹ năng'
  return (
    <div className="hr-maintenance">
      {!open ? <button type="button" className="button button--primary" onClick={() => setOpen(true)}>{title}</button> : (
        <form className="panel hr-form" aria-label={title} onSubmit={event => {
          event.preventDefault()
          if (!name.trim()) return
          void submit(employee ? '/api/employees' : '/api/skills', 'POST', employee ? { displayName: name.trim() } : { name: name.trim() }, () => {
            setName('')
            setOpen(false)
            onSaved()
          })
        }}>
          <label>{employee ? 'Tên hiển thị' : 'Tên kỹ năng'}<input required value={name} onChange={event => setName(event.target.value)} disabled={pending} /></label>
          <div className="action-group">
            <button type="submit" disabled={!name.trim() || pending || error?.reload} className="button button--primary">{pending ? 'Đang lưu…' : title}</button>
            <button type="button" disabled={pending} className="button button--secondary" onClick={() => setOpen(false)}>Đóng</button>
          </div>
          <SaveFeedback error={error} reload={() => { clearError(); reload() }} />
        </form>
      )}
    </div>
  )
}

function AssignSkillForm({ employeeId, onSaved, reload }: { employeeId: string; onSaved: () => void; reload: () => void }) {
  const { state, retry } = useHrData<{ id: string; name: string }[]>('/api/skills')
  const [skillId, setSkillId] = useState('')
  const { submit, pending, error } = useHrMutation()
  return (
    <form className="panel hr-form" aria-label="Gắn kỹ năng" onSubmit={event => {
      event.preventDefault()
      if (skillId) void submit(`/api/employees/${employeeId}/skills`, 'POST', { skillId }, onSaved)
    }}>
      <h3>Gắn kỹ năng</h3>
      {state.status === 'loading' && <HrReadStatus status="loading" message="Đang tải kỹ năng…" />}
      {state.status === 'error' && <HrReadStatus status="error" message="Không tải được danh mục kỹ năng." retry={retry} />}
      {state.status === 'ready' && state.data.length === 0 && <p className="muted">Hãy thêm kỹ năng vào danh mục trước.</p>}
      {state.status === 'ready' && state.data.length > 0 && (
        <>
          <label>Kỹ năng<select value={skillId} required disabled={pending} onChange={event => setSkillId(event.target.value)}>
            <option value="">Chọn kỹ năng</option>
            {state.data.map(skill => <option key={skill.id} value={skill.id}>{skill.name}</option>)}
          </select></label>
          <button className="button button--primary" type="submit" disabled={!skillId || pending || error?.reload}>{pending ? 'Đang lưu…' : 'Gắn kỹ năng'}</button>
        </>
      )}
      <SaveFeedback error={error} reload={reload} />
    </form>
  )
}

export function EmployeeMaintenance({ employeeId, name, weekStart, declared, allocated, revision, editable, onSaving, onUpdated, onClose, reload }: {
  employeeId: string
  name: string
  weekStart: string
  declared: string | null
  allocated: string
  revision: number | null | undefined
  editable: boolean
  onSaving: () => void
  onUpdated: (message: string) => void
  onClose: () => void
  reload: () => void
}) {
  const [hours, setHours] = useState(declared === null ? '' : exactHoursInput(declared))
  const heading = useRef<HTMLHeadingElement>(null)
  const { submit, pending, error, clearError } = useHrMutation()
  const exact = parseAvailabilityInput(hours)
  const validRevision = revision === null || (typeof revision === 'number' && Number.isSafeInteger(revision) && revision >= 1 && revision <= 4_294_967_295)
  const canEdit = editable && validRevision && (revision === null) === (declared === null)
  useEffect(() => { heading.current?.focus() }, [])
  return (
    <section className="hr-maintenance" aria-labelledby="employee-maintenance-title">
      <div className="action-group">
        <h2 id="employee-maintenance-title" tabIndex={-1} ref={heading}>{name}</h2>
        <button type="button" className="button button--secondary button--sm" onClick={onClose}>Đóng quản lý nhân sự</button>
      </div>
      <div className="workspace-grid">
        <AssignSkillForm employeeId={employeeId} onSaved={() => onUpdated('Đã gắn kỹ năng.')} reload={reload} />
        <form className="panel hr-form" aria-label="Cập nhật quỹ giờ" onSubmit={event => {
          event.preventDefault()
          if (!canEdit || exact === undefined) return
          onSaving()
          void submit(`/api/employees/${employeeId}/availability`, 'PATCH', {
            weekStart, declaredHoursExact: exact, expectedDeclaredHoursExact: declared, expectedRevision: revision,
          }, () => onUpdated('Đã cập nhật quỹ giờ.'))
        }}>
          <h3>Cập nhật quỹ giờ</h3>
          <p className="muted">Tuần từ {formatCalendarDate(weekStart)} · Đã phân bổ {displayExactHours(allocated)} giờ</p>
          <p className="muted">Khai báo đã lưu {declared === null ? '· Chưa có' : `· ${displayExactHours(declared)} giờ`}</p>
          <label>Giờ khai báo<input inputMode="decimal" required value={hours} disabled={pending || !canEdit} onChange={event => setHours(event.target.value)} /></label>
          {canEdit ? <p className="muted">Từ 0 đến 168 giờ, tối đa hai chữ số thập phân.</p>
            : <p className="muted">Chỉ đọc cho đến khi có thể xác nhận phiên bản của tuần được chọn.</p>}
          {hours.trim() && exact === undefined && <p className="muted" role="status">Số giờ nằm ngoài định dạng hoặc giới hạn cho phép.</p>}
          <button className="button button--primary" type="submit" disabled={!canEdit || pending || exact === undefined || error?.reload}>{pending ? 'Đang lưu…' : 'Lưu quỹ giờ'}</button>
          <SaveFeedback error={error} reload={() => { reload(); clearError() }} />
        </form>
      </div>
    </section>
  )
}
