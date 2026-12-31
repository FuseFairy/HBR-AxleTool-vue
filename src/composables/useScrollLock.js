import { onBeforeUnmount, watch } from 'vue'

let lockCount = 0
let savedHtmlOverflow = ''
let savedBodyOverflow = ''
let savedBodyPaddingRight = ''

function lock() {
  if (typeof document === 'undefined') return
  if (lockCount === 0) {
    const html = document.documentElement
    const body = document.body
    savedHtmlOverflow = html.style.overflow
    savedBodyOverflow = body.style.overflow
    savedBodyPaddingRight = body.style.paddingRight

    const scrollbarWidth = window.innerWidth - html.clientWidth
    html.style.overflow = 'hidden'
    body.style.overflow = 'hidden'
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`
    }
  }
  lockCount++
}

function unlock() {
  if (typeof document === 'undefined' || lockCount <= 0) return
  lockCount--
  if (lockCount === 0) {
    document.documentElement.style.overflow = savedHtmlOverflow
    document.body.style.overflow = savedBodyOverflow
    document.body.style.paddingRight = savedBodyPaddingRight
  }
}

export function useScrollLock(isLockedRef) {
  let currentlyLocked = false

  const sync = (shouldLock) => {
    if (shouldLock && !currentlyLocked) {
      currentlyLocked = true
      lock()
    } else if (!shouldLock && currentlyLocked) {
      currentlyLocked = false
      unlock()
    }
  }

  watch(isLockedRef, sync, { immediate: true })
  onBeforeUnmount(() => sync(false))
}
