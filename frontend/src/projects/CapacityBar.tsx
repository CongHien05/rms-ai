export function CapacityBar({ total, value, label }: { total: number; value: number; label: string }) {
  if (!Number.isFinite(total) || total <= 0 || !Number.isFinite(value) || value < 0) return null
  return <progress className="capacity-bar" aria-label={label} max={total} value={Math.min(total, value)} />
}
