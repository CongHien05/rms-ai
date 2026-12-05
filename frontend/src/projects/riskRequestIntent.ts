import { session } from '../auth/session.ts'

const prefix = 'rms-risk-pending:'

function storageKey(projectId: string) {
  const auth = session.getState()
  return auth.status === 'active' ? `${prefix}${auth.account.accountId}:${projectId}` : null
}

export function pendingRiskKey(projectId: string) {
  const key = storageKey(projectId)
  try { return key ? sessionStorage.getItem(key) : null } catch { return null }
}

export function storeRiskKey(projectId: string, value: string | null) {
  const key = storageKey(projectId)
  if (!key) return
  try {
    if (value) sessionStorage.setItem(key, value)
    else sessionStorage.removeItem(key)
  } catch { /* The in-memory key still protects retries when storage is unavailable. */ }
}

session.subscribe(() => {
  const status = session.getState().status
  if (status !== 'signing-out' && status !== 'anonymous') return
  try {
    for (let index = sessionStorage.length - 1; index >= 0; index--) {
      const key = sessionStorage.key(index)
      if (key?.startsWith(prefix)) sessionStorage.removeItem(key)
    }
  } catch { /* Storage may be disabled. */ }
})
