import type { FormEvent, ReactNode } from 'react'
import { PageHeading } from '../layout/PageHeading'
import { BrandMark } from '../layout/Icon'
import './login.css'

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-shell">
      <header className="auth-identity">
        <div className="auth-identity__copy">
          <div className="brand">
            <BrandMark />
            <strong>RMS-AI</strong>
          </div>
          <p>Quản lý rủi&nbsp;ro, tiến&nbsp;độ và nguồn&nbsp;lực dự&nbsp;án</p>
        </div>
        <div className="auth-motif" aria-hidden="true"><i /><i /><i /></div>
      </header>
      <main className="auth-layout">{children}</main>
    </div>
  )
}

export function LoginView({ pending, message, onLogin }: {
  pending: boolean
  message?: string
  onLogin: (email: string, password: string) => void
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const password = form.elements.namedItem('password') as HTMLInputElement
    const credential = String(fields.get('password') ?? '')
    password.value = ''
    onLogin(String(fields.get('email') ?? ''), credential)
  }

  return (
    <AuthLayout>
      <section className="auth-panel" aria-labelledby="login-title">
        <PageHeading id="login-title" title="Đăng nhập" description="Sử dụng tài khoản đã được cấp để vào không gian làm việc RMS-AI." />
        <form className="auth-form" onSubmit={submit}>
          <label>Email<input name="email" type="email" autoComplete="username" maxLength={254} required /></label>
          <label>Mật khẩu<input name="password" type="password" autoComplete="current-password" required /></label>
          {message && <p className="field-error" role="alert">{message}</p>}
          <button className="button button--primary" disabled={pending} type="submit">
            {pending ? 'Đang xác thực…' : 'Đăng nhập'}
          </button>
        </form>
      </section>
    </AuthLayout>
  )
}
