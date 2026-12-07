import { currentWeekStart, isPlanningWeek } from './projectWeek'
import { apiFetch } from '../auth/session.ts'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DataTable,
  EmptyState,
  ErrorState,
  Field,
  Input,
  ProgressBar,
  Select,
  Skeleton,
} from '../components/ui'
import { useHrData } from '../hr-workspace/useHrData'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { Pagination } from '../layout/Pagination'
import { usePagination } from '../layout/usePagination'
import { ProjectWhatIfSimulation } from './ProjectWhatIfSimulation'
import { recommendationPresentation } from './simulationRun'
import { displayExactHours, displayHoursGap } from '../layout/exactHours'
import type { Allocation } from './allocationRequest'
import { WeekSelectorBar } from './WeekSelectorBar'

type Skill = { id: string; name: string }
type Criteria = { skillId: string; hours: string }
type Candidate = {
  employeeId: string
  displayName: string
  availableHours: number
  supportHours: number
  availableHoursExact?: string
  supportHoursExact?: string
  recommendationContext?: string
}
type Recommendation = {
  skill: Skill
  weekStart: string
  requiredHours: number
  outcome?: 'candidates_available' | 'unavailable' | 'no_suitable_candidate'
  candidates: Candidate[]
}

type Result =
  | { status: 'idle' | 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: Recommendation; observedAllocations: number }

const hoursFormat = new Intl.NumberFormat('vi-VN', { maximumSignificantDigits: 15 })

