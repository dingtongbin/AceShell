import { ref } from 'vue'

export type ToastLevel = 'success' | 'error' | 'warning' | 'info'

export interface ToastItem {
  id: number
  level: ToastLevel
  message: string
}

const toasts = ref<ToastItem[]>([])
let nextId = 1

function dismissToast(id: number) {
  const idx = toasts.value.findIndex(t => t.id === id)
  if (idx >= 0) toasts.value.splice(idx, 1)
}

function pushToast(level: ToastLevel, message: string) {
  const id = nextId++
  toasts.value.push({ id, level, message })
  const duration = level === 'error' ? 5000 : 3200
  window.setTimeout(() => dismissToast(id), duration)
}

/** Fluent MessageBar 驱动的全局轻提示(替代 naive-ui useMessage)。 */
export function useMessage() {
  return {
    success: (message: string) => pushToast('success', message),
    error: (message: string) => pushToast('error', message),
    warning: (message: string) => pushToast('warning', message),
    info: (message: string) => pushToast('info', message),
  }
}

export function useToasts() {
  return { toasts, dismissToast }
}
