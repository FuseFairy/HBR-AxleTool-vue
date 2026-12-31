<script setup>
import { onBeforeUnmount, onMounted } from 'vue'

const props = defineProps({
  open: { type: Boolean, default: true },
  title: { type: String, default: '' },
  maxWidth: { type: String, default: 'max-w-2xl' },
  fullHeight: { type: Boolean, default: false },
  dismissible: { type: Boolean, default: true },
})

const emit = defineEmits(['close'])

function requestClose() {
  if (props.dismissible) emit('close')
}

function onKeydown(e) {
  if (e.key === 'Escape') requestClose()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <teleport to="body">
    <transition name="modal" appear>
      <div
        v-if="open"
        class="fixed inset-0 z-[1200] flex items-end justify-center bg-black/55 p-0 backdrop-blur-sm sm:items-center sm:p-5"
        @click="requestClose"
      >
        <div
          class="modal-panel flex w-full flex-col overflow-hidden rounded-t-2xl border border-white/[0.08] bg-[#1a1c22] text-[#e6e7eb] shadow-[0_24px_64px_rgba(0,0,0,0.6)] sm:rounded-2xl"
          :class="[maxWidth, fullHeight ? 'h-[92dvh] sm:max-h-[92dvh]' : 'max-h-[90dvh]']"
          @click.stop
        >
          <div class="flex justify-center pt-2 sm:hidden">
            <span class="h-1 w-9 rounded-full bg-white/15" />
          </div>

          <div
            v-if="title || $slots.header"
            class="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3 sm:px-5"
          >
            <slot name="header">
              <h2 class="truncate text-base font-medium text-[#e6e7eb]">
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

          <div class="min-h-0 flex-1 overflow-y-auto">
            <slot />
          </div>

          <div v-if="$slots.footer" class="shrink-0 border-t border-white/[0.06] px-4 py-3 sm:px-5">
            <slot name="footer" />
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>
