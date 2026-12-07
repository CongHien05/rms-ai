import { useEffect, useRef, useState } from 'react'
import {
  Avatar,
  Badge,
  Button,
  Drawer,
  Field,
  Input,
  Modal,
  Select,
} from '../components/ui'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { displayExactHours, exactHoursInput } from '../layout/exactHours'
import { parseAvailabilityInput } from './availability-input'
import { HrReadStatus } from './HrReadStatus'
import { useHrData } from './useHrData'
import { useHrMutation } from './useHrMutation'
import './hr-maintenance.css'

function SaveFeedback({
  error,
  reload,
}: {
  error: { message: string; reload: boolean } | null
  reload: () => void
}) {
  return (
    error && (
      <div className="ui-alert ui-alert--error" role="alert">
        <span>{error.message}</span>
        {error.reload && (
          <Button variant="secondary" size="sm" onClick={reload}>
            Tải lại để đối chiếu
          </Button>
        )}
      </div>
    )
  )
}

export function CreateResourceForm({
  resource,
  onSaved,
  reload,
}: {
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
    <>
      <Button
        variant="primary"
        iconLeft="plus"
        onClick={() => {
          clearError()
          setOpen(true)
        }}
      >
        {title}
      </Button>

      <Modal
        open={open}
        title={title}
        onClose={() => {
          if (!pending) {
            setOpen(false)
            clearError()
          }
        }}
        footer={
          <>
            <Button variant="secondary" disabled={pending} onClick={() => setOpen(false)}>
              Đóng
            </Button>
            <Button
              variant="primary"
              type="submit"
              form={`create-resource-${resource}`}
              disabled={!name.trim() || error?.reload}
              loading={pending}
            >
              {pending ? 'Đang lưu…' : title}
            </Button>
          </>
        }
      >
        <form
          id={`create-resource-${resource}`}
          className="hr-form-modal"
          aria-label={title}
          onSubmit={event => {
            event.preventDefault()
            if (!name.trim()) return
            void submit(
              employee ? '/api/employees' : '/api/skills',
              'POST',
              employee ? { displayName: name.trim() } : { name: name.trim() },
              () => {
                setName('')
                setOpen(false)
                onSaved()
              },
            )
          }}
        >
          <Field
            label={employee ? 'Tên hiển thị nhân sự' : 'Tên kỹ năng'}
            htmlFor={`create-${resource}-name`}
          >
            <Input
              id={`create-${resource}-name`}
              required
              autoFocus
              placeholder={employee ? 'Ví dụ: Trần Văn An' : 'Ví dụ: Kubernetes'}
              value={name}
              onChange={event => setName(event.target.value)}
              disabled={pending}
            />
          </Field>
          <SaveFeedback
            error={error}
            reload={() => {
              clearError()
              reload()
            }}
          />
        </form>
      </Modal>
    </>
  )
}

function AssignSkillForm({
  employeeId,
  assignedSkillIds,
  onSaved,
  reload,
}: {
  employeeId: string
  assignedSkillIds: string[]
  onSaved: () => void
  reload: () => void
}) {
  const { state, retry } = useHrData<{ id: string; name: string }[]>('/api/skills')
  const [skillId, setSkillId] = useState('')
  const { submit, pending, error } = useHrMutation()

  const availableSkills =
    state.status === 'ready'
      ? state.data.filter(skill => !assignedSkillIds.includes(skill.id))
      : []

  return (
    <form
      className="hr-drawer-section"
      aria-label="Gắn kỹ năng"
      onSubmit={event => {
        event.preventDefault()
        if (skillId) {
          void submit(`/api/employees/${employeeId}/skills`, 'POST', { skillId }, () => {
            setSkillId('')
            onSaved()
          })
        }
      }}
    >
      <h3>Gắn kỹ năng mới</h3>
      {state.status === 'loading' && <HrReadStatus status="loading" message="Đang tải kỹ năng…" />}
      {state.status === 'error' && (
        <HrReadStatus status="error" message="Không tải được danh mục kỹ năng." retry={retry} />
      )}
      {state.status === 'ready' && state.data.length === 0 && (
        <p className="muted">Hãy thêm kỹ năng vào danh mục trước.</p>
      )}
      {state.status === 'ready' && state.data.length > 0 && availableSkills.length === 0 && (
        <p className="muted">Nhân sự này đã được gắn đầy đủ các kỹ năng hiện có trong hệ thống.</p>
      )}
      {state.status === 'ready' && availableSkills.length > 0 && (
        <div className="hr-skill-assign-row">
          <Field label="Chọn kỹ năng" htmlFor={`assign-skill-${employeeId}`}>
            <Select
              id={`assign-skill-${employeeId}`}
              value={skillId}
              required
              disabled={pending}
              onChange={event => setSkillId(event.target.value)}
            >
              <option value="">Chọn kỹ năng…</option>
              {availableSkills.map(skill => (
                <option key={skill.id} value={skill.id}>
                  {skill.name}
                </option>
              ))}
            </Select>
          </Field>
          <div>
            <Button
              variant="secondary"
              type="submit"
              disabled={!skillId || error?.reload}
              loading={pending}
            >
              {pending ? 'Đang lưu…' : 'Gắn kỹ năng'}
            </Button>
          </div>
        </div>
      )}
      <SaveFeedback error={error} reload={reload} />
    </form>
  )
}

