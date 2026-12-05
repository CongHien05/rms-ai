import { HrReadStatus } from '../hr-workspace/HrReadStatus'
import { useHrData } from '../hr-workspace/useHrData'
import { PageHeading } from '../layout/PageHeading'
import { Icon } from '../layout/Icon'
import { DevAllocations } from './DevAllocations'

import { devProfilePath, readDevProfile } from './dev-profile'

const titles = {
  'dev-overview': 'Tổng quan của tôi',
  'dev-skills': 'Kỹ năng của tôi',
  'dev-work': 'Công việc của tôi',
  'dev-allocations': 'Phân bổ của tôi',
} as const

export function DevWorkspaceView({ view }: { view: keyof typeof titles }) {
  if (view === 'dev-allocations') return (
    <section aria-labelledby="dev-workspace-title">
      <PageHeading id="dev-workspace-title" title={titles[view]} label="Chỉ xem" />
      <DevAllocations />
    </section>
  )
  return <DevProfileView view={view} />
}

function DevProfileView({ view }: { view: Exclude<keyof typeof titles, 'dev-allocations'> }) {
  const { state, retry } = useHrData(devProfilePath, readDevProfile)
  const skills = state.status === 'ready' && (
    state.data.skills.length ? (
      <ul className="data-list dev-skills">{state.data.skills.map(skill => <li key={skill.id}>
        <Icon name="skill" size={16} /> {skill.name}
      </li>)}</ul>
    ) : <p className="empty-copy">Chưa có dữ liệu kỹ năng.</p>
  )
  return (
    <section aria-labelledby="dev-workspace-title">
      <PageHeading id="dev-workspace-title" title={titles[view]} label="Chỉ xem" />
      {state.status === 'loading' && <HrReadStatus status="loading" message="Đang tải hồ sơ cá nhân…" />}
      {state.status === 'error' && <HrReadStatus status="error" message="Chưa tải được hồ sơ cá nhân." retry={retry} />}
      {state.status === 'ready' && view === 'dev-overview' && (
        <div className="dev-profile">
          <div className="panel dev-profile__name">
            <span><Icon name="users" size={24} /></span>
            <div><p className="muted">Hồ sơ cá nhân</p><h2>{state.data.employee.displayName}</h2></div>
          </div>
          <section className="panel" aria-label="Kỹ năng cá nhân"><h2>Kỹ năng</h2>{skills}</section>
        </div>
      )}
      {view === 'dev-overview' && <DevAllocations overview />}
      {state.status === 'ready' && view === 'dev-skills' && (
        <div className="data-panel">{skills}</div>
      )}
      {state.status === 'ready' && view === 'dev-work' && state.data.workContext.status === 'unavailable' && (
        <div className="empty-state dev-work-empty">
          <span className="project-count__icon"><Icon name="tasks" size={22} /></span>
          <div><h2>Chưa có ngữ cảnh công việc</h2><p className="muted">Tài khoản hiện có thể xem hồ sơ cá nhân và kỹ năng.</p></div>
        </div>
      )}
    </section>
  )
}
