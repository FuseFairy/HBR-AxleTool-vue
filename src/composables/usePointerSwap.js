import { onBeforeUnmount, ref } from 'vue'

/**
 * Unified mouse + touch Pointer Events drag-to-swap helper.
 * - Mouse: activates after moving 6px.
 * - Touch: activates after a 220ms hold so normal vertical scrolling is never hijacked.
 */
export function usePointerSwap({ groupAttr, onSwap }) {
  const draggingKey = ref(null)
  const overKey = ref(null)
  const suppressNextClick = ref(false)

  let ghostEl = null
  let holdTimer = null
  let activePointerId = null
  let originX = 0
  let originY = 0
  let offsetX = 0
  let offsetY = 0
  let pendingKey = null
  let pendingEl = null
  let isDragging = false

  function createGhost(sourceEl, clientX, clientY) {
    const rect = sourceEl.getBoundingClientRect()
    offsetX = clientX - rect.left
    offsetY = clientY - rect.top

    const clone = sourceEl.cloneNode(true)
    clone.style.position = 'fixed'
    clone.style.left = `${rect.left}px`
    clone.style.top = `${rect.top}px`
    clone.style.width = `${rect.width}px`
    clone.style.height = `${rect.height}px`
    clone.style.margin = '0'
    clone.style.pointerEvents = 'none'
    clone.style.zIndex = '1900'
    clone.style.opacity = '0.88'
    clone.style.transform = 'scale(1.06)'
    clone.style.boxShadow = '0 10px 28px rgba(0, 0, 0, 0.55)'
    document.body.appendChild(clone)
    ghostEl = clone
  }

  function startDrag(clientX, clientY) {
    if (!pendingEl || pendingKey == null) return
    isDragging = true
    draggingKey.value = pendingKey
    createGhost(pendingEl, clientX, clientY)
  }

  function onPointerMove(e) {
    if (e.pointerId !== activePointerId) return

    if (!isDragging) {
      const dist = Math.hypot(e.clientX - originX, e.clientY - originY)
      if (e.pointerType === 'touch') {
        if (dist > 10) cleanup() // User is scrolling
        return
      }
      if (dist >= 6) {
        startDrag(e.clientX, e.clientY)
      } else {
        return
      }
    }

    if (e.cancelable) e.preventDefault()

    if (ghostEl) {
      ghostEl.style.left = `${e.clientX - offsetX}px`
      ghostEl.style.top = `${e.clientY - offsetY}px`
    }

    const hit = document.elementFromPoint(e.clientX, e.clientY)
    const targetEl = hit?.closest(`[${groupAttr}]`)
    const targetKey = targetEl?.getAttribute(groupAttr) ?? null
    overKey.value = targetKey && targetKey !== String(draggingKey.value) ? targetKey : null
  }

  function onPointerUp(e) {
    if (e.pointerId !== activePointerId) return
    if (isDragging) {
      const from = draggingKey.value
      const to = overKey.value
      suppressNextClick.value = true
      setTimeout(() => {
        suppressNextClick.value = false
      }, 60)
      if (from != null && to != null && String(from) !== String(to)) {
        onSwap(from, to)
      }
    }
    cleanup()
  }

  function cleanup() {
    if (holdTimer) {
      clearTimeout(holdTimer)
      holdTimer = null
    }
    if (ghostEl) {
      ghostEl.remove()
      ghostEl = null
    }
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', onPointerUp)
    draggingKey.value = null
    overKey.value = null
    activePointerId = null
    pendingKey = null
    pendingEl = null
    isDragging = false
  }

  function handlePointerDown(e, key) {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    cleanup()

    activePointerId = e.pointerId
    originX = e.clientX
    originY = e.clientY
    pendingKey = String(key)
    pendingEl = e.currentTarget

    window.addEventListener('pointermove', onPointerMove, { passive: false })
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)

    if (e.pointerType === 'touch') {
      holdTimer = setTimeout(() => {
        startDrag(originX, originY)
      }, 220)
    }
  }

  onBeforeUnmount(cleanup)

  return {
    draggingKey,
    overKey,
    suppressNextClick,
    handlePointerDown,
  }
}
