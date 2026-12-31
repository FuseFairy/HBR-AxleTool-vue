<script setup>
defineProps({
  visible: { type: Boolean, default: false },
  text: { type: String, default: 'Loading...' },
})
</script>

<template>
  <teleport to="body">
    <transition name="fade">
      <div
        v-if="visible"
        class="fixed inset-0 z-[1800] flex items-center justify-center bg-black/50 backdrop-blur-sm"
      >
        <div
          class="flex flex-col items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#1e2028] px-7 py-5 shadow-2xl"
        >
          <div class="h-7 w-7 animate-spin rounded-full border-2 border-white/15 border-t-[#7aa2f7]" />
          <p class="text-xs text-[#9a9da8]">{{ text }}</p>
        </div>
      </div>
    </transition>
  </teleport>
</template>
