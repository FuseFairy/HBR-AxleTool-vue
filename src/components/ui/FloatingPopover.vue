<script setup>
import { nextTick, onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps({
  open: { type: Boolean, required: true },
  anchorEl: { type: Object, default: null },
  width: { type: Number, default: 280 },
  align: { type: String, default: 'left' }, // 'left' | 'right'
})

const emit = defineEmits(['close'])

const panelEl = ref(null)
const posStyle = ref({})

function updatePosition() {
  const anchor = props.anchorEl
  if (!anchor) return
  const rect = anchor.getBoundingClientRect()
  const vw = window.innerWidth
  const vh = window.innerHeight
  const pad = 10
  const panelW = Math.min(props.width, vw - pad * 2)
  const panelH = panelEl.value?.offsetHeight || 280

  let left = props.align === 'right' ? rect.right - panelW : rect.left
  left = Math.max(pad, Math.min(left, vw - panelW - pad))

  const spaceBelow = vh - rect.bottom - pad
  const spaceAbove = rect.top - pad
  const openUp = spaceBelow < panelH && spaceAbove > spaceBelow

  const top = openUp ? Math.max(pad, rect.top - panelH - 6) : Math.min(vh - panelH - pad, rect.bottom + 6)

  posStyle.value = {
    position: 'fixed',
    left: `${Math.round(left)}px`,
    top: `${Math.round(top)}px`,
    width: `${Math.round(panelW)}px`,
  }
}

function onDocPointerDown(e) {
  if (!props.open) return
  if (panelEl.value?.contains(e.target)) return
  if (props.anchorEl?.contains(e.target)) return
  emit('close')
}

function onKeydown(e) {
  if (e.key === 'Escape' && props.open) {
    e.stopImmediatePropagation()
    emit('close')
  }
}

function onWindowChange() {
  if (props.open) updatePosition()
}

function bindListeners() {
  document.addEventListener('pointerdown', onDocPointerDown)
  window.addEventListener('keydown', onKeydown, true)
  window.addEventListener('resize', onWindowChange, { passive: true })
  window.addEventListener('scroll', onWindowChange, { passive: true, capture: true })
}

function unbindListeners() {
  document.removeEventListener('pointerdown', onDocPointerDown)
  window.removeEventListener('keydown', onKeydown, true)
  window.removeEventListener('resize', onWindowChange)
  window.removeEventListener('scroll', onWindowChange, { capture: true })
}

watch(
  () => props.open,
  async (val) => {
    if (val) {
      updatePosition()
      bindListeners()
      await nextTick()
      updatePosition()
    } else {
      unbindListeners()
    }
  },
  { immediate: true },
)

onBeforeUnmount(unbindListeners)
</script>

<template>
  <teleport to="body">
    <transition name="pop">
      <div
        v-if="open"
        ref="panelEl"
        :style="posStyle"
        class="z-[1250] overflow-hidden rounded-2xl border border-white/12 bg-[#161822] text-zinc-100 shadow-[0_24px_64px_rgba(0,0,0,0.78)]"
        @pointerdown.stop
        @click.stop
      >
        <slot />
      </div>
    </transition>
  </teleport>
</template>
