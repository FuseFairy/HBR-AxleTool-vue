import { defineStore } from 'pinia'
import { ref } from 'vue'
import { detectBrowserLang } from '@/data/constants'

export const useSettingStore = defineStore(
  'hbr-v2-setting',
  () => {
    const lang = ref(detectBrowserLang())
    return { lang }
  },
  {
    persist: {
      storage: localStorage,
    },
  },
)
