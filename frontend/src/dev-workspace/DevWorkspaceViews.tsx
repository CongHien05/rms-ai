import { Avatar, Badge, Button, Card, CardBody, CardHeader } from '../components/ui'
import { HrReadStatus } from '../hr-workspace/HrReadStatus'
import { useHrData } from '../hr-workspace/useHrData'
import { PageHeading } from '../layout/PageHeading'
import { DevAllocations } from './DevAllocations'
import { DevTasks } from './DevTasks'
import { devProfilePath, readDevProfile } from './dev-profile'

const titles = {
  'dev-overview': 'Tổng quan cá nhân',
  'dev-skills': 'Kỹ năng của tôi',
  'dev-work': 'Công việc của tôi',
  'dev-allocations': 'Phân bổ của tôi',
} as const

export function DevWorkspaceView({
  view,
  onNavigate,
}: {
  view: keyof typeof titles
  onNavigate?: (next: keyof typeof titles) => void
}) {
  if (view === 'dev-work') {
    return (
      <section aria-labelledby="dev-workspace-title" className="dev-workspace-stack">
        <PageHeading
          id="dev-workspace-title"
          title={titles[view]}
          description="Theo dõi các công việc được giao và cập nhật trạng thái theo quy trình hiện hành."
        />
        <DevTasks />
      </section>
    )
  }

  if (view === 'dev-allocations') {
    return (
      <section aria-labelledby="dev-workspace-title" className="dev-workspace-stack">
        <PageHeading
          id="dev-workspace-title"
          title={titles[view]}
          description="Quỹ giờ khai báo, giờ đã phân bổ và chi tiết các dự án theo từng tuần."
          label="Chỉ xem"
        />
        <DevAllocations />
      </section>
    )
  }

  return <DevProfileView view={view} onNavigate={onNavigate} />
}

function DevProfileView({
  view,
  onNavigate,
}: {
  view: 'dev-overview' | 'dev-skills'
  onNavigate?: (next: keyof typeof titles) => void
}) {
  const { state, retry } = useHrData(devProfilePath, readDevProfile)

  const skillsContent =
    state.status === 'ready' &&
    (state.data.skills.length ? (
      <div className="hr-skill-pills">
        {state.data.skills.map(skill => (
          <Badge key={skill.id} tone="primary" icon="skill">
            {skill.name}
          </Badge>
        ))}
      </div>
    ) : (
      <p className="muted">Chưa có dữ liệu kỹ năng.</p>
    ))

  return (
    <section aria-labelledby="dev-workspace-title" className="dev-workspace-stack">
      <PageHeading
        id="dev-workspace-title"
        title={titles[view]}
        description={
          view === 'dev-overview'
            ? 'Thông tin hồ sơ nhân sự, quỹ giờ tuần hiện tại và các công việc được giao.'
            : 'Danh sách kỹ năng chuyên môn gắn với hồ sơ cá nhân của bạn.'
        }
        label="Chỉ xem"
        actions={
          view === 'dev-overview' && onNavigate ? (
            <div className="action-group">
              <Button variant="secondary" size="sm" onClick={() => onNavigate('dev-allocations')}>
                Phân bổ của tôi
              </Button>
              <Button variant="primary" size="sm" onClick={() => onNavigate('dev-work')}>
                Công việc của tôi
              </Button>
            </div>
          ) : undefined
        }
      />

      {state.status === 'loading' && <HrReadStatus status="loading" message="Đang tải hồ sơ cá nhân…" />}
      {state.status === 'error' && (
        <HrReadStatus status="error" message="Chưa tải được hồ sơ cá nhân." retry={retry} />
      )}

      {state.status === 'ready' && view === 'dev-overview' && (
        <div className="dev-overview-top">
          <Card>
            <CardBody>
              <div className="dev-profile-card">
                <Avatar name={state.data.employee.displayName} size="lg" />
                <div>
                  <p className="muted" style={{ fontSize: 12 }}>
                    Hồ sơ nhân sự liên kết
                  </p>
                  <h2 style={{ fontSize: 'var(--text-xl)' }}>{state.data.employee.displayName}</h2>
                  <div className="action-group" style={{ marginTop: 8 }}>
                    <Badge tone="info">Nhà phát triển (DEV)</Badge>
                    <Badge tone="neutral">{state.data.skills.length} kỹ năng</Badge>
                  </div>
                </div>
              </div>
            </CardBody>
          </Card>

          <Card ariaLabel="Kỹ năng cá nhân">
            <CardHeader
              title="Kỹ năng cá nhân"
              actions={
                onNavigate && (
                  <Button variant="quiet" size="sm" onClick={() => onNavigate('dev-skills')}>
                    Xem tất cả
                  </Button>
                )
              }
            />
            <CardBody>{skillsContent}</CardBody>
          </Card>
        </div>
      )}

      {view === 'dev-overview' && (
        <>
          <DevAllocations overview onOpenFull={() => onNavigate?.('dev-allocations')} />
          <DevTasks compact onOpenFull={() => onNavigate?.('dev-work')} />
        </>
      )}

      {state.status === 'ready' && view === 'dev-skills' && (
        <Card>
          <CardHeader title="Kỹ năng chuyên môn" subtitle={`${state.data.skills.length} kỹ năng đã gắn`} />
          <CardBody>{skillsContent}</CardBody>
        </Card>
      )}
    </section>
  )
}
