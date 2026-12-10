import { apiFetch } from '../auth/session.ts'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  ErrorState,
  Field,
  Icon,
  Input,
  Modal,
  Select,
  Skeleton,
  useToast,
} from '../components/ui'
import { PageHeading } from '../layout/PageHeading'
import { projectTabs, keyboardProjectTab, type ProjectTab } from './projectNavigation'
import { SprintTasksWorkspace, type SprintSummaryItem } from './SprintTasksWorkspace'
import { ProjectResourceRecommendations } from './ProjectResourceRecommendations'
import { ProjectAiTaskRecommendations } from './ProjectAiTaskRecommendations'
import { ProjectResourceOptimization } from './ProjectResourceOptimization'
import { currentWeekStart } from './projectWeek'
import type { Allocation } from './allocationRequest'
import { ProjectDecisionHistory } from './ProjectDecisionHistory'
import { ProjectAllocationHistory } from './ProjectAllocationHistory'
import { ProjectRiskAssessment } from './ProjectRiskAssessment'
import './project-detail.css'

type Project = { id: string; name: string }
type ResourceMethod = 'recommendation' | 'optimization'
type ResourceMode = ResourceMethod | 'ai-task'

interface Props {
  readonly projectId: string
  readonly onBack: () => void
  readonly onSwitchProject?: (projectId: string, activeTab: ProjectTab) => void
  readonly initialTab?: ProjectTab
  readonly navigationTarget: HTMLDivElement | null
  readonly breadcrumbTarget: HTMLDivElement | null
}

const tabDescriptions: Record<ProjectTab, string> = {
  overview: 'Tổng hợp tiến độ Sprint, truy cập đánh giá rủi ro AI và các bước lập phương án nguồn lực.',
  sprints: 'Quản lý Sprint, Kanban / Bảng công việc, hạn hoàn thành và phân công nhân sự.',
  risk: 'Đánh giá tín hiệu trễ hạn công việc D+1–D+7, biểu đồ đóng góp XAI và lịch sử Risk.',
  resources: 'Đề xuất nhân sự theo một kỹ năng hoặc tối ưu đa kỹ năng trong một tuần.',
  workflow: 'Mô phỏng giả định What-if, ra quyết định ACCEPT/REJECT và áp dụng phân bổ.',
  history: 'Theo dõi lịch sử quyết định của PM và biên nhận áp dụng phân bổ.',
}

