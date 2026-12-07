import { useEffect, useState, useSyncExternalStore, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import './App.css'
import { AuthLayout, LoginView } from './auth/LoginView'
import { requestedPmWorkspace, session, type Role } from './auth/session'
import { Button, Card, CardBody, ToastProvider } from './components/ui'
import { DevWorkspaceView } from './dev-workspace/DevWorkspaceViews'
import { EmployeesView } from './employees/EmployeesView'
import { HrOverview, HrSkillsView } from './hr-workspace/HrWorkspaceViews'
import {
  AppShell,
  type DecisionFlowStep,
  type NavigationItem,
} from './layout/AppShell'
import { OperationsOverview } from './operations-overview/OperationsOverview'
import { mockProjectRisks } from './project-risk/mockProjectRisks'
import { ProjectRiskDetail } from './project-risk/ProjectRiskDetail'
import { ProjectRiskOverview } from './project-risk/ProjectRiskOverview'
import { ProjectDetailView } from './projects/ProjectDetailView'
import { ProjectsView } from './projects/ProjectsView'
import type { ProjectTab } from './projects/projectNavigation'
import { mockResourceRecommendations } from './resource-recommendation/mockResourceRecommendations'
import { ResourceRecommendationView } from './resource-recommendation/ResourceRecommendationView'
import { WhatIfSimulationView } from './resource-recommendation/WhatIfSimulationView'

type PmView =
  | { readonly name: 'operations-overview' }
  | { readonly name: 'projects' }
  | { readonly name: 'workspace-overview' }
  | { readonly name: 'project-detail'; readonly projectId: string; readonly initialTab?: ProjectTab }
  | { readonly name: 'risk-overview' }
  | { readonly name: 'risk-detail'; readonly projectId: string }
  | { readonly name: 'resource-recommendation'; readonly projectId: string }
  | {
      readonly name: 'what-if'
      readonly projectId: string
      readonly candidateId: string
      readonly stage: 'simulation' | 'decision'
    }

type PmSection = 'projects' | 'workspace-overview'
type HrSection = 'hr-overview' | 'employees' | 'skills'
type DevSection = 'dev-overview' | 'dev-skills' | 'dev-work' | 'dev-allocations'

type AppState =
  | { readonly mode: 'workspace'; readonly role: 'PM'; readonly view: PmView }
  | { readonly mode: 'workspace'; readonly role: 'HR'; readonly view: HrSection }
  | { readonly mode: 'workspace'; readonly role: 'DEV'; readonly view: DevSection }

const pmNavigation: readonly NavigationItem<PmSection>[] = [
  { label: 'Tổng quan', section: 'workspace-overview', icon: 'grid' },
  { label: 'Dự án', section: 'projects', icon: 'folder' },
]

const hrNavigation: readonly NavigationItem<HrSection>[] = [
  { label: 'Tổng quan', section: 'hr-overview', icon: 'grid' },
  { label: 'Nhân sự', section: 'employees', icon: 'users' },
  { label: 'Kỹ năng', section: 'skills', icon: 'skill' },
]

const devNavigation: readonly NavigationItem<DevSection>[] = [
  { label: 'Tổng quan', section: 'dev-overview', icon: 'grid' },
  { label: 'Công việc', section: 'dev-work', icon: 'tasks' },
  { label: 'Phân bổ của tôi', section: 'dev-allocations', icon: 'allocations' },
  { label: 'Kỹ năng', section: 'dev-skills', icon: 'skill' },
]

function pmHash(view: PmView) {
  if (view.name === 'workspace-overview') return '#overview'
  if (view.name === 'projects') return '#projects'
  if (view.name === 'project-detail') return `#project/${view.projectId}`
  return '#prototype'
}

function getContextualStep(view: PmView): DecisionFlowStep | null {
  if (view.name === 'risk-detail') return 'risk-detail'
  if (view.name === 'resource-recommendation') return 'recommendation'
  if (view.name === 'what-if') return view.stage
  return null
}

function App() {
  const auth = useSyncExternalStore(session.subscribe, session.getState)

  useEffect(() => {
    void session.restore()
  }, [])

  return (
    <ToastProvider>
      {auth.status === 'active' ? (
        <Workspace
          key={auth.account.accountId}
          role={auth.account.role}
          accountId={auth.account.accountId}
          forbidden={auth.forbidden}
          onDismissForbidden={session.dismissForbidden}
        />
      ) : auth.status === 'anonymous' || auth.status === 'signing-in' ? (
        <LoginView
          pending={auth.status === 'signing-in'}
          message={auth.message}
          onLogin={session.login}
        />
      ) : auth.status === 'unavailable' || auth.status === 'logout-error' ? (
        <AuthLayout>
          <Card className="auth-status-card">
            <CardBody>
              <div style={{ display: 'grid', gap: 14 }}>
                <p role="alert" style={{ color: 'var(--color-danger-text)', fontWeight: 500 }}>
                  {auth.status === 'logout-error'
                    ? 'Chưa xác nhận được đăng xuất. Không gian làm việc đã được ẩn.'
                    : 'Chưa thể kết nối với dịch vụ xác thực.'}
                </p>
                <div>
                  <Button
                    variant="secondary"
                    onClick={auth.status === 'logout-error' ? session.logout : session.restore}
                  >
                    {auth.status === 'logout-error' ? 'Thử đăng xuất lại' : 'Thử lại'}
                  </Button>
                </div>
              </div>
            </CardBody>
          </Card>
        </AuthLayout>
      ) : (
        <AuthLayout>
          <Card className="auth-status-card">
            <CardBody>
              <p role="status" className="muted">
                {auth.status === 'signing-out' ? 'Đang đăng xuất…' : 'Đang xác minh phiên…'}
              </p>
            </CardBody>
          </Card>
        </AuthLayout>
      )}
    </ToastProvider>
  )
}

function Workspace({
  role,
  accountId,
  forbidden,
  onDismissForbidden,
}: {
  role: Role
  accountId: string
  forbidden: boolean
  onDismissForbidden: () => void
}) {
  const [projectNavigation, setProjectNavigation] = useState<HTMLDivElement | null>(null)
  const [projectBreadcrumb, setProjectBreadcrumb] = useState<HTMLDivElement | null>(null)
  const [appState, setAppState] = useState<AppState>(() => {
    if (role === 'PM') return { mode: 'workspace', role, view: requestedPmWorkspace(window.location.hash) }
    return role === 'HR'
      ? { mode: 'workspace', role, view: 'hr-overview' }
      : { mode: 'workspace', role, view: 'dev-overview' }
  })

  useEffect(() => {
    if (role !== 'PM') return
    function handleHash() {
      const view = requestedPmWorkspace(window.location.hash)
      const hash = pmHash(view)
      if (window.location.hash !== hash) window.history.replaceState(null, '', hash)
      setAppState({ mode: 'workspace', role: 'PM', view })
    }
    handleHash()
    window.addEventListener('hashchange', handleHash)
    window.addEventListener('popstate', handleHash)
    return () => {
      window.removeEventListener('hashchange', handleHash)
      window.removeEventListener('popstate', handleHash)
    }
  }, [role])

  function onLogout() {
    window.history.replaceState(null, '', window.location.pathname)
    void session.logout()
  }

  if (appState.role === 'PM') {
    return renderPmWorkspace(
      appState.view,
      setAppState,
      onLogout,
      accountId,
      forbidden,
      onDismissForbidden,
      {
        navigation: projectNavigation,
        breadcrumb: projectBreadcrumb,
        setProjectNavigation,
        setProjectBreadcrumb,
      },
    )
  }

  if (appState.role === 'HR') {
    const openHrView = (view: HrSection) => setAppState({ mode: 'workspace', role: 'HR', view })
    const hrViews: Record<HrSection, ReactNode> = {
      'hr-overview': (
        <HrOverview
          onOpenEmployees={() => openHrView('employees')}
          onOpenSkills={() => openHrView('skills')}
        />
      ),
      employees: <EmployeesView />,
      skills: <HrSkillsView />,
    }

    return (
      <AppShell
        workspaceTitle="Không gian nguồn lực"
        role="HR"
        accountId={accountId}
        navigationItems={hrNavigation}
        activeSection={appState.view}
        contextualStep={null}
        forbiddenNotice={forbidden}
        onDismissForbidden={onDismissForbidden}
        onNavigate={openHrView}
        onLogout={onLogout}
      >
        {hrViews[appState.view]}
      </AppShell>
    )
  }

  const openDevView = (view: DevSection) => setAppState({ mode: 'workspace', role: 'DEV', view })
  return (
    <AppShell
      workspaceTitle="Không gian cá nhân"
      role="DEV"
      accountId={accountId}
      navigationItems={devNavigation}
      activeSection={appState.view}
      contextualStep={null}
      forbiddenNotice={forbidden}
      onDismissForbidden={onDismissForbidden}
      onNavigate={openDevView}
      onLogout={onLogout}
    >
      <DevWorkspaceView view={appState.view} onNavigate={openDevView} />
    </AppShell>
  )
}

type SetAppState = Dispatch<SetStateAction<AppState>>
type ProjectOutlets = {
  navigation: HTMLDivElement | null
  breadcrumb: HTMLDivElement | null
  setProjectNavigation: (element: HTMLDivElement | null) => void
  setProjectBreadcrumb: (element: HTMLDivElement | null) => void
}

function renderPmWorkspace(
  view: PmView,
  setAppState: SetAppState,
  onLogout: () => void,
  accountId: string,
  forbidden: boolean,
  onDismissForbidden: () => void,
  outlets: ProjectOutlets,
) {
  function setPmView(nextView: PmView) {
    const hash = pmHash(nextView)
    if (window.location.hash !== hash) window.history.pushState(null, '', hash)
    setAppState({ mode: 'workspace', role: 'PM', view: nextView })
  }

  function handleSelectProject(projectId: string) {
    setPmView({ name: 'risk-detail', projectId })
  }

  const selectedProjectId = 'projectId' in view ? view.projectId : null
  const selectedProject = mockProjectRisks.find(project => project.id === selectedProjectId)

  let content: ReactNode

  if (view.name === 'operations-overview') {
    const [featuredProject, ...projects] = mockProjectRisks

    content = (
      <OperationsOverview
        featuredProject={featuredProject}
        projects={projects}
        onOpenProjects={() => setPmView({ name: 'projects' })}
        onOpenRiskOverview={() => setPmView({ name: 'risk-overview' })}
        onSelectProject={handleSelectProject}
      />
    )
  } else if (view.name === 'projects' || view.name === 'workspace-overview') {
    content = (
      <ProjectsView
        overview={view.name === 'workspace-overview'}
        onOpenDirectory={() => setPmView({ name: 'projects' })}
        onOpenProject={(id, initialTab) =>
          setPmView({ name: 'project-detail', projectId: id, initialTab })
        }
      />
    )
  } else if (view.name === 'project-detail') {
    content = (
      <ProjectDetailView
        key={view.projectId}
        projectId={view.projectId}
        initialTab={view.initialTab}
        navigationTarget={outlets.navigation}
        breadcrumbTarget={outlets.breadcrumb}
        onBack={() => setPmView({ name: 'projects' })}
        onSwitchProject={(id, nextTab) =>
          setPmView({ name: 'project-detail', projectId: id, initialTab: nextTab })
        }
      />
    )
  } else if (view.name === 'risk-overview' || !selectedProject) {
    content = (
      <ProjectRiskOverview
        projects={mockProjectRisks}
        onSelectProject={handleSelectProject}
      />
    )
  } else if (view.name === 'risk-detail') {
    content = (
      <ProjectRiskDetail
        project={selectedProject}
        onBack={() => setPmView({ name: 'risk-overview' })}
        onRequestRecommendation={() =>
          setPmView({
            name: 'resource-recommendation',
            projectId: selectedProject.id,
          })
        }
      />
    )
  } else {
    const recommendation = mockResourceRecommendations.find(
      item => item.projectId === selectedProject.id,
    )

    if (!recommendation) {
      content = (
        <ProjectRiskOverview
          projects={mockProjectRisks}
          onSelectProject={handleSelectProject}
        />
      )
    } else if (view.name === 'resource-recommendation') {
      content = (
        <ResourceRecommendationView
          project={selectedProject}
          recommendation={recommendation}
          onBack={() => setPmView({ name: 'risk-detail', projectId: selectedProject.id })}
          onTryCandidate={candidateId =>
            setPmView({
              name: 'what-if',
              projectId: selectedProject.id,
              candidateId,
              stage: 'simulation',
            })
          }
        />
      )
    } else {
      const candidate =
        recommendation.state === 'available'
          ? recommendation.candidates.find(item => item.id === view.candidateId)
          : undefined

      content = candidate ? (
        <WhatIfSimulationView
          key={candidate.id}
          project={selectedProject}
          candidate={candidate}
          onShowDecision={() =>
            setPmView({
              name: 'what-if',
              projectId: selectedProject.id,
              candidateId: candidate.id,
              stage: 'decision',
            })
          }
          onBack={() =>
            setPmView({
              name: 'resource-recommendation',
              projectId: selectedProject.id,
            })
          }
        />
      ) : (
        <ResourceRecommendationView
          project={selectedProject}
          recommendation={recommendation}
          onBack={() => setPmView({ name: 'risk-detail', projectId: selectedProject.id })}
          onTryCandidate={() => undefined}
        />
      )
    }
  }

  return (
    <AppShell
      workspaceTitle="Không gian quyết định"
      role="PM"
      accountId={accountId}
      navigationItems={pmNavigation}
      activeSection={
        view.name === 'workspace-overview'
          ? view.name
          : view.name === 'projects' || view.name === 'project-detail'
            ? 'projects'
            : null
      }
      contextualStep={getContextualStep(view)}
      breadcrumb={
        view.name === 'project-detail'
          ? 'Dự án / Chi tiết'
          : view.name === 'projects' || view.name === 'workspace-overview'
            ? undefined
            : 'Bản minh họa'
      }
      forbiddenNotice={forbidden}
      onDismissForbidden={onDismissForbidden}
      projectNavigationRef={outlets.setProjectNavigation}
      projectBreadcrumbRef={outlets.setProjectBreadcrumb}
      onNavigate={(name: PmSection) => setPmView({ name })}
      onLogout={onLogout}
    >
      {view.name !== 'projects' && view.name !== 'project-detail' && view.name !== 'workspace-overview' && (
        <div className="prototype-banner">
          <span>Bản minh họa giao diện · Chỉ thao tác trên dữ liệu mẫu tĩnh</span>
          <Button variant="secondary" size="sm" onClick={() => setPmView({ name: 'projects' })}>
            Về dự án thật
          </Button>
        </div>
      )}
      {content}
    </AppShell>
  )
}

export default App
