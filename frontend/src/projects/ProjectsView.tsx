import { apiFetch } from '../auth/session.ts'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { PageHeading } from '../layout/PageHeading'
import { Icon } from '../layout/Icon'
import { Pagination } from '../layout/Pagination'
import { usePagination } from '../layout/usePagination'
import { matchesProjectName, type ProjectTab } from './projectNavigation'
import { PortfolioOverview } from './PortfolioOverview'
import './projects.css'

type Project = { id: string; name: string }
const pageSize = 6

interface Props {
  onOpenProject: (projectId: string, initialTab?: ProjectTab) => void
  onOpenDirectory: () => void
  overview: boolean
}

export function ProjectsView({ onOpenProject, onOpenDirectory, overview }: Props) {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [name, setName] = useState('')
  const [query, setQuery] = useState('')
  const [toolProjectId, setToolProjectId] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [portfolioRevision, setPortfolioRevision] = useState(0)
  const submitting = useRef(false)
  const request = useRef<AbortController | null>(null)
  const matchingProjects = projects.filter(project => matchesProjectName(project.name, query))
  const toolProject = projects.find(project => project.id === toolProjectId)
  const { items, page, pageCount, setPage } = usePagination(matchingProjects, pageSize)

  async function load() {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    try {
      const response = await apiFetch('/api/projects', { signal: controller.signal })
      if (!response.ok) throw new Error('load')
      const data: Project[] = await response.json()
      if (!controller.signal.aborted) {
        setProjects(data)
        return data
      }
    } catch {
      if (!controller.signal.aborted) setLoadError('Không tải được dự án. Vui lòng thử lại.')
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }

  useEffect(() => {
    // State updates in load happen only after the network request resolves.
    // eslint-disable-next-line react/set-state-in-effect
    void load()
    return () => request.current?.abort()
  }, [])

  function refresh() {
    setLoading(true)
    setLoadError('')
    if (overview) setPortfolioRevision(value => value + 1)
    return load()
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return
    setNotice('')
    if (!name.trim()) {
      setFormError('Tên dự án không được để trống.')
      return
    }
    submitting.current = true
    setSaving(true)
    setFormError('')
    try {
      const response = await apiFetch('/api/projects', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() }),
      })
      if (!response.ok) throw new Error('create')
      const project: Project = await response.json()
      setProjects(current => [project, ...current.filter(item => item.id !== project.id)])
      setName('')
      setQuery('')
      setShowCreate(false)
      setPage(1)
      setNotice(`Đã tạo dự án ${project.name}.`)
      const refreshedProjects = await refresh()
      const index = refreshedProjects?.findIndex(item => item.id === project.id) ?? -1
      if (index >= 0) setPage(Math.floor(index / pageSize) + 1)
    } catch {
      setFormError('Chưa xác nhận được kết quả tạo. Hãy tải lại danh sách trước khi thử lại để tránh tạo trùng.')
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  return (
    <section className="workspace-view" aria-labelledby="projects-view-title">
      <PageHeading id="projects-view-title" title={overview ? 'Tổng quan Workspace' : 'Dự án'}
        description={overview ? 'Chọn dự án để mở công cụ hỗ trợ quyết định.' : 'Theo dõi Sprint, đánh giá rủi ro và lập phương án nguồn lực.'} actions={
        <>
          <button className="button button--secondary" type="button" onClick={() => void refresh()} disabled={loading || saving}>
            <Icon name="reload" size={16} /> Tải lại
          </button>
          {overview ? <button className="button button--primary" type="button" onClick={onOpenDirectory}>Danh sách dự án <Icon name="arrow" size={16} /></button> :
          <button className="button button--primary" type="button" onClick={() => setShowCreate(true)}
            aria-expanded={showCreate} disabled={showCreate}>
            <Icon name="plus" size={16} /> Tạo dự án
          </button>}
        </>
      } />
      {overview && <PortfolioOverview revision={portfolioRevision} onOpenRisk={id => onOpenProject(id, 'risk')} />}
      {!overview && showCreate && (
        <form className="panel project-create" onSubmit={create} noValidate>
          <label htmlFor="project-name">Tên dự án</label>
          <div className="project-create__controls">
            <input id="project-name" value={name} onChange={event => setName(event.target.value)} autoFocus
              disabled={saving} required aria-invalid={!!formError} aria-describedby={formError ? 'project-error' : undefined} />
            <div className="action-group">
              <button className="button button--primary" disabled={saving} type="submit">{saving ? 'Đang tạo…' : 'Tạo dự án'}</button>
              <button className="button button--secondary" disabled={saving} type="button" onClick={() => {
                setShowCreate(false)
                setFormError('')
              }}>
                Hủy
              </button>
            </div>
          </div>
          {formError && <p id="project-error" className="field-error" role="alert">{formError}</p>}
        </form>
      )}
      {notice && <p className="feedback-panel feedback-panel--success" role="status">{notice}</p>}
      {loading && <p className="feedback-panel" role="status">Đang tải dự án…</p>}
      {loadError && (
        <div className="feedback-panel feedback-panel--error">
          <p role="alert">{loadError}</p>
          <button className="button button--secondary" type="button" onClick={() => void refresh()} disabled={saving}>Thử lại</button>
        </div>
      )}
      {!loading && !loadError && (
        projects.length === 0 ? (
          <div className="empty-state"><h2>Chưa có dự án</h2><p>{overview ? 'Mở danh sách dự án để bắt đầu.' : 'Dùng nút Tạo dự án để bắt đầu.'}</p></div>
        ) : (
          <>
          {overview ? <section className="panel workspace-tools" aria-labelledby="workspace-projects-title">
            <div className="workspace-tools__heading">
              <h2 id="workspace-projects-title">Công cụ theo dự án</h2>
              <span className="project-count project-count--inline"><strong>{projects.length}</strong> dự án bạn quản lý</span>
            </div>
            <label className="workspace-tools__select">Dự án
              <select value={toolProject?.id ?? ''} onChange={event => setToolProjectId(event.target.value)}>
                <option value="">Chọn dự án</option>
                {[...projects].sort((a, b) => a.name.localeCompare(b.name, 'vi')).map(project =>
                  <option key={project.id} value={project.id}>{project.name}</option>)}
              </select>
            </label>
            <div className="workspace-tools__actions">
              {([
                ['pulse', 'Rủi ro AI', 'risk', 'Đánh giá tín hiệu trễ hạn Task.'],
                ['users', 'Nguồn lực', 'resources', 'Xem đề xuất và tối ưu theo kỹ năng.'],
                ['branch', 'What-if và quyết định', 'workflow', 'Mô phỏng trước khi quyết định.'],
              ] as const).map(([icon, label, target, description]) => <div key={target}>
                <Icon name={icon} size={21} />
                <div><h3>{label}</h3><p className="muted">{description}</p></div>
                <button type="button" className="button button--secondary button--sm" disabled={!toolProject}
                  aria-label={`Mở ${label}`} onClick={() => toolProject && onOpenProject(toolProject.id, target)}>
                  Mở <Icon name="arrow" size={15} />
                </button>
              </div>)}
            </div>
          </section> : <>
          <div className="panel project-count">
            <span className="project-count__icon"><Icon name="folder" size={22} /></span>
            <div><div className="muted">Dự án bạn quản lý</div><strong>{projects.length}</strong></div>
          </div>
          <div className="data-panel project-directory">
            <div className="project-directory__toolbar">
              <h2>Danh sách dự án</h2>
              <label className="project-search">
                <Icon name="search" size={17} /><span className="visually-hidden">Tìm theo tên dự án</span>
                <input type="search" value={query} placeholder="Tìm theo tên dự án" onChange={event => {
                  setQuery(event.target.value)
                  setPage(1)
                }} />
              </label>
            </div>
            {items.length === 0 ? <p className="directory-no-results" role="status">Không tìm thấy dự án phù hợp.</p> : <>
            <table className="table">
              <thead><tr><th scope="col">Tên dự án</th><th scope="col">Thao tác</th></tr></thead>
              <tbody>
                {items.map(project => (
                  <tr key={project.id}>
                    <th scope="row"><div className="project-row-name">
                      <span className="project-row-name__icon"><Icon name="folder" size={17} /></span>{project.name}
                    </div></th>
                    <td>
                      <div className="action-group project-row-actions">
                      <button className="button button--quiet button--sm" type="button" onClick={() => onOpenProject(project.id, 'risk')}
                        aria-label={`Mở rủi ro AI của ${project.name}`}>
                        <Icon name="pulse" size={16} /> <span>Rủi ro AI</span>
                      </button>
                      <button className="button button--secondary button--sm" type="button" onClick={() => onOpenProject(project.id)}
                        aria-label={`Mở dự án ${project.name}`}>
                        Mở <Icon name="arrow" size={15} />
                      </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <Pagination label="Phân trang dự án" page={page} pageCount={pageCount} setPage={setPage} />
            </>}
          </div></>}
          </>
        )
      )}
    </section>
  )
}