export function ProjectResourceRecommendations({
  projectId,
  onDecisionSaved,
  onShowHistory,
  initial,
  workflowTarget,
  onOpenWorkflow,
  allocations,
  weekStart,
  onWeekChange,
  weekLocked,
}: {
  projectId: string
  onDecisionSaved: () => void
  onShowHistory: () => void
  initial?: Criteria
  workflowTarget: HTMLElement | null
  onOpenWorkflow: () => void
  allocations: Allocation[]
  weekStart: string
  onWeekChange: (week: string) => void
  weekLocked: boolean
}) {
  const { state: skills, retry: retrySkills } = useHrData<Skill[]>('/api/skills')
  const [criteria, setCriteria] = useState<Criteria>(() => initial ?? { skillId: '', hours: '' })
  const [fieldError, setFieldError] = useState('')
  const [result, setResult] = useState<Result>({ status: 'idle' })
  const [selection, setSelection] = useState<{
    data: Recommendation
    candidate: Candidate
    proof: string
    replaced: boolean
  } | null>(null)
  const active = useRef<AbortController | null>(null)
  const data = result.status === 'ready' ? result.data : null
  const stale =
    result.status === 'ready' &&
    allocations.filter(row => row.weekStart === result.data.weekStart).length >
      result.observedAllocations
  const activeSelection = !stale && selection?.data === data ? selection : null
  const { items, page, pageCount, setPage } = usePagination(data?.candidates ?? [], 8)

  useEffect(() => () => active.current?.abort(), [])

  function updateCriteria(key: keyof Criteria, value: string) {
    active.current?.abort()
    active.current = null
    setCriteria(previous => ({ ...previous, [key]: value }))
    setResult({ status: 'idle' })
    setFieldError('')
  }

  async function search() {
    if (active.current) return
    setResult({ status: 'idle' })
    setFieldError('')
    const { skillId } = criteria
    const requiredHours = Number(criteria.hours)
    if (!skillId) {
      setFieldError('Hãy chọn kỹ năng cần hỗ trợ.')
      return
    }
    if (!isPlanningWeek(weekStart)) {
      setFieldError('Chọn thứ Hai trong tuần hiện tại hoặc ba tuần tiếp theo.')
      return
    }
    if (!Number.isFinite(requiredHours) || requiredHours <= 0) {
      setFieldError('Số giờ cần hỗ trợ phải lớn hơn 0 và hữu hạn.')
      return
    }

    const request = new AbortController()
    active.current = request
    setPage(1)
    setResult({ status: 'loading' })
    try {
      const response = await apiFetch(`/api/projects/${projectId}/resource-recommendations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skillId, weekStart, requiredHours }),
        signal: request.signal,
      })
      if (!response.ok) {
        if (response.status === 404 && !request.signal.aborted) {
          setResult({ status: 'error', message: 'Dự án hoặc kỹ năng đã chọn không còn khả dụng.' })
          return
        }
        throw new Error('Resource recommendation request failed.')
      }
      const recommendation: Recommendation = await response.json()
      if (recommendation.weekStart !== weekStart || recommendation.skill?.id !== skillId) {
        throw new Error('Recommendation scope mismatch.')
      }
      if (!request.signal.aborted) {
        setResult({
          status: 'ready',
          data: recommendation,
          observedAllocations: allocations.filter(row => row.weekStart === recommendation.weekStart)
            .length,
        })
      }
    } catch {
      if (!request.signal.aborted) {
        setResult({ status: 'error', message: 'Không tải được đề xuất nhân sự.' })
      }
    } finally {
      if (active.current === request) active.current = null
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void search()
  }

  return (
    <Card ariaLabelledBy="project-recommendations-title">
      <div id="project-resource-recommendations">
        <CardHeader
          titleId="project-recommendations-title"
          title="Đề xuất nhân sự theo kỹ năng"
          subtitle="Tìm ứng viên có kỹ năng phù hợp và giờ trống trong tuần làm việc đã chọn."
          actions={<Badge tone="neutral">Quy tắc xếp hạng minh họa</Badge>}
        />
        <CardBody>
          <div style={{ display: 'grid', gap: 16 }}>
            {skills.status === 'loading' && (
              <div className="ui-skeleton-grid" role="status">
                <Skeleton height={44} />
              </div>
            )}
            {skills.status === 'error' && (
              <ErrorState message="Không tải được danh mục kỹ năng." onRetry={retrySkills} />
            )}
            {skills.status === 'ready' && skills.data.length === 0 && (
              <EmptyState
                icon="skill"
                title="Chưa có kỹ năng để chọn"
                description="HR cần thêm kỹ năng vào danh mục trước khi đề xuất ứng viên."
              />
            )}
            {skills.status === 'ready' && skills.data.length > 0 && (
              <form className="resource-filter-box" onSubmit={handleSubmit} noValidate>
                <WeekSelectorBar
                  value={weekStart || currentWeekStart()}
                  onChange={onWeekChange}
                  disabled={weekLocked}
                />
                <div className="project-recommendations__form">
                  <Field label="Kỹ năng cần hỗ trợ" htmlFor="rec-skill-select">
                    <Select
                      id="rec-skill-select"
                      required
                      value={criteria.skillId}
                      onChange={event => updateCriteria('skillId', event.target.value)}
                    >
                      <option value="">Chọn kỹ năng…</option>
                      {skills.data.map(skill => (
                        <option key={skill.id} value={skill.id}>
                          {skill.name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Số giờ cần hỗ trợ" htmlFor="rec-hours-input" hint="Đơn vị: giờ">
                    <Input
                      id="rec-hours-input"
                      type="number"
                      required
                      min="0"
                      step="any"
                      placeholder="Ví dụ: 8"
                      value={criteria.hours}
                      onChange={event => updateCriteria('hours', event.target.value)}
                    />
                  </Field>
                  <div style={{ alignSelf: 'end', paddingBottom: 2 }}>
                    <Button
                      type="submit"
                      variant="primary"
                      iconLeft="search"
                      loading={result.status === 'loading'}
                    >
                      Xem đề xuất
                    </Button>
                  </div>
                </div>
                {fieldError && (
                  <p className="field-error" role="alert">
                    {fieldError}
                  </p>
                )}
              </form>
            )}

            {result.status === 'loading' && (
              <div className="ui-skeleton-grid" role="status" aria-label="Đang tìm người hỗ trợ">
                <Skeleton height={44} />
                <Skeleton height={44} />
              </div>
            )}

            {result.status === 'error' && (
              <ErrorState message={result.message} onRetry={() => void search()} />
            )}

            {stale && (
              <div className="ui-alert ui-alert--warning" role="status">
                <span>Quỹ giờ đã thay đổi. Tải lại đề xuất để chọn ứng viên từ dữ liệu hiện tại.</span>
              </div>
            )}

            {data &&
              (recommendationPresentation(data.outcome, data.candidates.length) !== 'candidates' ? (
                <EmptyState
                  icon="users"
                  title={
                    data.outcome === 'unavailable'
                      ? 'Chưa đủ dữ liệu giờ trống cho tuần đã chọn'
                      : 'Không có ứng viên phù hợp với tiêu chí đã chọn'
                  }
                  description="Thử chọn tuần khác, kỹ năng khác hoặc kiểm tra khai báo quỹ giờ của nhân sự bên HR."
                />
              ) : (
                <div className="resource-results">
                  <div className="resource-results__heading">
                    <h3>Ứng viên có thể hỗ trợ</h3>
                    <p className="muted" role="status">
                      {data.candidates.length} ứng viên · <strong>{data.skill.name}</strong> · Tuần{' '}
                      {formatCalendarDate(data.weekStart)} · Cần {hoursFormat.format(data.requiredHours)} giờ
                    </p>
                  </div>

                  <DataTable ariaLabel="Kết quả đề xuất nhân sự" className="resource-table candidate-list">
                    <thead>
                      <tr>
                        <th scope="col">Nhân sự</th>
                        <th scope="col">Khả dụng tuần</th>
                        <th scope="col">Đề xuất / giờ cần</th>
                        <th scope="col">Còn thiếu</th>
                        <th scope="col" className="text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map(candidate => (
                        <tr key={candidate.employeeId}>
                          <th scope="row">
                            <div className="action-group">
                              <Avatar name={candidate.displayName} size="sm" />
                              <span>{candidate.displayName}</span>
                            </div>
                          </th>
                          <td data-label="Khả dụng" className="tabular-nums nowrap">
                            {candidate.availableHoursExact
                              ? displayExactHours(candidate.availableHoursExact)
                              : hoursFormat.format(candidate.availableHours)}{' '}
                            giờ
                          </td>
                          <td data-label="Đề xuất / giờ cần">
                            <div style={{ display: 'grid', gap: 5, minWidth: 140 }}>
                              <span className="tabular-nums">
                                <strong>
                                  {candidate.supportHoursExact
                                    ? displayExactHours(candidate.supportHoursExact)
                                    : hoursFormat.format(candidate.supportHours)}
                                </strong>{' '}
                                / {hoursFormat.format(data.requiredHours)} giờ
                              </span>
                              <ProgressBar
                                max={data.requiredHours}
                                value={candidate.supportHours}
                                label="Giờ đề xuất trên tổng giờ cần"
                                tone={
                                  candidate.supportHours >= data.requiredHours ? 'success' : 'primary'
                                }
                              />
                            </div>
                          </td>
                          <td data-label="Còn thiếu" className="tabular-nums nowrap">
                            {displayHoursGap(
                              data.requiredHours,
                              candidate.supportHours,
                              candidate.supportHoursExact,
                            )}{' '}
                            giờ
                          </td>
                          <td className="text-right nowrap">
                            <Button
                              variant={activeSelection?.candidate === candidate ? 'primary' : 'secondary'}
                              size="sm"
                              iconRight="arrow"
                              disabled={stale || !candidate.recommendationContext}
                              aria-pressed={activeSelection?.candidate === candidate}
                              aria-label={`Mô phỏng với ${candidate.displayName}`}
                              onClick={() => {
                                const proof = candidate.recommendationContext
                                if (!proof) return
                                setSelection(previous =>
                                  previous?.data === data && previous.candidate === candidate
                                    ? previous
                                    : { data, candidate, proof, replaced: previous !== null },
                                )
                                onOpenWorkflow()
                              }}
                            >
                              Mô phỏng
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </DataTable>

                  {data.candidates.every(candidate => !candidate.recommendationContext) && (
                    <div className="ui-alert ui-alert--info" role="status">
                      <span>What-if chưa khả dụng. Danh sách đề xuất vẫn có thể xem.</span>
                    </div>
                  )}

                  <Pagination
                    label="Phân trang người hỗ trợ"
                    page={page}
                    pageCount={pageCount}
                    setPage={setPage}
                  />
                </div>
              ))}

            {selection && !activeSelection && !stale && (
              <div className="ui-alert ui-alert--warning" role="status">
                <span>Phương án cũ đã hết hiệu lực. Chọn ứng viên từ kết quả đề xuất hiện tại.</span>
              </div>
            )}
          </div>
        </CardBody>

        {activeSelection &&
          workflowTarget &&
          createPortal(
            <ProjectWhatIfSimulation
              key={activeSelection.proof}
              scenario={{
                projectId,
                employeeId: activeSelection.candidate.employeeId,
                skillId: activeSelection.data.skill.id,
                weekStart: activeSelection.data.weekStart,
                requiredHours: activeSelection.data.requiredHours,
                recommendationContext: activeSelection.proof,
              }}
              suggestedHours={activeSelection.candidate.supportHours}
              employeeName={activeSelection.candidate.displayName}
              suggestedHoursExact={activeSelection.candidate.supportHoursExact}
              skillName={activeSelection.data.skill.name}
              initiallyStale={activeSelection.replaced}
              onDecisionSaved={onDecisionSaved}
              onShowHistory={onShowHistory}
            />,
            workflowTarget,
          )}
      </div>
    </Card>
  )
}
