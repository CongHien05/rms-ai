import { useRef, useState, type ReactNode, type Ref } from 'react'
import { BrandMark, Icon, type IconName } from './Icon'

export type PrototypeRole = 'PM' | 'HR' | 'DEV'

export type NavigationItem<Section extends string = string> = {
  readonly label: string
  readonly section: Section
  readonly icon: IconName
}

export type DecisionFlowStep = 'risk-detail' | 'recommendation' | 'simulation' | 'decision'

type AppShellProps<Section extends string> = {
  workspaceTitle: string
  role: PrototypeRole
  accountId: string
  navigationItems: readonly NavigationItem<Section>[]
  activeSection: Section | null
  contextualStep: DecisionFlowStep | null
  breadcrumb?: string
  projectNavigationRef?: Ref<HTMLDivElement>
  projectBreadcrumbRef?: Ref<HTMLDivElement>
  children: ReactNode
  onNavigate: (section: Section) => void
  onLogout: () => void
}

const decisionFlow = [
  { label: 'Trung tâm rủi ro', step: 'risk-center' },
  { label: 'Chi tiết rủi ro', step: 'risk-detail' },
  { label: 'Đề xuất nhân sự', step: 'recommendation' },
  { label: 'Mô phỏng', step: 'simulation' },
  { label: 'Quyết định', step: 'decision' },
] as const

const roleLabel = { PM: 'Quản lý dự án', HR: 'Quản lý nguồn lực', DEV: 'Nhà phát triển' }

export function AppShell<Section extends string>({
  workspaceTitle,
  role,
  accountId,
  navigationItems,
  activeSection,
  contextualStep,
  breadcrumb,
  projectNavigationRef,
  projectBreadcrumbRef,
  children,
  onNavigate,
  onLogout,
}: AppShellProps<Section>) {
  const homeSection = navigationItems[0]?.section
  const activeLabel = navigationItems.find(item => item.section === activeSection)?.label
  const [collapsed, setCollapsed] = useState(false)
  const main = useRef<HTMLElement>(null)

  return (
    <div className="app-shell" data-collapsed={collapsed}>
      <button className="app-skip" type="button" onClick={() => main.current?.focus()}>Đến nội dung chính</button>
      <aside className="app-sidebar">
        <div className="app-sidebar__brand">
          <button
            type="button"
            className="brand"
            onClick={() => homeSection && onNavigate(homeSection)}
            aria-label={`RMS-AI · ${workspaceTitle}`}
          >
            <BrandMark />
            <strong>RMS-AI</strong>
          </button>
          <button type="button" className="sidebar-toggle" aria-controls="sidebar-navigation"
            aria-label={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            title={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            aria-expanded={!collapsed} onClick={() => setCollapsed(value => !value)}>
            <Icon name="panel" size={17} />
          </button>
        </div>
        <div id="sidebar-navigation" className="app-sidebar__navigation">
          <p className="app-sidebar__label">Workspace</p>
          <nav className="app-nav" aria-label={`Điều hướng ${workspaceTitle}`}>
            {navigationItems.map(item => (
              <button
                type="button"
                className="app-nav__item"
                aria-current={item.section === activeSection ? 'page' : undefined}
                aria-label={item.label}
                title={item.label}
                onClick={() => onNavigate(item.section)}
                key={item.section}
              >
                <Icon name={item.icon} /><span>{item.label}</span>
              </button>
            ))}
          </nav>
          {projectNavigationRef && <div className="app-sidebar__project" ref={projectNavigationRef} />}
        </div>
        <div className="app-sidebar__account">
          <span className="role-code" title={`${roleLabel[role]} · ${accountId}`}>{role}</span>
          <div className="app-sidebar__account-copy">
            <strong>{roleLabel[role]}</strong>
            <span title={accountId}>Tài khoản <code>{accountId.slice(0, 8)}</code></span>
          </div>
          <button type="button" className="sidebar-logout" onClick={onLogout} aria-label="Đăng xuất" title="Đăng xuất">
            <Icon name="logout" size={17} /><span>Đăng xuất</span>
          </button>
        </div>
      </aside>
      <header className="app-header">
        <div className="app-header__inner">
          <div className="app-breadcrumb-group" aria-label="Vị trí hiện tại">
            {projectBreadcrumbRef && <div className="app-breadcrumb app-breadcrumb--project" ref={projectBreadcrumbRef} />}
            <div className="app-breadcrumb app-breadcrumb--fallback">
              <span>{workspaceTitle}</span>
              {(breadcrumb || activeLabel) && <><Icon name="chevron" size={14} /><strong>{breadcrumb || activeLabel}</strong></>}
            </div>
          </div>
          <div className="workspace-identity">
            <span className="role-code" title={workspaceTitle}>{role}</span>
            <button className="button button--secondary button--sm" type="button" onClick={onLogout}>
              <Icon name="logout" size={16} /> Đăng xuất
            </button>
          </div>
        </div>
      </header>

      <main className="app-main" ref={main} tabIndex={-1}>
        {contextualStep && (
          <nav className="context-flow" aria-label="Luồng quyết định hiện tại">
            <ol>
              {decisionFlow.map(item => (
                <li key={item.step} aria-current={item.step === contextualStep ? 'step' : undefined}>
                  {item.label}
                </li>
              ))}
            </ol>
          </nav>
        )}
        {children}
      </main>
    </div>
  )
}
