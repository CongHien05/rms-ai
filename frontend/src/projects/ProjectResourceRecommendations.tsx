import { currentWeekStart, isPlanningWeek, lastPlanningWeek } from './projectWeek'
import { apiFetch } from '../auth/session.ts'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { useHrData } from '../hr-workspace/useHrData'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { Pagination } from '../layout/Pagination'
import { usePagination } from '../layout/usePagination'
import { ProjectWhatIfSimulation } from './ProjectWhatIfSimulation'
import { recommendationPresentation } from './simulationRun'
import { displayExactHours, displayHoursGap } from '../layout/exactHours'
import { CapacityBar } from './CapacityBar'
import type { Allocation } from './allocationRequest'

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
export function ProjectResourceRecommendations({ projectId, onDecisionSaved, onShowHistory, initial, workflowTarget, onOpenWorkflow, allocations,
  weekStart, onWeekChange, weekLocked }: {
  projectId: string; onDecisionSaved: () => void; onShowHistory: () => void; initial?: Criteria;
  workflowTarget: HTMLElement | null; onOpenWorkflow: () => void
  allocations: Allocation[]
  weekStart: string; onWeekChange: (week: string) => void; weekLocked: boolean
}) {
  const { state: skills, retry: retrySkills } = useHrData<Skill[]>('/api/skills')
  const [criteria, setCriteria] = useState<Criteria>(() => initial ?? ({
    skillId: '',
    hours: '',
  }))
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
  const stale = result.status === 'ready' &&
    allocations.filter(row => row.weekStart === result.data.weekStart).length > result.observedAllocations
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
      if (recommendation.weekStart !== weekStart || recommendation.skill?.id !== skillId) throw new Error('Recommendation scope mismatch.')
      if (!request.signal.aborted) setResult({ status: 'ready', data: recommendation,
        observedAllocations: allocations.filter(row => row.weekStart === recommendation.weekStart).length })
    } catch {
      if (!request.signal.aborted) setResult({ status: 'error', message: 'Không tải được đề xuất nhân sự.' })
    } finally {
      if (active.current === request) active.current = null
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void search()
  }

  return (
    <section className="panel project-recommendations" id="project-resource-recommendations"
      aria-labelledby="project-recommendations-title">
      <div className="section-heading">
        <h2 id="project-recommendations-title">Đề xuất nhân sự</h2>
        <span className="scope-note">Quy tắc minh họa</span>
      </div>
      <p className="muted">Tìm người có kỹ năng và giờ trống trong tuần. Mỗi người là một phương án riêng.</p>

      {skills.status === 'loading' && <p role="status">Đang tải kỹ năng…</p>}
      {skills.status === 'error' && (
        <div className="feedback-panel feedback-panel--error">
          <p role="alert">Không tải được danh mục kỹ năng.</p>
          <button type="button" className="button button--secondary" onClick={retrySkills}>Thử lại</button>
        </div>
      )}
      {skills.status === 'ready' && skills.data.length === 0 && (
        <p role="status">Chưa có kỹ năng để chọn.</p>
      )}
      {skills.status === 'ready' && skills.data.length > 0 && (
        <form className="project-recommendations__form" onSubmit={handleSubmit} noValidate>
          <label>
            Kỹ năng
            <select required value={criteria.skillId} onChange={event => updateCriteria('skillId', event.target.value)}>
              <option value="">Chọn kỹ năng</option>
              {skills.data.map(skill => <option key={skill.id} value={skill.id}>{skill.name}</option>)}
            </select>
          </label>
          <label>
            Tuần bắt đầu (thứ Hai)
            <input type="date" required min={currentWeekStart()} max={lastPlanningWeek()} disabled={weekLocked} value={weekStart}
              onChange={event => onWeekChange(event.target.value)} />
          </label>
          <label>
            Số giờ cần hỗ trợ
            <input type="number" required min="0" step="any" value={criteria.hours}
              onChange={event => updateCriteria('hours', event.target.value)} />
          </label>
          <button type="submit" className="button button--primary" disabled={result.status === 'loading'}>
            Xem đề xuất
          </button>
        </form>
      )}
      {fieldError && <p className="field-error" role="alert">{fieldError}</p>}
      {result.status === 'loading' && <p role="status">Đang tìm người có thể hỗ trợ…</p>}
      {result.status === 'error' && (
        <div className="feedback-panel feedback-panel--error">
          <p role="alert">{result.message}</p>
          <button type="button" className="button button--secondary" onClick={() => void search()}>Thử lại</button>
        </div>
      )}
      {stale && <p className="feedback-panel" role="status">Quỹ giờ đã thay đổi. Tải lại đề xuất để chọn ứng viên từ dữ liệu hiện tại.</p>}
      {data && (
        recommendationPresentation(data.outcome, data.candidates.length) !== 'candidates' ? (
          <p className="feedback-panel" role="status">
            {data.outcome === 'unavailable'
              ? 'Chưa đủ dữ liệu giờ trống cho tuần đã chọn.'
              : 'Không có ứng viên phù hợp với tiêu chí đã chọn.'}
          </p>
        ) : (
          <div className="resource-results">
            <div className="resource-results__heading">
              <h3>Nhân sự có thể hỗ trợ</h3>
              <p className="muted" role="status">{data.candidates.length} ứng viên · {data.skill.name} · Tuần {formatCalendarDate(data.weekStart)} · Cần {hoursFormat.format(data.requiredHours)} giờ</p>
            </div>
            <table className="table resource-table candidate-list" role="table" aria-label="Kết quả đề xuất nhân sự">
              <thead role="rowgroup"><tr role="row">
                <th scope="col" role="columnheader">Nhân sự</th><th scope="col" role="columnheader">Khả dụng</th>
                <th scope="col" role="columnheader">Đề xuất / giờ cần</th><th scope="col" role="columnheader">Còn thiếu</th>
                <th scope="col" role="columnheader">Thao tác</th>
              </tr></thead>
              <tbody role="rowgroup">
              {items.map(candidate => (
                <tr role="row" key={candidate.employeeId}>
                  <th scope="row" role="rowheader">{candidate.displayName}</th>
                  <td role="cell" data-label="Khả dụng">{candidate.availableHoursExact ? displayExactHours(candidate.availableHoursExact) : hoursFormat.format(candidate.availableHours)} giờ</td>
                  <td role="cell" data-label="Đề xuất / giờ cần">
                    {candidate.supportHoursExact ? displayExactHours(candidate.supportHoursExact) : hoursFormat.format(candidate.supportHours)} / {hoursFormat.format(data.requiredHours)} giờ
                    <CapacityBar total={data.requiredHours} value={candidate.supportHours} label="Giờ đề xuất trên tổng giờ cần" />
                  </td>
                  <td role="cell" data-label="Còn thiếu">{displayHoursGap(data.requiredHours, candidate.supportHours, candidate.supportHoursExact)} giờ</td>
                  <td role="cell">
                  <button type="button" className="button button--secondary button--sm"
                    disabled={stale || !candidate.recommendationContext}
                    aria-pressed={activeSelection?.candidate === candidate}
                    aria-label={`Mô phỏng với ${candidate.displayName}`}
                    onClick={() => {
                      const proof = candidate.recommendationContext
                      if (!proof) return
                      setSelection(previous => previous?.data === data && previous.candidate === candidate
                        ? previous
                        : { data, candidate, proof, replaced: previous !== null })
                      onOpenWorkflow()
                    }}>
                    Mô phỏng
                  </button>
                  </td>
                </tr>
              ))}
              </tbody>
            </table>
            {data.candidates.every(candidate => !candidate.recommendationContext) &&
              <p className="feedback-panel" role="status">What-if chưa khả dụng. Danh sách đề xuất vẫn có thể xem.</p>}
            <Pagination label="Phân trang người hỗ trợ" page={page} pageCount={pageCount} setPage={setPage} />
          </div>
        )
      )}
      {selection && !activeSelection && !stale && (
        <p className="feedback-panel" role="status">Phương án cũ đã hết hiệu lực. Chọn ứng viên từ kết quả đề xuất hiện tại.</p>
      )}
      {activeSelection && workflowTarget && createPortal(
        <ProjectWhatIfSimulation key={activeSelection.proof}
          scenario={{
            projectId, employeeId: activeSelection.candidate.employeeId, skillId: activeSelection.data.skill.id,
            weekStart: activeSelection.data.weekStart, requiredHours: activeSelection.data.requiredHours,
            recommendationContext: activeSelection.proof,
          }}
          suggestedHours={activeSelection.candidate.supportHours} employeeName={activeSelection.candidate.displayName}
          suggestedHoursExact={activeSelection.candidate.supportHoursExact}
          skillName={activeSelection.data.skill.name} initiallyStale={activeSelection.replaced}
          onDecisionSaved={onDecisionSaved} onShowHistory={onShowHistory} />,
        workflowTarget,
      )}
    </section>
  )
}
