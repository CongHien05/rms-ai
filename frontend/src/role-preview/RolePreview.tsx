import { Badge, BrandMark } from '../components/ui'
import type { PrototypeRole } from '../layout/AppShell'
import { PageHeading } from '../layout/PageHeading'

type RolePreviewProps = {
  onSelectRole: (role: PrototypeRole) => void
}

const roleOptions: readonly { role: PrototypeRole; title: string; description: string }[] = [
  { role: 'PM', title: 'Quản lý dự án', description: 'Theo dõi dự án, xem rủi ro và cân nhắc phương án nhân sự.' },
  { role: 'HR', title: 'Nhân sự', description: 'Xem kỹ năng và số giờ còn trống theo tuần của từng người.' },
  { role: 'DEV', title: 'Nhà phát triển', description: 'Xem kỹ năng và công việc của mình khi có dữ liệu.' },
]

export function RolePreview({ onSelectRole }: RolePreviewProps) {
  return (
    <div className="role-preview">
      <header className="role-preview__topbar">
        <div className="role-preview__bar-content">
          <p className="brand">
            <BrandMark />
            <strong>RMS-AI</strong>
          </p>
          <Badge tone="neutral">Bản mẫu nội bộ</Badge>
        </div>
      </header>

      <main className="role-preview__layout">
        <PageHeading
          id="role-options-title"
          title="Chọn vai trò"
          description="Mở chế độ xem theo vai trò để trải nghiệm RMS-AI."
        />

        <section className="role-preview__options" aria-labelledby="role-options-title">
          {roleOptions.map(option => (
            <button type="button" className="role-option" onClick={() => onSelectRole(option.role)} key={option.role}>
              <Badge tone="primary">{option.role}</Badge>
              <strong>{option.title}</strong>
              <span className="role-option__description">{option.description}</span>
              <span className="role-option__action" aria-hidden="true">Mở không gian làm việc →</span>
            </button>
          ))}
        </section>
        <p className="workspace-footnote" style={{ marginTop: 16 }}>
          Chế độ xem theo vai trò dành cho việc rà soát giao diện.
        </p>
      </main>
    </div>
  )
}
