<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useScrollLock } from '@/composables/useScrollLock'

const props = defineProps({
  title: { type: String, default: '' },
  maxWidth: { type: String, default: 'max-w-2xl' },
  fullHeight: { type: Boolean, default: false },
  dismissible: { type: Boolean, default: true },
})

const emit = defineEmits(['close'])

const isVisible = ref(true)
useScrollLock(isVisible)

function requestClose() {
  if (!props.dismissible || !isVisible.value) return
  isVisible.value = false
}

function onKeydown(e) {
  if (e.key === 'Escape') requestClose()
}

defineExpose({ close: requestClose })

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <teleport to="body">
    <transition name="modal" appear @after-leave="emit('close')">
      <div
        v-if="isVisible"
        class="fixed inset-0 z-[1200] flex items-end justify-center overscroll-none bg-black/65 p-0 backdrop-blur-md sm:items-center sm:p-5"
        @click="requestClose"
        @touchmove.self.prevent
      >
        <div
          class="modal-panel flex w-full flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#14161f] text-zinc-100 shadow-[0_28px_80px_rgba(0,0,0,0.7)] sm:rounded-2xl"
          :class="[maxWidth, fullHeight ? 'h-[92dvh] sm:max-h-[92dvh]' : 'max-h-[90dvh]']"
          @click.stop
        >
          <div class="flex justify-center pt-2.5 sm:hidden">
            <span class="h-1 w-10 rounded-full bg-white/18" />
          </div>

          <div
            v-if="title || $slots.header"
            class="flex shrink-0 items-center justify-between gap-3 border-b border-white/8 px-4 py-3 sm:px-5"
          >
            <slot name="header">
              <h2 class="truncate text-base font-semibold tracking-tight text-zinc-100">
                {{ title }}
              </h2>
            </slot>
            <button
              type="button"
              class="icon-btn shrink-0"
              aria-label="Close"
              :disabled="!dismissible"
              @click="requestClose"
            >
              <span class="i-lucide-x text-base" />
            </button>
          </div>

          <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <slot />
          </div>

          <div v-if="$slots.footer" class="shrink-0 border-t border-white/8 px-4 py-3 sm:px-5">
            <slot name="footer" />
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>
