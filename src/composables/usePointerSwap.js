import { onBeforeUnmount, ref } from 'vue'

function preventTouchScroll(e) {
  if (e.cancelable) e.preventDefault()
}

/**
 * Unified mouse + touch Pointer Events drag-to-swap helper.
 * Draggable handles must declare CSS `touch-action: none` (`touch-none`),
 * and a non-passive `touchmove` guard prevents Safari/WebKit page rubber-banding
 * during an active drag while leaving the rest of the page freely scrollable.
 */
export function usePointerSwap({ groupAttr, onSwap }) {
  const draggingKey = ref(null)
  const overKey = ref(null)
  const suppressNextClick = ref(false)

  let ghostEl = null
  let suppressTimer = null
  let activePointerId = null
  let originX = 0
  let originY = 0
  let ghostStartX = 0
  let ghostStartY = 0
  let pendingKey = null
  let pendingEl = null
  let isDragging = false

  function findDropKey(clientX, clientY) {
    const hit = document.elementFromPoint(clientX, clientY)
    const targetEl = hit?.closest?.(`[${groupAttr}]`)
    const targetKey = targetEl?.getAttribute(groupAttr) ?? null
    return targetKey && targetKey !== String(draggingKey.value) ? targetKey : null
  }

  function createGhost(sourceEl) {
    const rect = sourceEl.getBoundingClientRect()
    ghostStartX = originX
    ghostStartY = originY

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
      transform: 'translate3d(0, 0, 0) scale(1.06)',
      boxShadow: '0 14px 36px rgba(0, 0, 0, 0.6)',
      transition: 'none',
      willChange: 'transform',
    })
    document.body.appendChild(clone)
    ghostEl = clone
  }

  function moveGhost(clientX, clientY) {
    if (!ghostEl) return
    ghostEl.style.transform = `translate3d(${clientX - ghostStartX}px, ${clientY - ghostStartY}px, 0) scale(1.06)`
  }

  function onPointerMove(e) {
    if (e.pointerId !== activePointerId) return

    if (!isDragging) {
      if (Math.hypot(e.clientX - originX, e.clientY - originY) < 6) return
      if (!pendingEl || pendingKey == null) return
      isDragging = true
      draggingKey.value = pendingKey
      createGhost(pendingEl)
    }

    moveGhost(e.clientX, e.clientY)
    overKey.value = findDropKey(e.clientX, e.clientY)
  }

  function onPointerUp(e) {
    if (e.pointerId !== activePointerId) return
    if (isDragging) {
      const from = draggingKey.value
      const to = overKey.value ?? findDropKey(e.clientX, e.clientY)
      suppressNextClick.value = true
      if (suppressTimer) clearTimeout(suppressTimer)
      suppressTimer = setTimeout(() => {
        suppressNextClick.value = false
        suppressTimer = null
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
    if (ghostEl) {
      ghostEl.remove()
      ghostEl = null
    }
    window.removeEventListener('pointermove', onPointerMove)
    window.removeEventListener('pointerup', onPointerUp)
    window.removeEventListener('pointercancel', onPointerCancel)
    window.removeEventListener('touchmove', preventTouchScroll)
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

    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerCancel)
    if (e.pointerType === 'touch') {
      window.addEventListener('touchmove', preventTouchScroll, { passive: false })
    }
  }

  onBeforeUnmount(() => {
    if (suppressTimer) {
      clearTimeout(suppressTimer)
      suppressTimer = null
    }
    cleanup()
  })

  return {
    draggingKey,
    overKey,
    suppressNextClick,
    handlePointerDown,
  }
}
