import { readonly, ref } from 'vue'

const toasts = ref([])
let nextId = 1

export function useToast() {
  function show(message, { type = 'info', duration = 2200 } = {}) {
    const id = nextId++
    toasts.value.push({ id, message, type })
    if (toasts.value.length > 4) {
      toasts.value.shift()
    }
    setTimeout(() => dismiss(id), duration)
  }

  function dismiss(id) {
    const idx = toasts.value.findIndex((t) => t.id === id)
    if (idx >= 0) toasts.value.splice(idx, 1)
  }

  return {
    toasts: readonly(toasts),
    show,
    success: (msg, duration = 1800) => show(msg, { type: 'success', duration }),
    error: (msg, duration = 3200) => show(msg, { type: 'error', duration }),
    info: (msg, duration = 2200) => show(msg, { type: 'info', duration }),
    dismiss,
  }
}
