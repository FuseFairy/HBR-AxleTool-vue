<script setup>
import BaseModal from '@/components/ui/BaseModal.vue'
import { LANGUAGES } from '@/data/constants'
import { useSettingStore } from '@/stores/setting'

const emit = defineEmits(['close'])
const settingStore = useSettingStore()
</script>

<template>
  <BaseModal title="Settings" max-width="max-w-md" @close="emit('close')">
    <div class="flex flex-col gap-3 p-4 sm:p-5">
      <div class="font-serif text-sm text-emerald-200">Game Data Language</div>
      <div class="grid grid-cols-1 gap-2">
        <button
          v-for="item in LANGUAGES"
          :key="item.value"
          type="button"
          class="flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-all cursor-pointer"
          :class="
            settingStore.lang === item.value
              ? 'border-purple-400 bg-purple-500/25 text-white'
              : 'border-white/12 bg-white/4 text-zinc-300 hover:bg-white/10 hover:text-white'
          "
          @click="settingStore.lang = item.value"
        >
          <span>{{ item.label }}</span>
          <span v-if="settingStore.lang === item.value" class="i-lucide-check text-purple-300" />
        </button>
      </div>
    </div>
  </BaseModal>
</template>
