import type { ReactNode } from 'react'
import { Button } from './Button'
import { Icon, type IconName } from './Icon'

export function ProgressBar({
  value,
  max = 100,
  label,
  tone = 'primary',
}: {
  value: number
  max?: number
  label: string
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'info'
}) {
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100
  const safeVal = Number.isFinite(value) && value >= 0 ? Math.min(safeMax, value) : 0
  const pct = Math.round((safeVal / safeMax) * 100)
  return (
    <div className="ui-progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={safeMax} aria-valuenow={safeVal}>
      <div className="ui-progress__track">
        <div className="ui-progress__fill" data-tone={tone} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

export function Skeleton({ height = 16, width = '100%' }: { height?: number; width?: string }) {
  return <span className="ui-skeleton" style={{ height, width }} aria-hidden="true" />
}

export function EmptyState({
  icon = 'folder',
  title,
  description,
  action,
}: {
  icon?: IconName
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="ui-empty">
      <span className="ui-empty__icon"><Icon name={icon} size={20} /></span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      {action && <div className="action-group">{action}</div>}
    </div>
  )
}

export function ErrorState({
  message,
  onRetry,
  retryLabel = 'Thử lại',
}: {
  message: string
  onRetry?: () => void
  retryLabel?: string
}) {
  return (
    <div className="ui-alert ui-alert--error" role="alert">
      <div className="action-group">
        <Icon name="alert" size={18} />
        <span>{message}</span>
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" iconLeft="reload" onClick={onRetry}>
          {retryLabel}
        </Button>
      )}
    </div>
  )
}

export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  return (
    <span className="ui-tooltip-wrap">
      {children}
      <span className="ui-tooltip" role="tooltip">{text}</span>
    </span>
  )
}
