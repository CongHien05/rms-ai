import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Button, IconButton } from './Button'

export function Modal({
  open,
  title,
  onClose,
  wide = false,
  footer,
  children,
}: {
  open: boolean
  title: string
  onClose: () => void
  wide?: boolean
  footer?: ReactNode
  children: ReactNode
}) {
  const titleId = useId()
  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="ui-backdrop" onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      <div className={`ui-modal ${wide ? 'ui-modal--wide' : ''}`.trim()} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="ui-modal__header">
          <h2 id={titleId} className="ui-modal__title">{title}</h2>
          <IconButton icon="x" label="Đóng hộp thoại" size="sm" onClick={onClose} />
        </div>
        <div className="ui-modal__body">{children}</div>
        {footer && <div className="ui-modal__footer">{footer}</div>}
      </div>
    </div>
  )
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  tone = 'primary',
  pending = false,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  description: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'primary' | 'danger-solid'
  pending?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={pending ? () => undefined : onCancel}
      footer={
        <>
          <Button variant="secondary" disabled={pending} onClick={onCancel}>{cancelLabel}</Button>
          <Button variant={tone} loading={pending} onClick={onConfirm}>{confirmLabel}</Button>
        </>
      }
    >
      <div style={{ display: 'grid', gap: 10 }}>{description}</div>
    </Modal>
  )
}

export function Drawer({
  open,
  title,
  subtitle,
  onClose,
  narrow = false,
  children,
}: {
  open: boolean
  title: string
  subtitle?: string
  onClose: () => void
  narrow?: boolean
  children: ReactNode
}) {
  const titleId = useId()
  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div className="ui-drawer-backdrop" onClick={event => { if (event.target === event.currentTarget) onClose() }}>
      <aside className={`ui-drawer ${narrow ? 'ui-drawer--narrow' : ''}`.trim()} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className="ui-drawer__header">
          <div>
            <h2 id={titleId} className="ui-modal__title">{title}</h2>
            {subtitle && <p className="ui-card__subtitle">{subtitle}</p>}
          </div>
          <IconButton icon="x" label="Đóng ngăn chi tiết" size="sm" onClick={onClose} />
        </div>
        <div className="ui-drawer__body">{children}</div>
      </aside>
    </div>
  )
}

export function Dropdown({
  triggerLabel,
  items,
}: {
  triggerLabel: string
  items: readonly { id: string; label: string; active?: boolean; onSelect: () => void }[]
}) {
  const [open, setOpen] = useState(false)
  const container = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onDocClick(event: MouseEvent) {
      if (container.current && !container.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [open])

  return (
    <div className="ui-dropdown" ref={container}>
      <Button variant="secondary" size="sm" iconRight="chevronDown" aria-expanded={open} onClick={() => setOpen(v => !v)}>
        {triggerLabel}
      </Button>
      {open && (
        <div className="ui-dropdown__menu" role="menu">
          {items.map(item => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              className="ui-dropdown__item"
              onClick={() => {
                item.onSelect()
                setOpen(false)
              }}
            >
              <span>{item.label}</span>
              {item.active && <span>✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
