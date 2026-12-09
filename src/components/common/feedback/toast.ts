import { useSyncExternalStore } from 'react'

export type ToastTone = 'success' | 'info' | 'warning' | 'error'

export interface ToastItem {
  id: number
  tone: ToastTone
  text: string
}

const MAX_VISIBLE = 3

let items: ToastItem[] = []
let nextId = 1
const listeners = new Set<() => void>()

const emit = () => listeners.forEach((l) => l())

function show(tone: ToastTone, text: string) {
  items = [...items.slice(-(MAX_VISIBLE - 1)), { id: nextId++, tone, text }]
  emit()
}

export function dismissToast(id: number) {
  items = items.filter((t) => t.id !== id)
  emit()
}

/** Short messages that say what just happened. Callable from anywhere, no provider needed. */
export const toast = {
  success: (text: string) => show('success', text),
  info: (text: string) => show('info', text),
  warning: (text: string) => show('warning', text),
  error: (text: string) => show('error', text),
}

export const useToasts = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => items,
  )
