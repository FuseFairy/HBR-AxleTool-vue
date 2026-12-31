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

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <teleport to="body">
    <transition name="modal" appear>
      <div
        v-if="open"
        class="fixed inset-0 z-[1200] flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-4"
        @click="requestClose"
      >
        <div
          class="modal-panel flex w-full flex-col overflow-hidden rounded-t-2xl border border-white/12 bg-[#141317] text-white shadow-2xl sm:rounded-2xl"
          :class="[maxWidth, fullHeight ? 'h-[92dvh] sm:max-h-[92dvh]' : 'max-h-[90dvh]']"
          @click.stop
        >
          <div
            v-if="title || $slots.header"
            class="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5"
          >
            <slot name="header">
              <h2 class="truncate font-serif text-base font-bold tracking-wide text-purple-100 sm:text-lg">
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
              <span class="i-lucide-x text-lg" />
            </button>
          </div>
          <div class="min-h-0 flex-1 overflow-y-auto">
            <slot />
          </div>
          <div v-if="$slots.footer" class="shrink-0 border-t border-white/10 px-4 py-3 sm:px-5">
            <slot name="footer" />
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>
