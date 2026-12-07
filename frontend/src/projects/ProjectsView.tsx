import { apiFetch } from '../auth/session.ts'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import {
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  DataTable,
  EmptyState,
  ErrorState,
  Field,
  Icon,
  Input,
  Modal,
  ProgressBar,
  SearchInput,
  Select,
  Skeleton,
  StatusBadge,
  useToast,
} from '../components/ui'
import { PageHeading } from '../layout/PageHeading'
import { Pagination } from '../layout/Pagination'
import { usePagination } from '../layout/usePagination'
import { formatCalendarDate } from '../layout/formatCalendarDate'
import { matchesProjectName, type ProjectTab } from './projectNavigation'
import { PortfolioOverview } from './PortfolioOverview'
import { readPortfolio, type PortfolioItem } from './portfolioOverviewData.ts'
import { freshnessLabels, riskScore } from './riskHistory.ts'
import './projects.css'

type Project = { id: string; name: string }
type ViewMode = 'table' | 'cards'
type SortMode = 'name-asc' | 'name-desc' | 'risk-desc' | 'progress-desc' | 'tasks-desc'
type FreshnessFilter = 'all' | 'needs_reassessment' | 'never_assessed' | 'unscored' | 'current'

const pageSize = 8

interface Props {
  onOpenProject: (projectId: string, initialTab?: ProjectTab) => void
  onOpenDirectory: () => void
  overview: boolean
}

const freshnessTone = {
  never_assessed: 'neutral' as const,
  needs_reassessment: 'warning' as const,
  current: 'success' as const,
  unknown: 'info' as const,
}