export function ProjectDetailView({
  projectId,
  onBack,
  onSwitchProject,
  initialTab = 'overview',
  navigationTarget,
  breadcrumbTarget,
}: Props) {
  const toast = useToast()
  const [tab, setTab] = useState<ProjectTab>(initialTab)
  const [historyOpened, setHistoryOpened] = useState(initialTab === 'history')
  const [method, setMethod] = useState<ResourceMode>('recommendation')
  const [workflow, setWorkflow] = useState<ResourceMethod>('recommendation')
  const [overviewProgressTarget, setOverviewProgressTarget] = useState<HTMLDivElement | null>(null)
  const [recommendationTarget, setRecommendationTarget] = useState<HTMLDivElement | null>(null)
  const [optimizationTarget, setOptimizationTarget] = useState<HTMLDivElement | null>(null)
  const tabs = useRef<Partial<Record<ProjectTab, HTMLButtonElement | null>>>({})
  const mobileNavigation = useRef<HTMLSelectElement>(null)

  function openTab(next: ProjectTab, focus = false) {
    setTab(next)
    if (next === 'history') setHistoryOpened(true)
    if (next !== tab) window.scrollTo(0, 0)
    if (focus) {
      const desktop = tabs.current[next]
      const control = desktop?.getClientRects().length ? desktop : mobileNavigation.current
      control?.focus({ preventScroll: true })
    }
  }

  function openWorkflow(source: ResourceMethod) {
    setWorkflow(source)
    openTab('workflow', true)
  }

  const [project, setProject] = useState<Project | null>(null)
  const [projectList, setProjectList] = useState<Project[]>([])
  const [projectError, setProjectError] = useState('')
  const [recommendationsOpened, setRecommendationsOpened] = useState(true)
  const [recommendationInput, setRecommendationInput] = useState<{
    skillId: string
    weekStart: string
    hours: string
  }>()
  const [recommendationRevision, setRecommendationRevision] = useState(0)
  const [planningWeek, setPlanningWeek] = useState(currentWeekStart)
  const [applyNeedsReconciliation, setApplyNeedsReconciliation] = useState(false)
  const [optimizationOpened, setOptimizationOpened] = useState(false)
  const [confirmedAllocations, setConfirmedAllocations] = useState<Allocation[]>([])
  const [historyRevision, setHistoryRevision] = useState(0)
  const [allocationRevision, setAllocationRevision] = useState(0)

  function changePlanningWeek(week: string) {
    if (applyNeedsReconciliation || week === planningWeek) return
    setRecommendationInput(undefined)
    setPlanningWeek(week)
  }

  function openResourceMethod(source: ResourceMethod) {
    setMethod(source)
    if (source === 'recommendation') setRecommendationsOpened(true)
    else setOptimizationOpened(true)
    openTab('resources', true)
  }

  function allocationConfirmed(allocation: Allocation) {
    setConfirmedAllocations(rows => (rows.some(row => row.id === allocation.id) ? rows : [...rows, allocation]))
    setAllocationRevision(value => value + 1)
    setHistoryRevision(value => value + 1)
  }

  const [sprints, setSprints] = useState<SprintSummaryItem[]>([])
  const [selectedSprintId, setSelectedSprintId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [sprintName, setSprintName] = useState('')
  const [savingSprint, setSavingSprint] = useState(false)
  const [sprintFormError, setSprintFormError] = useState('')
  const [showCreateSprint, setShowCreateSprint] = useState(false)
  const [taskDataVersion, setTaskDataVersion] = useState(0)

  const submitting = useRef(false)
  const request = useRef<AbortController | null>(null)

  const load = useCallback(async () => {
    request.current?.abort()
    const ctrl = new AbortController()
    request.current = ctrl
    setLoading(true)
    setLoadError('')
    setProjectError('')
    try {
      const [projRes, sprintRes] = await Promise.all([
        apiFetch(`/api/projects/${projectId}`, { signal: ctrl.signal }),
        apiFetch(`/api/projects/${projectId}/sprints`, { signal: ctrl.signal }),
      ])
      if (!projRes.ok) {
        if (projRes.status === 404) {
          if (!ctrl.signal.aborted) setProjectError('Không tìm thấy dự án.')
          return
        }
        throw new Error('project')
      }
      if (!sprintRes.ok) throw new Error('sprints')
      const [proj, sprintData]: [Project, SprintSummaryItem[]] = await Promise.all([
        projRes.json() as Promise<Project>,
        sprintRes.json() as Promise<SprintSummaryItem[]>,
      ])
      if (!ctrl.signal.aborted) {
        setProject(proj)
        setSprints(sprintData)
        setSelectedSprintId(current => {
          if (current && sprintData.some(s => s.id === current)) return current
          return sprintData[0]?.id ?? null
        })
      }
    } catch {
      if (!ctrl.signal.aborted) setLoadError('Không tải được dữ liệu. Vui lòng thử lại.')
    } finally {
      if (!ctrl.signal.aborted) setLoading(false)
    }
  }, [projectId, setSelectedSprintId])

  useEffect(() => {
    // eslint-disable-next-line react/set-state-in-effect
    void load()
    return () => request.current?.abort()
  }, [load])

  useEffect(() => {
    if (!onSwitchProject) return
    const ctrl = new AbortController()
    apiFetch('/api/projects', { signal: ctrl.signal })
      .then(res => (res.ok ? res.json() : null))
      .then((rows: Project[] | null) => {
        if (Array.isArray(rows) && !ctrl.signal.aborted) {
          setProjectList(
            rows.slice().sort((a, b) => a.name.localeCompare(b.name, 'vi')),
          )
        }
      })
      .catch(() => {})
    return () => ctrl.abort()
  }, [onSwitchProject])

  async function createSprint(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submitting.current) return
    if (!sprintName.trim()) {
      setSprintFormError('Tên Sprint không được để trống.')
      return
    }
    submitting.current = true
    setSavingSprint(true)
    setSprintFormError('')
    try {
      const res = await apiFetch(`/api/projects/${projectId}/sprints`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: sprintName.trim() }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        const msg: string = Array.isArray(err?.message)
          ? (err.message as string[]).join('; ')
          : typeof err?.message === 'string'
            ? err.message
            : 'Không tạo được Sprint.'
        setSprintFormError(msg)
        return
      }
      const newSprint: SprintSummaryItem = await res.json()
      setSprintName('')
      setShowCreateSprint(false)
      setSprints(prev => [...prev, newSprint])
      setSelectedSprintId(newSprint.id)
      toast.push(`Đã tạo Sprint "${newSprint.name}".`, 'success')
    } catch {
      setSprintFormError('Chưa xác nhận kết quả. Tải lại danh sách trước khi thử lại.')
    } finally {
      submitting.current = false
      setSavingSprint(false)
    }
  }

  if (projectError) {
    return (
      <section aria-label="Chi tiết dự án">
        <button className="back-button" type="button" onClick={onBack}>
          Danh sách dự án
        </button>
        <ErrorState message={projectError} />
      </section>
    )
  }

  const selectedSprint = sprints.find(s => s.id === selectedSprintId) ?? sprints[0] ?? null

  return (
    <section className="project-detail" aria-labelledby="project-detail-title">
      <div className="project-workspace-header">
        <PageHeading
          id="project-detail-title"
          title={project?.id === projectId ? project.name : loading ? 'Đang tải…' : 'Dự án'}
          description={project?.id === projectId ? tabDescriptions[tab] : undefined}
          actions={
            project?.id === projectId && !loadError ? (
              <div className="action-group">
                {onSwitchProject && projectList.length > 1 && (
                  <Select
                    aria-label="Chuyển nhanh dự án"
                    className="project-switcher-select"
                    value={projectId}
                    onChange={e => {
                      const nextId = e.target.value
                      if (nextId && nextId !== projectId) onSwitchProject(nextId, tab)
                    }}
                  >
                    {projectList.map(item => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </Select>
                )}
                <Button variant="secondary" size="sm" iconLeft="arrowLeft" onClick={onBack}>
                  Dự án
                </Button>
                {tab === 'sprints' && (
                  <Button
                    variant="primary"
                    size="sm"
                    iconLeft="plus"
                    onClick={() => {
                      setSprintFormError('')
                      setShowCreateSprint(true)
                    }}
                  >
                    Tạo Sprint
                  </Button>
                )}
              </div>
            ) : undefined
          }
        />

        {project?.id === projectId && (
          <div className="ui-tabs project-header-tabs" role="tablist" aria-label="Phân khu dự án">
            {projectTabs.map(item => (
              <button
                key={item.id}
                type="button"
                role="tab"
                className="ui-tab"
                aria-selected={item.id === tab}
                onClick={() => openTab(item.id)}
              >
                <Icon name={item.icon} size={15} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {project?.id === projectId &&
        breadcrumbTarget &&
        createPortal(
          <>
            <button className="breadcrumb-link" type="button" onClick={onBack} aria-label="Danh sách dự án">
              Dự án
            </button>
            <Icon name="chevron" size={14} />
            <span className="app-breadcrumb__project-name" title={project.name}>
              {project.name}
            </span>
            <Icon name="chevron" size={14} />
            <strong>{projectTabs.find(item => item.id === tab)?.label}</strong>
          </>,
          breadcrumbTarget,
        )}

      {project?.id === projectId &&
        navigationTarget &&
        createPortal(
          <>
            <p className="app-sidebar__label">Dự án đang mở</p>
            <div className="project-tabs" role="tablist" aria-orientation="vertical" aria-label="Dự án hiện tại">
              {projectTabs.map(item => (
                <button
                  className="app-nav__item"
                  key={item.id}
                  ref={element => {
                    tabs.current[item.id] = element
                  }}
                  id={`project-tab-${item.id}`}
                  role="tab"
                  type="button"
                  tabIndex={item.id === tab ? 0 : -1}
                  aria-label={item.label}
                  title={item.label}
                  aria-selected={item.id === tab}
                  aria-controls={`project-panel-${item.id}`}
                  onClick={() => openTab(item.id)}
                  onKeyDown={event => {
                    const next = keyboardProjectTab(item.id, event.key)
                    if (next) {
                      event.preventDefault()
                      openTab(next, true)
                    }
                  }}
                >
                  <Icon name={item.icon} size={16} />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
            <label className="mobile-project-navigation">
              <span>Chuyển mục trong dự án</span>
              <Select
                ref={mobileNavigation}
                value={tab}
                aria-controls={`project-panel-${tab}`}
                onChange={event => {
                  const selected = projectTabs.find(item => item.id === event.target.value)
                  if (selected) openTab(selected.id)
                }}
              >
                {projectTabs.map(item => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </Select>
            </label>
          </>,
          navigationTarget,
        )}

      {loading && (
        <Card>
          <CardBody>
            <div className="ui-skeleton-grid" role="status" aria-label="Đang tải dữ liệu dự án">
              <Skeleton height={28} width="35%" />
              <Skeleton height={120} />
            </div>
          </CardBody>
        </Card>
      )}

      {!loading && loadError && <ErrorState message={loadError} onRetry={() => void load()} />}

      <Modal
        open={showCreateSprint}
        title="Tạo Sprint mới"
        onClose={() => {
          if (!savingSprint) {
            setShowCreateSprint(false)
            setSprintFormError('')
          }
        }}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={savingSprint}
              onClick={() => {
                setShowCreateSprint(false)
                setSprintFormError('')
              }}
            >
              Hủy
            </Button>
            <Button variant="primary" type="submit" form="create-sprint-form" loading={savingSprint}>
              {savingSprint ? 'Đang tạo…' : 'Tạo Sprint'}
            </Button>
          </>
        }
      >
        <form id="create-sprint-form" onSubmit={createSprint} noValidate>
          <Field label="Tên Sprint" htmlFor="sprint-name-input" error={sprintFormError}>
            <Input
              id="sprint-name-input"
              value={sprintName}
              onChange={e => setSprintName(e.target.value)}
              placeholder="Ví dụ: Sprint 04 — Ổn định hệ thống"
              disabled={savingSprint}
              required
              autoFocus
              aria-invalid={!!sprintFormError}
            />
          </Field>
        </form>
      </Modal>

      {project?.id === projectId && (
        <>
          <div role="tabpanel" id="project-panel-overview" aria-labelledby="project-tab-overview" tabIndex={0} hidden={tab !== 'overview'}>
            <div className="project-overview-grid">
              <Card>
                <CardHeader
                  title="Kế hoạch & tiến độ Sprint"
                  subtitle={`${sprints.length} Sprint trong dự án`}
                  actions={
                    sprints.length > 1 && selectedSprint ? (
                      <Select
                        aria-label="Chọn Sprint trên Tổng quan"
                        value={selectedSprint.id}
                        onChange={event => setSelectedSprintId(event.target.value)}
                        style={{ width: 'auto', minWidth: 180 }}
                      >
                        {sprints.map(sprint => (
                          <option key={sprint.id} value={sprint.id}>
                            {sprint.name}
                          </option>
                        ))}
                      </Select>
                    ) : undefined
                  }
                />
                <CardBody>
                  <div style={{ display: 'grid', gap: 14 }}>
                    {selectedSprint ? (
                      <>
                        <div>
                          <h3 style={{ fontSize: 'var(--text-md)' }}>{selectedSprint.name}</h3>
                          <p className="muted">Chỉ số của Sprint đang chọn</p>
                        </div>
                        <div className="project-overview__progress" ref={setOverviewProgressTarget} />
                      </>
                    ) : (
                      <p className="muted">Dự án chưa có Sprint nào. Tạo Sprint trong tab Sprint &amp; Task.</p>
                    )}
                    <div>
                      <Button variant="secondary" iconRight="arrow" onClick={() => openTab('sprints', true)}>
                        Mở Sprint &amp; Task
                      </Button>
                    </div>
                  </div>
                </CardBody>
              </Card>

              <Card>
                <CardHeader
                  title="Rủi ro AI & Phương án nguồn lực"
                  subtitle="Đánh giá tín hiệu trễ hạn công việc D+1–D+7"
                  actions={<Badge tone="warning">PROPOSED DEMO</Badge>}
                />
                <CardBody>
                  <div style={{ display: 'grid', gap: 16 }}>
                    <p className="muted">
                      Chạy đánh giá rủi ro trên snapshot Task hiện tại qua FastAPI và xem giải thích XAI trước khi tìm nhân sự hỗ trợ.
                    </p>
                    <div>
                      <Button variant="primary" iconLeft="pulse" iconRight="arrow" onClick={() => openTab('risk', true)}>
                        Mở Rủi ro AI
                      </Button>
                    </div>
                    <div className="overview-resource-links">
                      <h3 style={{ fontSize: 'var(--text-sm)', marginBottom: 8 }}>Công cụ lập phương án</h3>
                      <div className="action-group">
                        <Button
                          variant="secondary"
                          size="sm"
                          iconLeft="users"
                          onClick={() => openResourceMethod('recommendation')}
                        >
                          Đề xuất nhân sự
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          iconLeft="sliders"
                          onClick={() => openResourceMethod('optimization')}
                        >
                          Tối ưu phân bổ
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardBody>
              </Card>
            </div>

            <Card>
              <CardHeader
                title="Quy trình ra quyết định của PM"
                subtitle="Mô phỏng What-if độc lập với chấp nhận quyết định và áp dụng phân bổ thật"
              />
              <CardBody>
                <ol className="overview-flow-steps" aria-label="Các bước từ đánh giá đến áp dụng">
                  <li>
                    <Button variant="quiet" size="sm" onClick={() => openTab('risk', true)}>
                      1. Rủi ro AI
                    </Button>
                  </li>
                  <li>
                    <Button variant="quiet" size="sm" onClick={() => openTab('resources', true)}>
                      2. Nguồn lực
                    </Button>
                  </li>
                  <li>
                    <Button variant="quiet" size="sm" onClick={() => openTab('workflow', true)}>
                      3. What-if Simulation
                    </Button>
                  </li>
                  <li>
                    <Badge tone="neutral">4. Chấp nhận / Từ chối</Badge>
                  </li>
                  <li>
                    <Button variant="quiet" size="sm" onClick={() => openTab('history', true)}>
                      5. Áp dụng &amp; Lịch sử
                    </Button>
                  </li>
                </ol>
              </CardBody>
            </Card>
          </div>

          <div role="tabpanel" id="project-panel-risk" aria-labelledby="project-tab-risk" tabIndex={0} hidden={tab !== 'risk'}>
            <ProjectRiskAssessment
              key={projectId}
              projectId={projectId}
              taskDataVersion={taskDataVersion}
              visible={tab === 'risk'}
              onOpenResources={() => openTab('resources', true)}
            />
          </div>

          <div role="tabpanel" id="project-panel-resources" aria-labelledby="project-tab-resources" tabIndex={0} hidden={tab !== 'resources'}>
            <div className="resource-method-bar">
              <div className="ui-segmented" role="group" aria-label="Cách lập phương án">
                <button
                  type="button"
                  className="ui-segmented__item"
                  aria-pressed={recommendationsOpened && method === 'recommendation'}
                  onClick={() => {
                    setMethod('recommendation')
                    setRecommendationsOpened(true)
                  }}
                >
                  <Icon name="users" size={14} /> Đề xuất nhân sự (1 kỹ năng)
                </button>
                <button type="button" className="ui-segmented__item" aria-pressed={method === 'ai-task'}
                  onClick={() => setMethod('ai-task')}>
                  <Icon name="tasks" size={14} /> AI đề xuất nhân sự theo Task
                </button>
                <button
                  type="button"
                  className="ui-segmented__item"
                  aria-pressed={method === 'optimization'}
                  onClick={() => {
                    setMethod('optimization')
                    setOptimizationOpened(true)
                  }}
                >
                  <Icon name="sliders" size={14} /> Tối ưu phân bổ (đa kỹ năng · 1 tuần)
                </button>
              </div>
            </div>

            {tab === 'resources' && method === 'ai-task' && (
              <ProjectAiTaskRecommendations key={`${projectId}:${taskDataVersion}:${allocationRevision}`}
                projectId={projectId} sprints={sprints}
                onDecisionSaved={() => setHistoryRevision(value => value + 1)}
                onShowHistory={() => openTab('history', true)} />
            )}

            {recommendationsOpened && (
              <div hidden={method !== 'recommendation'}>
                <ProjectResourceRecommendations
                  key={planningWeek + ':' + recommendationRevision}
                  projectId={projectId}
                  initial={recommendationInput}
                  weekStart={planningWeek}
                  onWeekChange={changePlanningWeek}
                  weekLocked={applyNeedsReconciliation}
                  workflowTarget={recommendationTarget}
                  onOpenWorkflow={() => openWorkflow('recommendation')}
                  allocations={confirmedAllocations}
                  onDecisionSaved={() => setHistoryRevision(value => value + 1)}
                  onShowHistory={() => openTab('history', true)}
                />
              </div>
            )}

            {optimizationOpened && (
              <div hidden={method !== 'optimization'}>
                <ProjectResourceOptimization
                  key={planningWeek}
                  projectId={projectId}
                  allocations={confirmedAllocations}
                  onApplied={allocationConfirmed}
                  weekStart={planningWeek}
                  onWeekChange={changePlanningWeek}
                  applyNeedsReconciliation={applyNeedsReconciliation}
                  setApplyNeedsReconciliation={setApplyNeedsReconciliation}
                  workflowTarget={optimizationTarget}
                  onOpenWorkflow={() => openWorkflow('optimization')}
                  onDecisionSaved={() => setHistoryRevision(value => value + 1)}
                  onShowHistory={() => openTab('history', true)}
                  onReturnToResources={() => openTab('resources', true)}
                  onRecommendation={initial => {
                    setRecommendationInput(initial)
                    setRecommendationRevision(value => value + 1)
                    setRecommendationsOpened(true)
                    setMethod('recommendation')
                  }}
                />
              </div>
            )}
          </div>

          <div role="tabpanel" id="project-panel-workflow" aria-labelledby="project-tab-workflow" tabIndex={0} hidden={tab !== 'workflow'}>
            {(recommendationsOpened || optimizationOpened) && (
              <div className="resource-method-bar">
                <div className="ui-segmented" role="group" aria-label="Nguồn phương án What-if">
                  {recommendationsOpened && (
                    <button
                      type="button"
                      className="ui-segmented__item"
                      aria-pressed={workflow === 'recommendation'}
                      onClick={() => setWorkflow('recommendation')}
                    >
                      Từ đề xuất nhân sự
                    </button>
                  )}
                  {optimizationOpened && (
                    <button
                      type="button"
                      className="ui-segmented__item"
                      aria-pressed={workflow === 'optimization'}
                      onClick={() => setWorkflow('optimization')}
                    >
                      Từ tối ưu phân bổ
                    </button>
                  )}
                </div>
              </div>
            )}
            <div ref={setRecommendationTarget} className="workflow-content" hidden={workflow !== 'recommendation'} />
            <div ref={setOptimizationTarget} className="workflow-content" hidden={workflow !== 'optimization'} />
            <div className="workflow-empty">
              <EmptyState
                icon="branch"
                title="Chọn phương án từ Nguồn lực để bắt đầu mô phỏng What-if"
                description="Quy trình gồm 3 bước tách biệt: chạy mô phỏng giả định → chấp nhận/từ chối → áp dụng phân bổ vào quỹ giờ thật."
                action={
                  <Button variant="primary" iconLeft="users" onClick={() => openTab('resources', true)}>
                    Mở tab Nguồn lực
                  </Button>
                }
              />
            </div>
          </div>

          <div role="tabpanel" id="project-panel-history" aria-labelledby="project-tab-history" tabIndex={0} hidden={tab !== 'history'}>
            {historyOpened && (
              <div style={{ display: 'grid', gap: 20 }}>
                <ProjectDecisionHistory key={`dec-${historyRevision}`} projectId={projectId} onApplied={allocationConfirmed} />
                <ProjectAllocationHistory key={`alloc-${allocationRevision}`} projectId={projectId} />
              </div>
            )}
          </div>

          <div role="tabpanel" id="project-panel-sprints" aria-labelledby="project-tab-sprints" tabIndex={0} hidden={tab !== 'sprints'}>
            {!loading && !loadError &&
              (selectedSprint ? (
                <SprintTasksWorkspace
                  key={selectedSprint.id}
                  sprint={selectedSprint}
                  onTaskDataChanged={() => setTaskDataVersion(current => current + 1)}
                  overviewProgressTarget={overviewProgressTarget}
                  onOpenRisk={() => openTab('risk', true)}
                  selector={
                    <label className="sprint-select-inline">
                      <span className="visually-hidden">Sprint đang xem</span>
                      <Select
                        aria-label="Sprint đang xem"
                        value={selectedSprint.id}
                        onChange={event => setSelectedSprintId(event.target.value)}
                        style={{ width: 'auto', minWidth: 210 }}
                      >
                        {sprints.map(sprint => (
                          <option key={sprint.id} value={sprint.id}>
                            {sprint.name}
                          </option>
                        ))}
                      </Select>
                    </label>
                  }
                />
              ) : (
                <EmptyState
                  icon="tasks"
                  title="Chưa có Sprint nào"
                  description="Tạo Sprint để lên kế hoạch và theo dõi công việc của dự án."
                  action={
                    <Button variant="primary" iconLeft="plus" onClick={() => setShowCreateSprint(true)}>
                      Tạo Sprint
                    </Button>
                  }
                />
              ))}
          </div>
        </>
      )}
    </section>
  )
}
