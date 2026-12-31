<script setup>
import { useToast } from '@/composables/useToast'

const { toasts, dismiss } = useToast()

const typeIcons = {
  success: 'i-lucide-check-circle-2 text-[#30d158]',
  error: 'i-lucide-alert-circle text-[#ff453a]',
  info: 'i-lucide-info text-[#0a84ff]',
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
          class="pointer-events-auto flex items-center gap-2.5 rounded-full border border-white/[0.12] bg-[#1c1c1e]/92 px-4 py-2 text-sm text-[#f5f5f7] shadow-[0_12px_36px_rgba(0,0,0,0.55)] backdrop-blur-xl cursor-pointer"
          @click="dismiss(item.id)"
        >
          <span :class="typeIcons[item.type] || typeIcons.info" class="shrink-0 text-base" />
          <span class="leading-snug">{{ item.message }}</span>
        </div>
      </transition-group>
    </div>
  </teleport>
</template>
