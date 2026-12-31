<script setup>
import { useToast } from '@/composables/useToast'

const { toasts, dismiss } = useToast()

const typeIcons = {
  success: 'i-lucide-check-circle-2 text-[#7bc49e]',
  error: 'i-lucide-alert-circle text-[#e07a7a]',
  info: 'i-lucide-info text-[#7aa2f7]',
}
</script>

<template>
  <teleport to="body">
    <div
      class="pointer-events-none fixed bottom-5 left-1/2 z-[2000] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-col items-center gap-2 sm:left-auto sm:right-5 sm:translate-x-0 sm:items-end"
      role="status"
      aria-live="polite"
    >
      <transition-group name="fade">
        <div
          v-for="item in toasts"
          :key="item.id"
          class="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#21242c]/95 px-4 py-2.5 text-sm text-[#e6e7eb] shadow-xl backdrop-blur-md cursor-pointer"
          @click="dismiss(item.id)"
        >
          <span :class="typeIcons[item.type] || typeIcons.info" class="shrink-0 text-base" />
          <span class="leading-snug">{{ item.message }}</span>
        </div>
      </transition-group>
    </div>
  </teleport>
</template>
