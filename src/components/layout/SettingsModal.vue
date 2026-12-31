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
      <div class="text-xs font-medium uppercase tracking-wider text-[#878b96]">Game Data Language</div>
      <div class="overflow-hidden rounded-xl bg-[#21242c] divide-y divide-white/[0.05]">
        <button
          v-for="item in LANGUAGES"
          :key="item.value"
          type="button"
          class="flex w-full items-center justify-between px-4 py-3 text-sm transition-colors cursor-pointer hover:bg-white/[0.04]"
          :class="settingStore.lang === item.value ? 'text-[#e6e7eb] font-medium' : 'text-[#9a9da8]'"
          @click="settingStore.lang = item.value"
        >
          <span>{{ item.label }}</span>
          <span v-if="settingStore.lang === item.value" class="i-lucide-check text-base text-[#7aa2f7]" />
        </button>
      </div>
    </div>
  </BaseModal>
</template>
