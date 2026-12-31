<script setup>
import { ref } from 'vue'
import AxlePreviewModal from '@/components/axle/AxlePreviewModal.vue'
import SettingsModal from '@/components/layout/SettingsModal.vue'
import LoadingOverlay from '@/components/ui/LoadingOverlay.vue'
import { useUiStore } from '@/stores/ui'
import { useTeamStore } from '@/stores/team'
import { useAxleStore } from '@/stores/axle'
import { useSettingStore } from '@/stores/setting'
import { extractAxleFromJpgFile } from '@/utils/exportImage'
import { loadCompressedAxle } from '@/utils/axleCodec'
import { useToast } from '@/composables/useToast'

const DOCS_URL = 'https://github.com/FuseFairy/HBR-AxleTool-vue/blob/main/README.md'
const BUG_REPORT_URL = 'https://github.com/FuseFairy/HBR-AxleTool-vue/issues'

const uiStore = useUiStore()
const teamStore = useTeamStore()
const axleStore = useAxleStore()
const settingStore = useSettingStore()
const toast = useToast()

const activeModal = ref(null)
const fileInput = ref(null)
const isUploading = ref(false)

function triggerUpload() {
  fileInput.value?.click()
}

async function onFileChange(event) {
  const file = event.target.files?.[0]
  if (!file) return
  isUploading.value = true
  try {
    const compressed = await extractAxleFromJpgFile(file)
    loadCompressedAxle(compressed, { teamStore, axleStore, settingStore, uiStore })
    toast.success('Axle loaded from image!')
  } catch (err) {
    toast.error(err?.message || 'Failed to load axle from image.')
  } finally {
    event.target.value = ''
    isUploading.value = false
  }
}

function openExternal(url) {
  window.open(url, '_blank', 'noopener,noreferrer')
}
</script>

<template>
  <LoadingOverlay :visible="isUploading" text="Loading image..." />
  <header
    class="fixed inset-x-0 top-0 z-[1001] flex h-13 items-center justify-between border-b border-white/8 bg-[#10121a]/88 px-3 backdrop-blur-xl sm:px-5"
  >
    <div class="flex items-center gap-1">
      <button
        type="button"
        class="icon-btn"
        title="Axle List"
        aria-label="Toggle Axle List"
        @click="uiStore.toggleSidebar"
      >
        <span
          :class="uiStore.isSidebarOpen ? 'i-lucide-panel-left-close' : 'i-lucide-panel-left-open'"
          class="text-lg"
        />
      </button>

      <button
        type="button"
        class="icon-btn"
        title="Upload JPG"
        aria-label="Upload JPG"
        @click="triggerUpload"
      >
        <span class="i-lucide-image-up text-lg" />
      </button>
      <input
        ref="fileInput"
        type="file"
        accept=".jpg,.jpeg,image/jpeg"
        class="hidden"
        @change="onFileChange"
      />
    </div>

    <div class="hidden items-center gap-2 md:flex">
      <span class="h-2 w-2 rounded-full bg-gradient-to-tr from-[#e14b80] to-[#9b5de5]" />
      <h1 class="font-serif text-base font-semibold tracking-wider text-zinc-100">HBR Axle Tool</h1>
    </div>

    <div class="flex items-center gap-1">
      <button
        type="button"
        class="mr-1.5 inline-flex h-8.5 items-center justify-center gap-1.5 rounded-full border-0 bg-gradient-to-r from-[#e14b80] to-[#9b5de5] px-3.5 text-xs font-semibold leading-none text-white shadow-[0_4px_14px_rgba(225,75,128,0.28)] transition-all cursor-pointer hover:brightness-110 active:scale-95 sm:text-sm"
        title="Preview & Export Table"
        @click="activeModal = 'preview'"
      >
        <span class="i-lucide-table shrink-0 text-sm" />
        <span class="hidden sm:inline">Preview</span>
      </button>
      <button type="button" class="icon-btn" title="Docs" aria-label="Docs" @click="openExternal(DOCS_URL)">
        <span class="i-lucide-book-open text-lg" />
      </button>
      <button
        type="button"
        class="icon-btn"
        title="Settings"
        aria-label="Settings"
        @click="activeModal = 'settings'"
      >
        <span class="i-lucide-settings text-lg" />
      </button>
      <button
        type="button"
        class="icon-btn"
        title="Report Bug"
        aria-label="Report Bug"
        @click="openExternal(BUG_REPORT_URL)"
      >
        <span class="i-lucide-bug text-lg" />
      </button>
    </div>
  </header>

  <AxlePreviewModal v-if="activeModal === 'preview'" @close="activeModal = null" />
  <SettingsModal v-if="activeModal === 'settings'" @close="activeModal = null" />
</template>
