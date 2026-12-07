import { HrReadStatus } from '../hr-workspace/HrReadStatus'
import { useEffect, useState } from 'react'
import { apiFetch } from '../auth/session'
import {
  Avatar,
  Badge,
  Button,
  Card,
  DataTable,
  DatePicker,
  EmptyState,
  Icon,
  ProgressBar,
  SearchInput,
  Select,
  StatusBadge,
  useToast,
} from '../components/ui'
import { useHrData } from '../hr-workspace/useHrData'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { PageHeading } from '../layout/PageHeading'
import { Pagination } from '../layout/Pagination'
import { usePagination } from '../layout/usePagination'
import { displayExactHours } from '../layout/exactHours'
import { matchesVietnameseText } from '../layout/matchesVietnameseText'
import { CreateResourceForm, EmployeeMaintenance } from '../hr-workspace/HrMaintenanceForms'
import { isWeekStart } from '../dev-workspace/dev-allocations'
import { ResourcePlanningSummary } from './ResourcePlanningSummary'
import { decodeResourcePlanningSummary } from './resource-planning-summary'
import './employees.css'

type EmployeeRow = {
  id: string
  displayName: string
  skills: { id: string; name: string }[]
  availability: { weekStart: string; hours: number } | null
  revision?: number | null
  capacity: {
    declaredHoursExact: string | null
    allocatedHoursExact: string
    remainingHoursExact: string | null
    status: 'MISSING' | 'AVAILABLE' | 'EXHAUSTED' | 'OVER_ALLOCATED'
  }
}

type EmployeeDirectory = {
  weekStart: string
  weekEnd: string
  currentWeekStart?: string
  lastEditableWeekStart?: string
  editable?: boolean
  employees: EmployeeRow[]
}

const hoursFormat = new Intl.NumberFormat('vi-VN', { maximumSignificantDigits: 15 })

function WeekDate({ value }: { value: string }) {
  return <time dateTime={value}>{formatCalendarDate(value)}</time>
}

function capacityMeta(capacity: EmployeeRow['capacity']) {
  if (capacity.status === 'MISSING') return { label: 'Chưa khai báo', tone: 'warning' as const }
  if (capacity.status === 'OVER_ALLOCATED') return { label: 'Vượt quỹ giờ', tone: 'danger' as const }
  if (capacity.status === 'EXHAUSTED') {
    if (capacity.declaredHoursExact === '0') {
      return { label: 'Khai báo 0 giờ', tone: 'neutral' as const }
    }
    return { label: 'Hết giờ', tone: 'neutral' as const }
  }
  return { label: 'Còn nguồn lực', tone: 'success' as const }
}

