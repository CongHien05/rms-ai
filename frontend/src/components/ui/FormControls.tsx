import { useId, type InputHTMLAttributes, type ReactNode, type Ref, type SelectHTMLAttributes } from 'react'
import { Icon } from './Icon'

export function Field({
  label,
  htmlFor,
  hint,
  error,
  rightLabel,
  children,
}: {
  label: string
  htmlFor?: string
  hint?: string
  error?: string
  rightLabel?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="ui-field">
      <div className="ui-field__label">
        <label htmlFor={htmlFor}>{label}</label>
        {rightLabel}
      </div>
      {children}
      {hint && !error && <p className="ui-field__hint">{hint}</p>}
      {error && <p className="ui-field__error" role="alert">{error}</p>}
    </div>
  )
}

export function Input({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`ui-input ${className}`.trim()} {...props} />
}

export function Select({
  className = '',
  children,
  ref,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { ref?: Ref<HTMLSelectElement> }) {
  return <select ref={ref} className={`ui-select ${className}`.trim()} {...props}>{children}</select>
}

export function SearchInput({
  value,
  onChangeValue,
  placeholder = 'Tìm kiếm…',
  ariaLabel,
  className = '',
}: {
  value: string
  onChangeValue: (value: string) => void
  placeholder?: string
  ariaLabel: string
  className?: string
}) {
  const id = useId()
  return (
    <div className={`ui-input-wrap ui-input-wrap--has-left ${className}`.trim()}>
      <label htmlFor={id} className="visually-hidden">{ariaLabel}</label>
      <span className="ui-input-wrap__icon-left"><Icon name="search" size={16} /></span>
      <input
        id={id}
        type="search"
        className="ui-input"
        value={value}
        placeholder={placeholder}
        onChange={event => onChangeValue(event.target.value)}
      />
    </div>
  )
}

export function DatePicker({ className = '', ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>) {
  return <input type="date" className={`ui-input ${className}`.trim()} {...props} />
}
