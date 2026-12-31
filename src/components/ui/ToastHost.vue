<script setup>
import { useToast } from '@/composables/useToast'

const { toasts, dismiss } = useToast()

const typeStyles = {
  success: 'border-emerald-400/50 bg-zinc-950/92 text-emerald-200',
  error: 'border-rose-400/60 bg-zinc-950/92 text-rose-200',
  info: 'border-purple-400/50 bg-zinc-950/92 text-purple-100',
}

const typeIcons = {
  success: 'i-lucide-check-circle-2 text-emerald-400',
  error: 'i-lucide-alert-circle text-rose-400',
  info: 'i-lucide-info text-purple-300',
}
</script>

<template>
  <teleport to="body">
    <div
      class="pointer-events-none fixed bottom-4 right-4 z-[2000] flex max-w-[calc(100vw-2rem)] flex-col gap-2"
      role="status"
      aria-live="polite"
    >
      <transition-group name="fade">
        <div
          v-for="item in toasts"
          :key="item.id"
          class="pointer-events-auto flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm shadow-2xl backdrop-blur-md"
          :class="typeStyles[item.type] || typeStyles.info"
          @click="dismiss(item.id)"
        >
          <span :class="typeIcons[item.type] || typeIcons.info" class="shrink-0 text-base" />
          <span class="leading-snug">{{ item.message }}</span>
        </div>
      </transition-group>
    </div>
  </teleport>
</template>