export function EmployeesView() {
  const toast = useToast()
  const [week, setWeek] = useState('')
  const [draftWeek, setDraftWeek] = useState('')
  const [viewMode, setViewMode] = useState<'week' | 'matrix'>('week')
  const [statusFilter, setStatusFilter] = useState<'ALL' | EmployeeRow['capacity']['status']>('ALL')
  const [skillFilter, setSkillFilter] = useState('ALL')
  const [sortBy, setSortBy] = useState<'name-asc' | 'remaining-desc' | 'remaining-asc' | 'skills-desc'>('name-asc')
  const { state, retry } = useHrData<EmployeeDirectory>(
    '/api/employees/availability' + (week ? '?weekStart=' + week : ''),
  )
  const summary = useHrData('/api/employees/availability/summary', decodeResourcePlanningSummary)
  const skillsCatalog = useHrData<{ id: string; name: string }[]>('/api/skills')
  const directory = state.status === 'ready' ? state.data : null
  const [query, setQuery] = useState('')
  const [editor, setEditor] = useState<{ employee: EmployeeRow; week: string } | null>(null)
  const [matrixData, setMatrixData] = useState<Record<string, EmployeeDirectory> | null>(null)
  const [matrixLoading, setMatrixLoading] = useState(false)

  const legacy =
    !!directory &&
    (!isWeekStart(directory.currentWeekStart) ||
      !isWeekStart(directory.lastEditableWeekStart) ||
      typeof directory.editable !== 'boolean')
  const invalidWeek = draftWeek !== '' && !isWeekStart(draftWeek)
  const planningWeeksKey =
    summary.state.status === 'ready' ? summary.state.data.weeks.map(w => w.weekStart).join(',') : ''
  const planningWeeks = planningWeeksKey ? planningWeeksKey.split(',') : []

  useEffect(() => {
    if (viewMode !== 'matrix' || legacy || !planningWeeksKey) return
    const weeksList = planningWeeksKey.split(',')
    if (weeksList.length !== 4) return
    const controller = new AbortController()
    Promise.all(
      weeksList.map(async w => {
        const res = await apiFetch(`/api/employees/availability?weekStart=${w}`, {
          signal: controller.signal,
        })
        if (!res.ok) throw new Error('matrix')
        return [w, (await res.json()) as EmployeeDirectory] as const
      }),
    )
      .then(entries => {
        if (!controller.signal.aborted) {
          setMatrixData(Object.fromEntries(entries))
          setMatrixLoading(false)
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setMatrixData(null)
          setMatrixLoading(false)
        }
      })
    return () => controller.abort()
  }, [viewMode, legacy, planningWeeksKey, state.status])

  function refresh() {
    if (!week && editor) {
      setWeek(editor.week)
      setDraftWeek(editor.week)
    }
    retry()
    summary.retry()
  }

  function saved(message: string) {
    toast.push(message, 'success')
    refresh()
  }

  function selectWeek(selected: string) {
    if (selected === week) retry()
    setWeek(selected)
    setDraftWeek(selected)
    setEditor(null)
    setPage(1)
  }

  function filterBySummaryStatus(targetWeek: string, status: EmployeeRow['capacity']['status']) {
    const currentActiveWeek = week || (summary.state.status === 'ready' ? summary.state.data.currentWeekStart : '')
    const isSameSelection = currentActiveWeek === targetWeek && statusFilter === status
    if (targetWeek === week) retry()
    setWeek(targetWeek)
    setDraftWeek(targetWeek)
    setEditor(null)
    setStatusFilter(isSameSelection ? 'ALL' : status)
    setViewMode('week')
    setPage(1)
  }

  const matches = (
    directory?.employees
      .filter(emp =>
        [emp.displayName, ...emp.skills.map(skill => skill.name)].some(value =>
          matchesVietnameseText(value, query),
        ),
      )
      .filter(emp => (statusFilter === 'ALL' ? true : emp.capacity?.status === statusFilter))
      .filter(emp =>
        skillFilter === 'ALL' ? true : emp.skills.some(skill => skill.id === skillFilter),
      ) ?? []
  ).slice().sort((a, b) => {
    if (sortBy === 'remaining-desc') {
      const remA = a.capacity?.remainingHoursExact !== null ? Number(a.capacity.remainingHoursExact) : -1
      const remB = b.capacity?.remainingHoursExact !== null ? Number(b.capacity.remainingHoursExact) : -1
      return remB - remA
    }
    if (sortBy === 'remaining-asc') {
      const remA = a.capacity?.remainingHoursExact !== null ? Number(a.capacity.remainingHoursExact) : 9999
      const remB = b.capacity?.remainingHoursExact !== null ? Number(b.capacity.remainingHoursExact) : 9999
      return remA - remB
    }
    if (sortBy === 'skills-desc') return b.skills.length - a.skills.length
    return a.displayName.localeCompare(b.displayName, 'vi')
  })

  const { items, page, pageCount, setPage } = usePagination(matches, 10)

  const editorWeekDirectory =
    editor && matrixData?.[editor.week]?.weekStart === editor.week
      ? matrixData[editor.week]
      : directory
  const activeEditorEmployee =
    editor && editorWeekDirectory?.employees.find(row => row.id === editor.employee.id)

  return (
    <section aria-labelledby="employees-view-title" className="hr-overview-stack">
      <PageHeading
        id="employees-view-title"
        title="Nhân sự & Kế hoạch nguồn lực"
        description="Quản lý danh sách nhân sự, gắn kỹ năng và hoạch định quỹ giờ trên 4 tuần kế hoạch."
        actions={
          <div className="action-group">
            <Button variant="secondary" iconLeft="reload" onClick={refresh}>
              Tải lại
            </Button>
            <CreateResourceForm
              resource="employee"
              reload={refresh}
              onSaved={() => saved('Đã thêm nhân sự mới.')}
            />
          </div>
        }
      />

      <ResourcePlanningSummary
        summary={summary}
        selected={week}
        onSelect={selectWeek}
        onFilterStatus={filterBySummaryStatus}
        legacy={legacy}
      />

      {legacy && (
        <div className="ui-alert ui-alert--info" role="status">
          <span>Có thể xem dữ liệu tuần hiện tại. Chức năng chỉnh sửa quỹ giờ theo tuần cần backend 012.</span>
        </div>
      )}

      {editor && (
        <EmployeeMaintenance
          key={editor.employee.id + ':' + editor.week}
          employeeId={editor.employee.id}
          name={editor.employee.displayName}
          skills={(activeEditorEmployee ?? editor.employee).skills}
          weekStart={editor.week}
          planningWeeks={planningWeeks}
          declared={(activeEditorEmployee ?? editor.employee).capacity?.declaredHoursExact ?? null}
          allocated={(activeEditorEmployee ?? editor.employee).capacity?.allocatedHoursExact ?? '0'}
          revision={(activeEditorEmployee ?? editor.employee)?.revision}
          editable={
            !legacy &&
            (editorWeekDirectory?.editable === true && editorWeekDirectory.weekStart === editor.week)
          }
          onSelectWeek={nextWeek => {
            setWeek(nextWeek)
            setDraftWeek(nextWeek)
            setEditor({ employee: activeEditorEmployee ?? editor.employee, week: nextWeek })
          }}
          onSaving={() => undefined}
          onUpdated={saved}
          reload={refresh}
          onClose={() => setEditor(null)}
        />
      )}

      {state.status === 'loading' && <HrReadStatus status="loading" message="Đang tải nhân sự…" />}
      {state.status === 'error' && (
        <HrReadStatus status="error" message="Không tải được dữ liệu nhân sự." retry={retry} />
      )}

      {directory && (
        <>
          {directory.employees.length === 0 ? (
            <EmptyState
              icon="users"
              title="Chưa có nhân sự nào"
              description="Thêm nhân sự mới để bắt đầu khai báo kỹ năng và quỹ giờ theo tuần."
            />
          ) : (
            <Card className="employee-directory">
              <div className="employee-toolbar">
                <div className="employee-toolbar__filters">
                  <SearchInput
                    value={query}
                    onChangeValue={val => {
                      setQuery(val)
                      setPage(1)
                    }}
                    placeholder="Tìm tên nhân sự hoặc kỹ năng…"
                    ariaLabel="Tìm nhân sự theo tên hoặc kỹ năng"
                    className="hr-search-input"
                  />

                  <Select
                    aria-label="Lọc theo trạng thái quỹ giờ"
                    value={statusFilter}
                    onChange={event => {
                      setStatusFilter(event.target.value as 'ALL' | EmployeeRow['capacity']['status'])
                      setPage(1)
                    }}
                    style={{ width: 'auto', minWidth: 150 }}
                  >
                    <option value="ALL">Mọi trạng thái</option>
                    <option value="AVAILABLE">Còn nguồn lực</option>
                    <option value="MISSING">Chưa khai báo</option>
                    <option value="EXHAUSTED">Hết giờ / 0 giờ</option>
                    <option value="OVER_ALLOCATED">Vượt quỹ giờ</option>
                  </Select>

                  {skillsCatalog.state.status === 'ready' && skillsCatalog.state.data.length > 0 && (
                    <Select
                      aria-label="Lọc theo kỹ năng"
                      value={skillFilter}
                      onChange={event => {
                        setSkillFilter(event.target.value)
                        setPage(1)
                      }}
                      style={{ width: 165 }}
                    >
                      <option value="ALL">Mọi kỹ năng</option>
                      {skillsCatalog.state.data.map(sk => (
                        <option key={sk.id} value={sk.id}>
                          {sk.name}
                        </option>
                      ))}
                    </Select>
                  )}

                  <Select
                    aria-label="Sắp xếp nhân sự"
                    value={sortBy}
                    onChange={event => {
                      setSortBy(event.target.value as typeof sortBy)
                      setPage(1)
                    }}
                    style={{ width: 175 }}
                  >
                    <option value="name-asc">Tên A → Z</option>
                    <option value="remaining-desc">Giờ còn lại ↓</option>
                    <option value="remaining-asc">Giờ còn lại ↑</option>
                    <option value="skills-desc">Nhiều kỹ năng ↓</option>
                  </Select>
                </div>

                <div className="employee-toolbar__right">
                  {!legacy && planningWeeks.length === 4 && (
                    <div className="ui-segmented" role="group" aria-label="Chế độ xem nhân sự">
                      <button
                        type="button"
                        className="ui-segmented__item"
                        aria-pressed={viewMode === 'week'}
                        onClick={() => setViewMode('week')}
                      >
                        <Icon name="table" size={14} /> Tuần đang chọn
                      </button>
                      <button
                        type="button"
                        className="ui-segmented__item"
                        aria-pressed={viewMode === 'matrix'}
                        onClick={() => {
                          setMatrixLoading(true)
                          setViewMode('matrix')
                        }}
                      >
                        <Icon name="allocations" size={14} /> Ma trận 4 tuần
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="employee-week-banner" id="hr-availability-week">
                <div className="action-group">
                  <Icon name="calendar" size={15} />
                  <span>
                    {directory.weekStart === directory.currentWeekStart || legacy
                      ? 'Tuần hiện tại'
                      : 'Tuần đang xem'}{' '}
                    <strong>
                      <WeekDate value={directory.weekStart} /> – <WeekDate value={directory.weekEnd} />
                    </strong>{' '}
                    · Giờ Việt Nam
                  </span>
                  {!legacy && directory.editable === false && <Badge tone="neutral">Chỉ đọc</Badge>}
                  <Badge tone="neutral">{matches.length} / {directory.employees.length} nhân sự</Badge>
                </div>
                {!legacy && (
                  <form
                    className="dev-week-form-inline"
                    onSubmit={event => {
                      event.preventDefault()
                      if (!invalidWeek) selectWeek(draftWeek)
                    }}
                  >
                    <label htmlFor="hr-week-jump" className="hr-week-jump-label">
                      Thứ Hai của tuần
                    </label>
                    <DatePicker
                      id="hr-week-jump"
                      min="1000-01-01"
                      max="9999-12-31"
                      value={draftWeek}
                      onChange={event => setDraftWeek(event.target.value)}
                      style={{ width: 148, minHeight: 32 }}
                    />
                    <Button variant="secondary" size="sm" type="submit" disabled={invalidWeek}>
                      Xem tuần
                    </Button>
                  </form>
                )}
              </div>

              {invalidWeek && (
                <div style={{ padding: '0 18px 12px' }}>
                  <p className="field-error" role="status">
                    Vui lòng chọn một ngày thứ Hai hợp lệ.
                  </p>
                </div>
              )}

              {items.length === 0 ? (
                <div style={{ padding: 20 }}>
                  <EmptyState
                    icon="search"
                    title="Không tìm thấy nhân sự phù hợp"
                    action={
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setQuery('')
                          setStatusFilter('ALL')
                          setSkillFilter('ALL')
                          setSortBy('name-asc')
                          setPage(1)
                        }}
                      >
                        Xóa bộ lọc
                      </Button>
                    }
                  />
                </div>
              ) : viewMode === 'matrix' && planningWeeks.length === 4 ? (
                matrixLoading && !matrixData ? (
                  <div style={{ padding: 20 }}>
                    <p className="muted" role="status">Đang tải ma trận 4 tuần…</p>
                  </div>
                ) : (
                  <>
                    <DataTable ariaLabel="Ma trận nguồn lực 4 tuần" className="hr-matrix-table" stickyHeader>
                      <thead>
                        <tr>
                          <th scope="col">Nhân sự</th>
                          {planningWeeks.map((w, idx) => (
                            <th scope="col" key={w}>
                              {idx === 0 ? 'W0' : `W+${idx}`} · {formatCalendarDate(w)}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {items.map(emp => (
                          <tr key={emp.id}>
                            <th scope="row">
                              <div className="action-group">
                                <Avatar name={emp.displayName} size="sm" />
                                <div>
                                  <div>{emp.displayName}</div>
                                  <div className="muted" style={{ fontSize: 11, fontWeight: 400 }}>
                                    {emp.skills.length} kỹ năng
                                  </div>
                                </div>
                              </div>
                            </th>
                            {planningWeeks.map(w => {
                              const weekRow = matrixData?.[w]?.employees.find(r => r.id === emp.id)
                              const cap = weekRow?.capacity
                              const meta = cap ? capacityMeta(cap) : { label: '—', tone: 'neutral' as const }
                              const declaredNum = cap?.declaredHoursExact ? Number(cap.declaredHoursExact) : 0
                              const allocatedNum = cap ? Number(cap.allocatedHoursExact) : 0
                              return (
                                <td key={w} data-label={formatCalendarDate(w)}>
                                  {cap ? (
                                    <button
                                      type="button"
                                      className={`matrix-cell matrix-cell--${meta.tone}`}
                                      onClick={() => {
                                        if (weekRow) setEditor({ employee: weekRow, week: w })
                                      }}
                                    >
                                      <div className="matrix-cell__top tabular-nums">
                                        <strong>
                                          {cap.remainingHoursExact === null
                                            ? '—'
                                            : `${displayExactHours(cap.remainingHoursExact)}g còn`}
                                        </strong>
                                        <span>
                                          {cap.declaredHoursExact === null
                                            ? 'Chưa khai báo'
                                            : `/ ${displayExactHours(cap.declaredHoursExact)}g`}
                                        </span>
                                      </div>
                                      {cap.declaredHoursExact !== null && (
                                        <ProgressBar
                                          value={allocatedNum}
                                          max={Math.max(1, declaredNum)}
                                          label={`Sử dụng ${emp.displayName} tuần ${formatCalendarDate(w)}`}
                                          tone={meta.tone === 'danger' ? 'danger' : meta.tone === 'warning' ? 'warning' : 'primary'}
                                        />
                                      )}
                                      <span className="matrix-cell__status">{meta.label}</span>
                                    </button>
                                  ) : (
                                    <span className="muted">—</span>
                                  )}
                                </td>
                              )
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </DataTable>
                    <Pagination label="Phân trang nhân sự" page={page} pageCount={pageCount} setPage={setPage} />
                  </>
                )
              ) : (
                <>
                  <DataTable ariaDescribedBy="hr-availability-week" className="hr-employee-table" stickyHeader>
                    <thead>
                      <tr>
                        <th scope="col">Tên nhân sự</th>
                        <th scope="col">Kỹ năng</th>
                        <th scope="col">Quỹ giờ tuần</th>
                        <th scope="col">Trạng thái</th>
                        <th scope="col" className="text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map(row => {
                        const { id, displayName, skills, availability, capacity } = row
                        const meta = capacity
                          ? capacityMeta(capacity)
                          : availability === null
                            ? { label: 'Chưa khai báo', tone: 'warning' as const }
                            : availability.weekStart !== directory.weekStart
                              ? { label: 'Dữ liệu khác tuần', tone: 'warning' as const }
                              : { label: 'Còn nguồn lực', tone: 'success' as const }
                        return (
                          <tr key={id}>
                            <th scope="row">
                              <div className="action-group">
                                <Avatar name={displayName} size="sm" />
                                <span>{displayName}</span>
                              </div>
                            </th>
                            <td data-label="Kỹ năng">
                              {skills.length ? (
                                <div className="hr-skill-pills">
                                  {skills.slice(0, 4).map(skill => (
                                    <Badge key={skill.id} tone="neutral">
                                      {skill.name}
                                    </Badge>
                                  ))}
                                  {skills.length > 4 && (
                                    <Badge tone="info">
                                      <span title={skills.slice(4).map(s => s.name).join(', ')}>
                                        +{skills.length - 4}
                                      </span>
                                    </Badge>
                                  )}
                                </div>
                              ) : (
                                <span className="muted">Chưa có kỹ năng</span>
                              )}
                            </td>
                            <td data-label="Quỹ giờ tuần">
                              {capacity ? (
                                <div className="employee-capacity">
                                  <div className="employee-capacity__nums tabular-nums">
                                    <span>
                                      Khai báo:{' '}
                                      <strong>
                                        {capacity.declaredHoursExact === null
                                          ? '—'
                                          : `${displayExactHours(capacity.declaredHoursExact)}g`}
                                      </strong>
                                    </span>
                                    <span>
                                      Đã phân bổ:{' '}
                                      <strong>{displayExactHours(capacity.allocatedHoursExact)}g</strong>
                                    </span>
                                    <span>
                                      Còn lại:{' '}
                                      <strong>
                                        {capacity.remainingHoursExact === null
                                          ? '—'
                                          : `${displayExactHours(capacity.remainingHoursExact)}g`}
                                      </strong>
                                    </span>
                                  </div>
                                  {capacity.declaredHoursExact !== null && (
                                    <ProgressBar
                                      value={Number(capacity.allocatedHoursExact)}
                                      max={Math.max(1, Number(capacity.declaredHoursExact))}
                                      label="Giờ đã phân bổ trên số giờ khai báo"
                                      tone={
                                        capacity.status === 'OVER_ALLOCATED'
                                          ? 'danger'
                                          : capacity.status === 'EXHAUSTED'
                                            ? 'warning'
                                            : 'primary'
                                      }
                                    />
                                  )}
                                </div>
                              ) : availability && availability.weekStart === directory.weekStart ? (
                                <strong className="tabular-nums">{hoursFormat.format(availability.hours)} giờ</strong>
                              ) : (
                                <span className="muted">—</span>
                              )}
                            </td>
                            <td data-label="Trạng thái" className="nowrap">
                              <StatusBadge tone={meta.tone} label={meta.label} />
                            </td>
                            <td className="text-right nowrap">
                              <Button
                                variant="secondary"
                                size="sm"
                                iconLeft="edit"
                                aria-label={`Cập nhật nguồn lực ${displayName}`}
                                onClick={() => {
                                  setEditor({ employee: row, week: directory.weekStart })
                                }}
                              >
                                {directory.editable ? 'Cập nhật' : 'Quản lý'}
                              </Button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </DataTable>
                  <Pagination label="Phân trang nhân sự" page={page} pageCount={pageCount} setPage={setPage} />
                </>
              )}
            </Card>
          )}
        </>
      )}
    </section>
  )
}
