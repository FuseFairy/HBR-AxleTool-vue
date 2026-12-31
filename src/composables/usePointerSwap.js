import { onBeforeUnmount, ref } from 'vue'

/**
 * Unified mouse + touch Pointer Events drag-to-swap helper.
 * - Mouse: activates after moving 6px (prevents native image drag).
 * - Touch: activates after a 200ms hold so normal vertical scrolling works naturally.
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

  function findDropKey(clientX, clientY) {
    const hit = document.elementFromPoint(clientX, clientY)
    const targetEl = hit?.closest?.(`[${groupAttr}]`)
    const targetKey = targetEl?.getAttribute(groupAttr) ?? null
    return targetKey && targetKey !== String(draggingKey.value) ? targetKey : null
  }

  function createGhost(sourceEl, clientX, clientY) {
    const rect = sourceEl.getBoundingClientRect()
    offsetX = clientX - rect.left
    offsetY = clientY - rect.top

    const clone = sourceEl.cloneNode(true)
    Object.assign(clone.style, {
      position: 'fixed',
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      margin: '0',
      pointerEvents: 'none',
      zIndex: '1900',
      opacity: '0.9',
      transform: 'scale(1.06)',
      boxShadow: '0 14px 36px rgba(0, 0, 0, 0.6)',
      transition: 'none',
    })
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
        if (dist > 10) cleanup()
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

    overKey.value = findDropKey(e.clientX, e.clientY)
  }

  function onPointerUp(e) {
    if (e.pointerId !== activePointerId) return
    if (isDragging) {
      const from = draggingKey.value
      const to = overKey.value ?? findDropKey(e.clientX, e.clientY)
      suppressNextClick.value = true
      setTimeout(() => {
        suppressNextClick.value = false
      }, 80)
      if (from != null && to != null && String(from) !== String(to)) {
        onSwap(from, to)
      }
    }
    cleanup()
  }

  function onPointerCancel(e) {
    if (e.pointerId !== activePointerId) return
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
    window.removeEventListener('pointercancel', onPointerCancel)
    draggingKey.value = null
    overKey.value = null
    activePointerId = null
    pendingKey = null
    pendingEl = null
    isDragging = false
  }

  function handlePointerDown(e, key) {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    cleanup()

    const el =
      (e.currentTarget instanceof Element ? e.currentTarget : null) || e.target?.closest?.(`[${groupAttr}]`)
    if (!el) return

    if (e.pointerType === 'mouse') {
      e.preventDefault()
    }

    activePointerId = e.pointerId
    originX = e.clientX
    originY = e.clientY
    pendingKey = String(key)
    pendingEl = el

    window.addEventListener('pointermove', onPointerMove, { passive: false })
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerCancel)

    if (e.pointerType === 'touch') {
      holdTimer = setTimeout(() => {
        startDrag(originX, originY)
      }, 200)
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
