import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react'
import { BrandMark, Icon, IconButton, Button, type IconName } from '../components/ui'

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
  forbiddenNotice?: boolean
  onDismissForbidden?: () => void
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

const roleLabel: Record<PrototypeRole, string> = {
  PM: 'Quản lý dự án',
  HR: 'Quản lý nguồn lực',
  DEV: 'Nhà phát triển',
}

export function AppShell<Section extends string>({
  workspaceTitle,
  role,
  accountId,
  navigationItems,
  activeSection,
  contextualStep,
  breadcrumb,
  forbiddenNotice,
  onDismissForbidden,
  projectNavigationRef,
  projectBreadcrumbRef,
  children,
  onNavigate,
  onLogout,
}: AppShellProps<Section>) {
  const homeSection = navigationItems[0]?.section
  const activeLabel = navigationItems.find(item => item.section === activeSection)?.label
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const main = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!mobileOpen) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mobileOpen])

  function handleNavigate(section: Section) {
    setMobileOpen(false)
    onNavigate(section)
  }

  return (
    <div className="app-shell" data-collapsed={collapsed} data-mobile-open={mobileOpen}>
      <button className="app-skip" type="button" onClick={() => main.current?.focus()}>
        Đến nội dung chính
      </button>

      {mobileOpen && (
        <div
          className="sidebar-mobile-backdrop"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className="app-sidebar" aria-label="Điều hướng chính">
        <div className="app-sidebar__brand">
          <button
            type="button"
            className="brand"
            onClick={() => homeSection && handleNavigate(homeSection)}
            aria-label={`RMS-AI · ${workspaceTitle}`}
          >
            <BrandMark />
            <strong>RMS-AI</strong>
          </button>
          <button
            type="button"
            className="sidebar-toggle"
            aria-controls="sidebar-navigation"
            aria-label={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            title={collapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
            aria-expanded={!collapsed}
            onClick={() => setCollapsed(value => !value)}
          >
            <Icon name="panel" size={17} />
          </button>
          {mobileOpen && (
            <IconButton
              icon="x"
              label="Đóng thanh điều hướng"
              size="sm"
              className="mobile-menu-btn"
              onClick={() => setMobileOpen(false)}
            />
          )}
        </div>

        <div id="sidebar-navigation" className="app-sidebar__navigation">
          <div>
            <p className="app-sidebar__label">Không gian làm việc</p>
            <nav className="app-nav" aria-label={`Điều hướng ${workspaceTitle}`}>
              {navigationItems.map(item => (
                <button
                  type="button"
                  className="app-nav__item"
                  aria-current={item.section === activeSection ? 'page' : undefined}
                  aria-label={item.label}
                  title={item.label}
                  onClick={() => handleNavigate(item.section)}
                  key={item.section}
                >
                  <Icon name={item.icon} size={17} />
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          </div>
          {projectNavigationRef && <div className="app-sidebar__project" ref={projectNavigationRef} />}
        </div>

        <div className="app-sidebar__account">
          <span className="app-sidebar__avatar" title={`${roleLabel[role]} · ${accountId}`}>
            {role}
          </span>
          <div className="app-sidebar__account-copy">
            <strong>{roleLabel[role]}</strong>
            <span title={accountId}>Mã phiên {accountId.slice(0, 8)}</span>
          </div>
          <button
            type="button"
            className="sidebar-logout"
            onClick={onLogout}
            aria-label="Đăng xuất"
            title="Đăng xuất"
          >
            <Icon name="logout" size={16} />
          </button>
        </div>
      </aside>

      <header className="app-header">
        <div className="app-header__inner">
          <div className="app-header__left">
            <IconButton
              icon="menu"
              label="Mở thanh điều hướng"
              variant="secondary"
              size="sm"
              className="mobile-menu-btn"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(v => !v)}
            />
            <div className="app-breadcrumb-group" aria-label="Vị trí hiện tại">
              {projectBreadcrumbRef && (
                <div className="app-breadcrumb app-breadcrumb--project" ref={projectBreadcrumbRef} />
              )}
              <div className="app-breadcrumb app-breadcrumb--fallback">
                <span>{workspaceTitle}</span>
                {(breadcrumb || activeLabel) && (
                  <>
                    <Icon name="chevron" size={14} />
                    <strong>{breadcrumb || activeLabel}</strong>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="workspace-identity">
            <span className="role-pill" title={`${roleLabel[role]} (${accountId.slice(0, 8)})`}>
              <span>{role}</span>
              <span className="role-pill__label">· {roleLabel[role]}</span>
            </span>
            <Button
              variant="secondary"
              size="sm"
              iconLeft="logout"
              className="app-header__logout"
              onClick={onLogout}
            >
              Đăng xuất
            </Button>
          </div>
        </div>
      </header>

      <main className="app-main" ref={main} tabIndex={-1}>
        {forbiddenNotice && (
          <div role="alert" className="ui-alert ui-alert--error auth-notice">
            <div className="action-group">
              <Icon name="shield" size={17} />
              <span>Bạn không có quyền truy cập nội dung hoặc thực hiện thao tác này.</span>
            </div>
            {onDismissForbidden && (
              <Button variant="secondary" size="sm" onClick={onDismissForbidden}>
                Đóng
              </Button>
            )}
          </div>
        )}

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
