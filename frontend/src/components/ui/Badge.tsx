import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export type BadgeTone = 'neutral' | 'primary' | 'info' | 'success' | 'warning' | 'danger'

export function Badge({
  tone = 'neutral',
  icon,
  dot = false,
  children,
  className = '',
}: {
  tone?: BadgeTone
  icon?: IconName
  dot?: boolean
  children: ReactNode
  className?: string
}) {
  return (
    <span className={`ui-badge ui-badge--${tone} ${className}`.trim()}>
      {dot && <span className="ui-badge__dot" aria-hidden="true" />}
      {icon && <Icon name={icon} size={12} />}
      <span>{children}</span>
    </span>
  )
}

export function StatusBadge({
  tone = 'neutral',
  label,
  icon,
  className = '',
}: {
  tone?: BadgeTone
  label: string
  icon?: IconName
  className?: string
}) {
  return <Badge tone={tone} icon={icon} dot={!icon} className={className}>{label}</Badge>
}