export function EmployeeMaintenance({
  employeeId,
  name,
  skills,
  weekStart,
  planningWeeks,
  declared,
  allocated,
  revision,
  editable,
  onSelectWeek,
  onSaving,
  onUpdated,
  onClose,
  reload,
}: {
  employeeId: string
  name: string
  skills: { id: string; name: string }[]
  weekStart: string
  planningWeeks?: string[]
  declared: string | null
  allocated: string
  revision: number | null | undefined
  editable: boolean
  onSelectWeek?: (week: string) => void
  onSaving: () => void
  onUpdated: (message: string) => void
  onClose: () => void
  reload: () => void
}) {
  const [hours, setHours] = useState(declared === null ? '' : exactHoursInput(declared))
  const heading = useRef<HTMLDivElement>(null)
  const { submit, pending, error, clearError } = useHrMutation()
  const exact = parseAvailabilityInput(hours)
  const validRevision =
    revision === null ||
    (typeof revision === 'number' && Number.isSafeInteger(revision) && revision >= 1 && revision <= 4_294_967_295)
  const canEdit = editable && validRevision && (revision === null) === (declared === null)

  useEffect(() => {
    heading.current?.focus()
  }, [])

  return (
    <Drawer
      open
      title={name}
      subtitle={`Quản lý kỹ năng & quỹ giờ tuần ${formatCalendarDate(weekStart)}`}
      onClose={onClose}
    >
      <div ref={heading} tabIndex={-1} className="hr-drawer-section">
        <div className="action-group" style={{ justifyContent: 'space-between' }}>
          <div className="action-group">
            <Avatar name={name} size="lg" />
            <div>
              <strong>{name}</strong>
              <p className="muted">Kỹ năng hiện có ({skills.length})</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Đóng quản lý nhân sự
          </Button>
        </div>

        <div className="hr-skill-pills">
          {skills.length === 0 ? (
            <span className="muted">Chưa gắn kỹ năng nào.</span>
          ) : (
            skills.map(skill => (
              <Badge key={skill.id} tone="primary">
                {skill.name}
              </Badge>
            ))
          )}
        </div>
      </div>

      <AssignSkillForm
        employeeId={employeeId}
        assignedSkillIds={skills.map(s => s.id)}
        onSaved={() => onUpdated('Đã gắn kỹ năng.')}
        reload={reload}
      />

      <form
        className="hr-drawer-section"
        aria-label="Cập nhật quỹ giờ"
        onSubmit={event => {
          event.preventDefault()
          if (!canEdit || exact === undefined) return
          onSaving()
          void submit(
            `/api/employees/${employeeId}/availability`,
            'PATCH',
            {
              weekStart,
              declaredHoursExact: exact,
              expectedDeclaredHoursExact: declared,
              expectedRevision: revision,
            },
            () => onUpdated('Đã cập nhật quỹ giờ.'),
          )
        }}
      >
        <h3>Cập nhật quỹ giờ</h3>

        {planningWeeks && planningWeeks.length > 0 && onSelectWeek && (
          <div className="week-selector-chips" role="group" aria-label="Chọn tuần cập nhật">
            {planningWeeks.map((w, idx) => (
              <Button
                key={w}
                variant={w === weekStart ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => onSelectWeek(w)}
              >
                {idx === 0 ? 'W0' : `W+${idx}`} ({formatCalendarDate(w)})
              </Button>
            ))}
          </div>
        )}

        <dl className="risk-meta-grid">
          <div className="risk-meta-item">
            <dt>Tuần áp dụng</dt>
            <dd>{formatCalendarDate(weekStart)}</dd>
          </div>
          <div className="risk-meta-item">
            <dt>Đã phân bổ</dt>
            <dd className="tabular-nums">{displayExactHours(allocated)} giờ</dd>
          </div>
          <div className="risk-meta-item">
            <dt>Khai báo đã lưu</dt>
            <dd className="tabular-nums">
              {declared === null ? 'Chưa khai báo' : `${displayExactHours(declared)} giờ`}
            </dd>
          </div>
          <div className="risk-meta-item">
            <dt>Revision</dt>
            <dd className="tabular-nums">{revision ?? 'Mới'}</dd>
          </div>
        </dl>

        <Field
          label="Giờ khai báo"
          htmlFor={`hr-hours-${employeeId}`}
          hint={
            canEdit
              ? 'Từ 0 đến 168 giờ, tối đa hai chữ số thập phân.'
              : 'Chỉ đọc cho đến khi xác nhận được phiên bản của tuần được chọn.'
          }
          error={
            hours.trim() && exact === undefined
              ? 'Số giờ nằm ngoài định dạng hoặc giới hạn cho phép.'
              : undefined
          }
        >
          <Input
            id={`hr-hours-${employeeId}`}
            inputMode="decimal"
            required
            placeholder="Ví dụ: 24"
            value={hours}
            disabled={pending || !canEdit}
            onChange={event => setHours(event.target.value)}
          />
        </Field>

        <div className="action-group">
          <Button
            variant="primary"
            type="submit"
            disabled={!canEdit || exact === undefined || error?.reload}
            loading={pending}
          >
            {pending ? 'Đang lưu…' : 'Lưu quỹ giờ'}
          </Button>
        </div>

        <SaveFeedback
          error={error}
          reload={() => {
            reload()
            clearError()
          }}
        />
      </form>
    </Drawer>
  )
}
