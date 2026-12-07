const avatarPalettes = [
  { bg: '#EEF2FF', text: '#3730A3' },
  { bg: '#ECFDF5', text: '#065F46' },
  { bg: '#EFF6FF', text: '#1E40AF' },
  { bg: '#FEF3C7', text: '#92400E' },
  { bg: '#F3E8FF', text: '#6B21A8' },
  { bg: '#FFE4E6', text: '#9F1239' },
] as const

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase()
}

function paletteFor(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0
  }
  return avatarPalettes[hash % avatarPalettes.length]
}

export function Avatar({
  name,
  size = 'md',
  className = '',
}: {
  name: string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const palette = paletteFor(name)
  return (
    <span
      className={`ui-avatar ui-avatar--${size} ${className}`.trim()}
      style={{ backgroundColor: palette.bg, color: palette.text }}
      title={name}
      aria-hidden="true"
    >
      {initialsFor(name)}
    </span>
  )
}

export function AvatarGroup({ names, max = 4 }: { names: readonly string[]; max?: number }) {
  const visible = names.slice(0, max)
  const extra = names.length - visible.length
  return (
    <span className="ui-avatar-group">
      {visible.map(name => <Avatar key={name} name={name} size="sm" />)}
      {extra > 0 && (
        <span className="ui-avatar ui-avatar--sm" style={{ backgroundColor: '#F1F5F9', color: '#475569' }}>
          +{extra}
        </span>
      )}
    </span>
  )
}
