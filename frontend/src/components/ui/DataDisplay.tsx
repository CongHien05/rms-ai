import { Fragment, type ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export function DataTable({
  ariaLabel,
  ariaDescribedBy,
  children,
  className = '',
  stickyHeader = false,
}: {
  ariaLabel?: string
  ariaDescribedBy?: string
  children: ReactNode
  className?: string
  stickyHeader?: boolean
}) {
  return (
    <div className={`ui-table-scroll ${stickyHeader ? 'ui-table-scroll--sticky' : ''}`.trim()}>
      <table className={`ui-table ${className}`.trim()} aria-label={ariaLabel} aria-describedby={ariaDescribedBy}>
        {children}
      </table>
    </div>
  )
}

export function Tabs<T extends string>({
  items,
  active,
  onSelect,
  ariaLabel,
}: {
  items: readonly { id: T; label: string; icon?: IconName }[]
  active: T
  onSelect: (id: T) => void
  ariaLabel: string
}) {
  return (
    <div className="ui-tabs" role="tablist" aria-label={ariaLabel}>
      {items.map(item => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={item.id === active}
          className="ui-tab"
          onClick={() => onSelect(item.id)}
        >
          {item.icon && <Icon name={item.icon} size={15} />}
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  )
}

export type BreadcrumbItem = {
  label: string
  onClick?: () => void
}

export function Breadcrumb({ items }: { items: readonly BreadcrumbItem[] }) {
  return (
    <nav className="app-breadcrumb" aria-label="Vị trí hiện tại">
      {items.map((item, index) => {
        const last = index === items.length - 1
        return (
          <Fragment key={`${item.label}-${index}`}>
            {index > 0 && <Icon name="chevron" size={14} />}
            {item.onClick && !last ? (
              <button type="button" className="breadcrumb-link" onClick={item.onClick}>{item.label}</button>
            ) : (
              <span className={last ? 'app-breadcrumb__current' : 'app-breadcrumb__item'} title={item.label}>
                {item.label}
              </span>
            )}
          </Fragment>
        )
      })}
    </nav>
  )
}
