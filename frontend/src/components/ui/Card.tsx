import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export function Card({
  children,
  className = '',
  as: Tag = 'section',
  ariaLabel,
  ariaLabelledBy,
}: {
  children: ReactNode
  className?: string
  as?: 'section' | 'div' | 'article'
  ariaLabel?: string
  ariaLabelledBy?: string
}) {
  return (
    <Tag className={`ui-card ${className}`.trim()} aria-label={ariaLabel} aria-labelledby={ariaLabelledBy}>
      {children}
    </Tag>
  )
}

export function CardHeader({
  title,
  subtitle,
  titleId,
  actions,
}: {
  title: ReactNode
  subtitle?: ReactNode
  titleId?: string
  actions?: ReactNode
}) {
  return (
    <div className="ui-card__header">
      <div>
        <h2 id={titleId} className="ui-card__title">{title}</h2>
        {subtitle && <p className="ui-card__subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="action-group">{actions}</div>}
    </div>
  )
}

export function CardBody({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`ui-card__body ${className}`.trim()}>{children}</div>
}

export type KpiTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'info'

export function KpiCard({
  label,
  value,
  meta,
  icon,
  tone = 'neutral',
}: {
  label: string
  value: ReactNode
  meta?: ReactNode
  icon?: IconName
  tone?: KpiTone
}) {
  return (
    <div className="ui-kpi" data-tone={tone}>
      <div className="ui-kpi__top">
        <span className="ui-kpi__label">{label}</span>
        {icon && <span className="ui-kpi__icon"><Icon name={icon} size={16} /></span>}
      </div>
      <div className="ui-kpi__value">{value}</div>
      {meta && <div className="ui-kpi__meta">{meta}</div>}
    </div>
  )
}
