<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { OD_GROUPS, OD_STYLES } from '@/data/constants'

const props = defineProps({
  modelValue: { type: String, default: null },
})

const emit = defineEmits(['update:modelValue'])

const rootEl = ref(null)
const isOpen = ref(false)

const currentMeta = computed(() => {
  if (!props.modelValue) return null
  const level = props.modelValue.slice(0, 3)
  const match = props.modelValue.match(/^OD\d+\/Bonus(\d+)$/)
  return {
    level,
    shortLabel: match ? `${level} · B${match[1]}` : props.modelValue,
    style: OD_STYLES[level] || null,
  }
})

function selectOd(val) {
  emit('update:modelValue', val)
  isOpen.value = false
}

function onDocPointerDown(e) {
  if (isOpen.value && rootEl.value && !rootEl.value.contains(e.target)) {
    isOpen.value = false
  }
}

function onKeydown(e) {
  if (e.key === 'Escape' && isOpen.value) isOpen.value = false
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocPointerDown)
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocPointerDown)
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div ref="rootEl" class="relative">
    <button
      type="button"
      class="inline-flex h-8.5 items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer"
      :class="
        currentMeta?.style
          ? currentMeta.style.badge
          : 'border-white/8 bg-[#1e212e] text-zinc-400 hover:(border-white/16 text-zinc-200)'
      "
      @click="isOpen = !isOpen"
    >
      <span v-if="currentMeta?.style" class="h-2 w-2 rounded-full" :class="currentMeta.style.dot" />
      <span v-else class="i-lucide-zap text-xs opacity-70" />
      <span>{{ currentMeta ? currentMeta.shortLabel : 'Normal' }}</span>
      <span class="i-lucide-chevron-down text-xs opacity-65" />
    </button>

    <transition name="fade">
      <div
        v-if="isOpen"
        class="absolute left-0 top-10 z-50 w-60 rounded-2xl border border-white/10 bg-[#171923]/98 p-2.5 shadow-[0_20px_50px_rgba(0,0,0,0.65)] backdrop-blur-xl"
        @pointerdown.stop
      >
        <button
          type="button"
          class="mb-2 flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer"
          :class="!modelValue ? 'bg-white/12 text-white' : 'text-zinc-400 hover:(bg-white/6 text-zinc-200)'"
          @click="selectOd(null)"
        >
          <span>Normal (No OD)</span>
          <span v-if="!modelValue" class="i-lucide-check text-xs text-rose-400" />
        </button>

        <div class="flex flex-col gap-1 border-t border-white/8 pt-2">
          <div
            v-for="group in OD_GROUPS"
            :key="group.level"
            class="flex items-center gap-2 rounded-xl px-2 py-1"
          >
            <span
              class="flex w-12 shrink-0 items-center gap-1.5 text-xs font-bold"
              :class="OD_STYLES[group.level].text"
            >
              <span class="h-2 w-2 rounded-full" :class="OD_STYLES[group.level].dot" />
              {{ group.level }}
            </span>
            <div class="grid flex-1 grid-cols-3 gap-1">
              <button
                v-for="b in group.bonuses"
                :key="b"
                type="button"
                class="rounded-lg py-1 text-center text-xs font-semibold transition-colors cursor-pointer"
                :class="
                  modelValue === `${group.level}/Bonus${b}`
                    ? OD_STYLES[group.level].activeCell
                    : 'bg-white/5 text-zinc-300 hover:bg-white/12 hover:text-white'
                "
                @click="selectOd(`${group.level}/Bonus${b}`)"
              >
                B{{ b }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>
