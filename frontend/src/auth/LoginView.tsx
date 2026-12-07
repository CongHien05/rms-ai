import { useState, type FormEvent, type ReactNode } from 'react'
import { BrandMark, Button, Field, Icon, IconButton, Input } from '../components/ui'
import './login.css'

const productPillars = [
  {
    icon: 'pulse' as const,
    title: 'Đánh giá rủi ro AI & XAI minh bạch',
    description: 'Ước lượng nguy cơ trễ hạn công việc D+1…D+7 và giải thích đóng góp từng yếu tố.',
  },
  {
    icon: 'users' as const,
    title: 'Hoạch định nguồn lực đa tuần',
    description: 'Theo dõi quỹ giờ khai báo, phân bổ thực tế và tỷ lệ sử dụng theo từng tuần.',
  },
  {
    icon: 'branch' as const,
    title: 'Mô phỏng What-if độc lập',
    description: 'Kiểm chứng tác động giả định trước khi PM ra quyết định chấp nhận và áp dụng.',
  },
]

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-shell">
      <section className="auth-identity" aria-label="Giới thiệu RMS-AI">
        <div className="auth-identity__top">
          <div className="brand">
            <BrandMark />
            <strong>RMS-AI</strong>
          </div>
          <h2 className="auth-identity__headline">
            Quản lý dự án, nguồn lực và rủi ro trễ hạn
          </h2>
          <p className="auth-identity__sub">
            Không gian điều hành thống nhất cho Quản lý dự án, Quản lý nguồn lực và Nhà phát triển.
          </p>
        </div>

        <div className="auth-highlights">
          {productPillars.map(item => (
            <div className="auth-highlight" key={item.title}>
              <span className="auth-highlight__icon">
                <Icon name={item.icon} size={18} />
              </span>
              <div>
                <strong>{item.title}</strong>
                <p>{item.description}</p>
              </div>
            </div>
          ))}
        </div>

        <p className="auth-identity__footer">
          RMS-AI · Resource Management &amp; Risk Intelligence Platform
        </p>
      </section>

      <main className="auth-layout">{children}</main>
    </div>
  )
}

export function LoginView({
  pending,
  message,
  onLogin,
}: {
  pending: boolean
  message?: string
  onLogin: (email: string, password: string) => void
}) {
  const [showPassword, setShowPassword] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const passwordInput = form.elements.namedItem('password') as HTMLInputElement
    const credential = String(fields.get('password') ?? '')
    passwordInput.value = ''
    onLogin(String(fields.get('email') ?? ''), credential)
  }

  return (
    <AuthLayout>
      <section className="auth-panel" aria-labelledby="login-title">
        <header className="auth-panel__header">
          <h1 id="login-title">Đăng nhập</h1>
          <p>Sử dụng tài khoản nội bộ đã được cấp để vào không gian làm việc RMS-AI.</p>
        </header>

        <form className="auth-form" onSubmit={submit}>
          <Field label="Email" htmlFor="login-email">
            <Input
              id="login-email"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="name@company.com"
              maxLength={254}
              required
              disabled={pending}
            />
          </Field>

          <Field label="Mật khẩu" htmlFor="login-password">
            <div className="ui-input-wrap">
              <Input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Nhập mật khẩu"
                required
                disabled={pending}
              />
              <span className="ui-input-wrap__action">
                <IconButton
                  icon={showPassword ? 'eyeOff' : 'eye'}
                  label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  size="sm"
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword(value => !value)}
                  disabled={pending}
                />
              </span>
            </div>
          </Field>

          {message && (
            <div className="ui-alert ui-alert--error" role="alert">
              <div className="action-group">
                <Icon name="alert" size={16} />
                <span>{message}</span>
              </div>
            </div>
          )}

          <Button
            variant="primary"
            size="lg"
            type="submit"
            loading={pending}
            className="auth-form__submit"
          >
            {pending ? 'Đang xác thực…' : 'Đăng nhập'}
          </Button>
        </form>
      </section>
    </AuthLayout>
  )
}
