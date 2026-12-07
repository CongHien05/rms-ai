import { createContext, useContext } from 'react'

export type ToastTone = 'success' | 'error' | 'warning' | 'info'
export type ToastItem = { id: string; message: string; tone: ToastTone }
export type ToastContextValue = { push: (message: string, tone?: ToastTone) => void }

export const ToastContext = createContext<ToastContextValue>({ push: () => undefined })

export function useToast() {
  return useContext(ToastContext)
}
