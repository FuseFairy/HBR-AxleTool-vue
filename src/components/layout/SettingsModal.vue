<script setup>
import BaseModal from '@/components/ui/BaseModal.vue'
import { LANGUAGES } from '@/data/constants'
import { useSettingStore } from '@/stores/setting'

const emit = defineEmits(['close'])
const settingStore = useSettingStore()
</script>

<template>
  <BaseModal title="Settings" max-width="max-w-md" @close="emit('close')">
    <div class="flex flex-col gap-2.5 p-4 sm:p-5">
      <div class="text-xs font-semibold uppercase tracking-wider text-[#8e8e93]">Game Data Language</div>
      <div
        class="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#1c1c1e] divide-y divide-white/[0.06]"
      >
        <button
          v-for="item in LANGUAGES"
          :key="item.value"
          type="button"
          class="flex w-full items-center justify-between px-4 py-3 text-sm font-medium transition-colors cursor-pointer hover:bg-white/[0.05]"
          :class="settingStore.lang === item.value ? 'text-[#f5f5f7]' : 'text-[#a1a1a6]'"
          @click="settingStore.lang = item.value"
        >
          <span>{{ item.label }}</span>
          <span v-if="settingStore.lang === item.value" class="i-lucide-check text-base text-[#0a84ff]" />
        </button>
      </div>
    </div>
  </BaseModal>
</template>
