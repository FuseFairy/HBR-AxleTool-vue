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
        class="fixed inset-0 z-[1800] flex flex-col items-center justify-center gap-3.5 bg-black/55 backdrop-blur-md"
      >
        <div
          class="flex flex-col items-center gap-3 rounded-2xl border border-white/[0.1] bg-[#1c1c1e]/95 px-7 py-5 shadow-2xl"
        >
          <div class="h-8 w-8 animate-spin rounded-full border-2.5 border-white/15 border-t-[#0a84ff]" />
          <p class="text-xs font-medium tracking-wide text-[#a1a1a6]">{{ text }}</p>
        </div>
      </div>
    </transition>
  </teleport>
</template>