export function ProjectsView({ onOpenProject, onOpenDirectory, overview }: Props) {
  const toast = useToast()
  const [projects, setProjects] = useState<Project[]>([])
  const [portfolioMap, setPortfolioMap] = useState<Record<string, PortfolioItem>>({})
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [name, setName] = useState('')
  const [query, setQuery] = useState('')
  const [viewMode, setViewMode] = useState<ViewMode>('table')
  const [sortBy, setSortBy] = useState<SortMode>('name-asc')
  const [freshnessFilter, setFreshnessFilter] = useState<FreshnessFilter>('all')
  const [toolProjectId, setToolProjectId] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [portfolioRevision, setPortfolioRevision] = useState(0)
  const submitting = useRef(false)
  const request = useRef<AbortController | null>(null)

  const loadPortfolioStats = useCallback(async (signal: AbortSignal) => {
    try {
      const collected: Record<string, PortfolioItem> = {}
      let cursor: string | null = null
      for (let guard = 0; guard < 10; guard += 1) {
        const res = await apiFetch(
          `/api/portfolio/overview${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`,
          { signal },
        )
        if (!res.ok) break
        const parsed = readPortfolio(await res.json())
        if (!parsed) break
        for (const item of parsed.projects) collected[item.id] = item
        if (!parsed.next) break
        cursor = parsed.next
      }
      if (!signal.aborted) setPortfolioMap(collected)
    } catch {
      // Directory view remains usable even if optional summary metadata fails.
    }
  }, [])

  const load = useCallback(async () => {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    try {
      const response = await apiFetch('/api/projects', { signal: controller.signal })
      if (!response.ok) throw new Error('load')
      const data: Project[] = await response.json()
      if (!controller.signal.aborted) {
        setProjects(data)
        if (!overview) void loadPortfolioStats(controller.signal)
        return data
      }
    } catch {
      if (!controller.signal.aborted) setLoadError('Không tải được dự án. Vui lòng thử lại.')
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }, [loadPortfolioStats, overview])

  useEffect(() => {
    // eslint-disable-next-line react/set-state-in-effect
    void load()
    return () => request.current?.abort()
  }, [load])

  function refresh() {
    setLoading(true)
    setLoadError('')
    if (overview) setPortfolioRevision(value => value + 1)
    return load()
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return
    if (!name.trim()) {
      setFormError('Tên dự án không được để trống.')
      return
    }
    submitting.current = true
    setSaving(true)
    setFormError('')
    try {
      const response = await apiFetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      })
      if (!response.ok) throw new Error('create')
      const project: Project = await response.json()
      setProjects(current => [project, ...current.filter(item => item.id !== project.id)])
      setName('')
      setQuery('')
      setShowCreate(false)
      setPage(1)
      toast.push(`Đã tạo dự án "${project.name}".`, 'success')
      const refreshedProjects = await refresh()
      const index = refreshedProjects?.findIndex(item => item.id === project.id) ?? -1
      if (index >= 0) setPage(Math.floor(index / pageSize) + 1)
    } catch {
      setFormError(
        'Chưa xác nhận được kết quả tạo. Hãy tải lại danh sách trước khi thử lại để tránh tạo trùng.',
      )
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  const filteredProjects = projects
    .filter(project => matchesProjectName(project.name, query))
    .filter(project => {
      if (freshnessFilter === 'all') return true
      const meta = portfolioMap[project.id]
      if (freshnessFilter === 'unscored') return meta != null && meta.latest !== null && meta.latest.assessment.probability === null
      return meta?.freshness.status === freshnessFilter
    })
    .sort((a, b) => {
      if (sortBy === 'name-asc') return a.name.localeCompare(b.name, 'vi')
      if (sortBy === 'name-desc') return b.name.localeCompare(a.name, 'vi')
      const metaA = portfolioMap[a.id]
      const metaB = portfolioMap[b.id]
      if (sortBy === 'risk-desc') {
        return (metaB?.latest?.assessment.probability ?? -1) - (metaA?.latest?.assessment.probability ?? -1)
      }
      if (sortBy === 'progress-desc') {
        return (metaB?.completion.ratio ?? -1) - (metaA?.completion.ratio ?? -1)
      }
      return (metaB?.taskCount ?? -1) - (metaA?.taskCount ?? -1)
    })

  const toolProject = projects.find(project => project.id === toolProjectId)
  const { items, page, pageCount, setPage } = usePagination(filteredProjects, pageSize)

  return (
    <section className="workspace-view" aria-labelledby="projects-view-title">
      <PageHeading
        id="projects-view-title"
        title={overview ? 'Tổng quan điều hành PM' : 'Danh sách dự án'}
        description={
          overview
            ? 'Theo dõi sức khỏe danh mục dự án, tiến độ Task và độ mới kết quả đánh giá rủi ro AI.'
            : 'Quản lý danh sách dự án, mở Sprint & Task, đánh giá rủi ro và lập phương án nguồn lực.'
        }
        actions={
          <>
            <Button
              variant="secondary"
              iconLeft="reload"
              onClick={() => void refresh()}
              disabled={loading || saving}
            >
              Tải lại
            </Button>
            {overview ? (
              <Button variant="primary" iconRight="arrow" onClick={onOpenDirectory}>
                Danh sách dự án
              </Button>
            ) : (
              <Button
                variant="primary"
                iconLeft="plus"
                onClick={() => {
                  setFormError('')
                  setShowCreate(true)
                }}
              >
                Tạo dự án
              </Button>
            )}
          </>
        }
      />

      {overview && (
        <PortfolioOverview
          revision={portfolioRevision}
          onOpenProject={id => onOpenProject(id, 'overview')}
          onOpenRisk={id => onOpenProject(id, 'risk')}
        />
      )}

      {!overview && (
        <Modal
          open={showCreate}
          title="Tạo dự án mới"
          onClose={() => {
            if (!saving) {
              setShowCreate(false)
              setFormError('')
            }
          }}
          footer={
            <>
              <Button
                variant="secondary"
                disabled={saving}
                onClick={() => {
                  setShowCreate(false)
                  setFormError('')
                }}
              >
                Hủy
              </Button>
              <Button
                variant="primary"
                type="submit"
                form="create-project-form"
                loading={saving}
              >
                {saving ? 'Đang tạo…' : 'Tạo dự án'}
              </Button>
            </>
          }
        >
          <form id="create-project-form" onSubmit={create} noValidate>
            <Field label="Tên dự án" htmlFor="project-name" error={formError}>
              <Input
                id="project-name"
                value={name}
                onChange={event => setName(event.target.value)}
                placeholder="Ví dụ: Cổng thanh toán quý 4"
                autoFocus
                disabled={saving}
                required
                aria-invalid={!!formError}
              />
            </Field>
          </form>
        </Modal>
      )}

      {loading && !overview && (
        <Card>
          <CardBody>
            <div className="ui-skeleton-grid" role="status" aria-label="Đang tải dự án">
              <Skeleton height={38} width="40%" />
              <Skeleton height={44} />
              <Skeleton height={44} />
              <Skeleton height={44} />
            </div>
          </CardBody>
        </Card>
      )}

      {loadError && !overview && (
        <ErrorState message={loadError} onRetry={() => void refresh()} />
      )}

      {!loading && !loadError && (
        projects.length === 0 ? (
          <EmptyState
            icon="folder"
            title="Chưa có dự án nào"
            description={
              overview
                ? 'Chuyển sang Danh sách dự án để khởi tạo dự án đầu tiên.'
                : 'Tạo dự án mới để bắt đầu quản lý Sprint, Task và phân bổ nguồn lực.'
            }
            action={
              overview ? (
                <Button variant="primary" onClick={onOpenDirectory}>
                  Mở danh sách dự án
                </Button>
              ) : (
                <Button variant="primary" iconLeft="plus" onClick={() => setShowCreate(true)}>
                  Tạo dự án
                </Button>
              )
            }
          />
        ) : overview ? (
          <Card ariaLabelledBy="workspace-projects-title">
            <CardHeader
              titleId="workspace-projects-title"
              title="Truy cập nhanh công cụ theo dự án"
              subtitle={`Đang quản lý ${projects.length} dự án`}
            />
            <CardBody>
              <div className="workspace-tools-row">
                <div className="workspace-tools__select-wrap">
                  <Field label="Chọn dự án" htmlFor="overview-tool-project">
                    <Select
                      id="overview-tool-project"
                      value={toolProject?.id ?? ''}
                      onChange={event => setToolProjectId(event.target.value)}
                    >
                      <option value="">Chọn một dự án…</option>
                      {[...projects]
                        .sort((a, b) => a.name.localeCompare(b.name, 'vi'))
                        .map(project => (
                          <option key={project.id} value={project.id}>
                            {project.name}
                          </option>
                        ))}
                    </Select>
                  </Field>
                </div>

                <div className="workspace-tools__shortcuts">
                  {(
                    [
                      ['pulse', 'Rủi ro AI', 'risk', 'Đánh giá D+1–D+7 & xem XAI'],
                      ['users', 'Nguồn lực', 'resources', 'Đề xuất & tối ưu theo kỹ năng'],
                      ['branch', 'What-if', 'workflow', 'Mô phỏng giả định trước quyết định'],
                    ] as const
                  ).map(([icon, label, target, desc]) => (
                    <div key={target} className="workspace-shortcut-card">
                      <div className="workspace-shortcut-card__head">
                        <Icon name={icon} size={18} />
                        <strong>{label}</strong>
                      </div>
                      <p className="muted">{desc}</p>
                      <Button
                        variant="secondary"
                        size="sm"
                        iconRight="arrow"
                        disabled={!toolProject}
                        aria-label={`Mở ${label}`}
                        onClick={() => toolProject && onOpenProject(toolProject.id, target)}
                      >
                        Mở
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </CardBody>
          </Card>
        ) : (
          <div className="projects-directory-stack">
            <Card>
              <div className="project-directory__toolbar">
                <div className="project-directory__filters">
                  <SearchInput
                    value={query}
                    onChangeValue={value => {
                      setQuery(value)
                      setPage(1)
                    }}
                    placeholder="Tìm theo tên dự án…"
                    ariaLabel="Tìm theo tên dự án"
                    className="project-search-input"
                  />
                  <Select
                    aria-label="Lọc theo độ mới Risk"
                    value={freshnessFilter}
                    onChange={event => {
                      setFreshnessFilter(event.target.value as FreshnessFilter)
                      setPage(1)
                    }}
                    style={{ width: 198 }}
                  >
                    <option value="all">Tất cả trạng thái Risk</option>
                    <option value="needs_reassessment">Cần đánh giá lại</option>
                    <option value="never_assessed">Chưa đánh giá</option>
                    <option value="unscored">Chưa chấm điểm</option>
                    <option value="current">Đánh giá phù hợp</option>
                  </Select>
                  <Select
                    aria-label="Sắp xếp dự án"
                    value={sortBy}
                    onChange={event => setSortBy(event.target.value as SortMode)}
                    style={{ width: 175 }}
                  >
                    <option value="name-asc">Tên A → Z</option>
                    <option value="name-desc">Tên Z → A</option>
                    <option value="risk-desc">Risk cao → thấp</option>
                    <option value="progress-desc">Tiến độ cao → thấp</option>
                    <option value="tasks-desc">Số Task nhiều → ít</option>
                  </Select>
                </div>

                <div className="project-directory__right">
                  <span className="muted tabular-nums" role="status">
                    {filteredProjects.length} / {projects.length} dự án
                  </span>
                  <div className="ui-segmented" role="group" aria-label="Kiểu hiển thị dự án">
                    <button
                      type="button"
                      className="ui-segmented__item"
                      aria-pressed={viewMode === 'table'}
                      onClick={() => setViewMode('table')}
                    >
                      <Icon name="table" size={14} /> Bảng
                    </button>
                    <button
                      type="button"
                      className="ui-segmented__item"
                      aria-pressed={viewMode === 'cards'}
                      onClick={() => setViewMode('cards')}
                    >
                      <Icon name="grid" size={14} /> Thẻ
                    </button>
                  </div>
                </div>
              </div>

              {items.length === 0 ? (
                <CardBody>
                  <EmptyState
                    icon="search"
                    title="Không tìm thấy dự án phù hợp"
                    description="Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái Risk."
                    action={
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setQuery('')
                          setFreshnessFilter('all')
                          setSortBy('name-asc')
                          setPage(1)
                        }}
                      >
                        Xóa bộ lọc
                      </Button>
                    }
                  />
                </CardBody>
              ) : viewMode === 'table' ? (
                <DataTable ariaLabel="Danh sách dự án" className="projects-list-table" stickyHeader>
                  <thead>
                    <tr>
                      <th scope="col">Dự án</th>
                      <th scope="col">Sprint / Task</th>
                      <th scope="col">Tiến độ</th>
                      <th scope="col">Risk gần nhất</th>
                      <th scope="col">Độ mới</th>
                      <th scope="col" className="text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map(project => {
                      const meta = portfolioMap[project.id]
                      const pct =
                        meta?.completion.ratio != null ? Math.round(meta.completion.ratio * 100) : 0
                      return (
                        <tr key={project.id}>
                          <th scope="row">
                            <button
                              type="button"
                              className="project-name-link"
                              onClick={() => onOpenProject(project.id)}
                            >
                              <span className="project-row-name__icon">
                                <Icon name="folder" size={16} />
                              </span>
                              <span>{project.name}</span>
                            </button>
                          </th>
                          <td className="tabular-nums nowrap" data-label="Sprint / Task">
                            {meta ? `${meta.sprintCount} Sprint · ${meta.taskCount} Task` : '—'}
                          </td>
                          <td data-label="Tiến độ">
                            {meta ? (
                              <div className="portfolio-progress-cell">
                                <span className="tabular-nums">{meta.completion.text}</span>
                                <ProgressBar
                                  value={pct}
                                  max={100}
                                  label={`Tiến độ ${project.name}`}
                                  tone={pct === 100 ? 'success' : 'primary'}
                                />
                              </div>
                            ) : (
                              <span className="muted">—</span>
                            )}
                          </td>
                          <td data-label="Risk gần nhất">
                            {meta?.latest ? (
                              <div className="portfolio-risk-cell">
                                {meta.latest.assessment.probability !== null ? (
                                  <strong className="tabular-nums">{riskScore(meta.latest.assessment)}</strong>
                                ) : (
                                  <StatusBadge tone="neutral" label={riskScore(meta.latest.assessment)} />
                                )}
                                <small className="muted">
                                  {formatCalendarDate(meta.latest.assessment.assessmentDate)}
                                </small>
                              </div>
                            ) : (
                              <span className="muted">—</span>
                            )}
                          </td>
                          <td data-label="Độ mới">
                            {meta ? (
                              <StatusBadge
                                tone={freshnessTone[meta.freshness.status]}
                                label={freshnessLabels[meta.freshness.status]}
                              />
                            ) : (
                              <Badge tone="neutral">Chưa tải</Badge>
                            )}
                          </td>
                          <td className="text-right nowrap">
                            <div className="action-group" style={{ justifyContent: 'flex-end' }}>
                              <Button
                                variant="quiet"
                                size="sm"
                                iconLeft="pulse"
                                onClick={() => onOpenProject(project.id, 'risk')}
                                aria-label={`Mở rủi ro AI của ${project.name}`}
                              >
                                Rủi ro AI
                              </Button>
                              <Button
                                variant="secondary"
                                size="sm"
                                iconRight="arrow"
                                onClick={() => onOpenProject(project.id)}
                                aria-label={`Mở dự án ${project.name}`}
                              >
                                Mở
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </DataTable>
              ) : (
                <CardBody>
                  <div className="project-cards-grid">
                    {items.map(project => {
                      const meta = portfolioMap[project.id]
                      const pct =
                        meta?.completion.ratio != null ? Math.round(meta.completion.ratio * 100) : 0
                      return (
                        <article className="project-card" key={project.id}>
                          <div className="project-card__head">
                            <button
                              type="button"
                              className="project-name-link"
                              onClick={() => onOpenProject(project.id)}
                            >
                              <span className="project-row-name__icon">
                                <Icon name="folder" size={16} />
                              </span>
                              <span>{project.name}</span>
                            </button>
                            {meta && (
                              <StatusBadge
                                tone={freshnessTone[meta.freshness.status]}
                                label={freshnessLabels[meta.freshness.status]}
                              />
                            )}
                          </div>

                          {meta && (
                            <div className="project-card__metrics">
                              <div className="project-card__stat">
                                <span className="muted">Quy mô</span>
                                <strong className="tabular-nums">
                                  {meta.sprintCount} Sprint · {meta.taskCount} Task
                                </strong>
                              </div>
                              <div className="project-card__stat">
                                <span className="muted">Risk gần nhất</span>
                                {meta.latest ? (
                                  meta.latest.assessment.probability !== null ? (
                                    <strong className="tabular-nums">{riskScore(meta.latest.assessment)}</strong>
                                  ) : (
                                    <StatusBadge tone="neutral" label={riskScore(meta.latest.assessment)} />
                                  )
                                ) : (
                                  <strong className="tabular-nums">—</strong>
                                )}
                              </div>
                              <div className="project-card__progress">
                                <div className="project-card__stat">
                                  <span className="muted">Tiến độ</span>
                                  <span className="tabular-nums">{meta.completion.text}</span>
                                </div>
                                <ProgressBar
                                  value={pct}
                                  max={100}
                                  label={`Tiến độ ${project.name}`}
                                  tone={pct === 100 ? 'success' : 'primary'}
                                />
                              </div>
                            </div>
                          )}

                          <div className="project-card__actions">
                            <Button
                              variant="quiet"
                              size="sm"
                              iconLeft="pulse"
                              onClick={() => onOpenProject(project.id, 'risk')}
                            >
                              Rủi ro AI
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              iconRight="arrow"
                              onClick={() => onOpenProject(project.id)}
                            >
                              Mở dự án
                            </Button>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                </CardBody>
              )}

              <Pagination
                label="Phân trang dự án"
                page={page}
                pageCount={pageCount}
                setPage={setPage}
              />
            </Card>

            <p className="prototype-entry">
              <a href="#prototype">Mở bản minh họa giao diện (dữ liệu mẫu)</a>
            </p>
          </div>
        )
      )}
    </section>
  )
}
