import { useCallback, useState, type ReactNode } from 'react'
import { IconButton } from './Button'
import { ToastContext, type ToastItem, type ToastTone } from './useToast'

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  const dismiss = useCallback((id: string) => {
    setToasts(current => current.filter(item => item.id !== id))
  }, [])

  const push = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = crypto.randomUUID()
    setToasts(current => [...current.slice(-3), { id, message, tone }])
    setTimeout(() => dismiss(id), 4500)
  }, [dismiss])

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      {toasts.length > 0 && (
        <div className="ui-toast-stack" aria-live="polite" aria-label="Thông báo hệ thống">
          {toasts.map(item => (
            <div key={item.id} className="ui-toast" data-tone={item.tone} role="status">
              <span>{item.message}</span>
              <IconButton icon="x" label="Đóng thông báo" size="sm" onClick={() => dismiss(item.id)} />
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  )
}
