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
        class="fixed inset-0 z-[1800] flex flex-col items-center justify-center gap-4 bg-black/70 backdrop-blur-sm"
      >
        <div class="h-12 w-12 animate-spin rounded-full border-4 border-purple-400/25 border-t-purple-400" />
        <p class="font-serif text-sm tracking-wider text-purple-100">{{ text }}</p>
      </div>
    </transition>
  </teleport>
</template>
