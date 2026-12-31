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
        class="fixed inset-0 z-[1200] flex items-end justify-center bg-black/60 p-0 backdrop-blur-md sm:items-center sm:p-5"
        @click="requestClose"
      >
        <div
          class="modal-panel flex w-full flex-col overflow-hidden rounded-t-[24px] border border-white/[0.1] bg-[#161618]/98 text-[#f5f5f7] shadow-[0_24px_80px_rgba(0,0,0,0.75)] sm:rounded-[20px]"
          :class="[maxWidth, fullHeight ? 'h-[92dvh] sm:max-h-[92dvh]' : 'max-h-[90dvh]']"
          @click.stop
        >
          <!-- Mobile sheet grabber -->
          <div class="flex justify-center pt-2 sm:hidden">
            <span class="h-1 w-9 rounded-full bg-white/20" />
          </div>

          <div
            v-if="title || $slots.header"
            class="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] px-4 py-3 sm:px-5"
          >
            <slot name="header">
              <h2 class="truncate text-base font-semibold tracking-tight text-[#f5f5f7] sm:text-lg">
                {{ title }}
              </h2>
            </slot>
            <button
              type="button"
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#d1d1d6] transition-colors cursor-pointer hover:(bg-white/18 text-white) disabled:(opacity-35 cursor-not-allowed)"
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

          <div
            v-if="$slots.footer"
            class="shrink-0 border-t border-white/[0.08] bg-[#161618] px-4 py-3 sm:px-5"
          >
            <slot name="footer" />
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>
