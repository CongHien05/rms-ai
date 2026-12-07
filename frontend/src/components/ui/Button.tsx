import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'quiet' | 'danger' | 'danger-solid'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  iconLeft?: IconName
  iconRight?: IconName
  children: ReactNode
}

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  iconLeft,
  iconRight,
  disabled,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  const classes = [
    'ui-btn',
    `ui-btn--${variant}`,
    size !== 'md' ? `ui-btn--${size}` : '',
    className,
  ].filter(Boolean).join(' ')

  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {iconLeft && <Icon name={iconLeft} size={size === 'sm' ? 15 : 16} />}
      <span>{children}</span>
      {iconRight && <Icon name={iconRight} size={size === 'sm' ? 15 : 16} />}
    </button>
  )
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName
  label: string
  variant?: ButtonVariant
  size?: 'sm' | 'md'
  tooltip?: string
}

export function IconButton({
  icon,
  label,
  variant = 'ghost',
  size = 'md',
  tooltip,
  className = '',
  type = 'button',
  ...rest
}: IconButtonProps) {
  const classes = [
    'ui-btn',
    'ui-btn--icon',
    `ui-btn--${variant}`,
    size === 'sm' ? 'ui-btn--sm' : '',
    className,
  ].filter(Boolean).join(' ')

  const button = (
    <button type={type} className={classes} aria-label={label} title={tooltip ?? label} {...rest}>
      <Icon name={icon} size={size === 'sm' ? 15 : 17} />
    </button>
  )

  if (!tooltip) return button
  return (
    <span className="ui-tooltip-wrap">
      {button}
      <span className="ui-tooltip" role="tooltip">{tooltip}</span>
    </span>
  )
}
