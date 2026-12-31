<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import Navbar from '@/components/layout/Navbar.vue'
import Sidebar from '@/components/layout/Sidebar.vue'
import AppFooter from '@/components/layout/Footer.vue'
import TeamComposition from '@/components/team/TeamComposition.vue'
import AxleEditor from '@/components/axle/AxleEditor.vue'
import ToastHost from '@/components/ui/ToastHost.vue'
import { useUiStore } from '@/stores/ui'
import { useAxleCollectionStore } from '@/stores/axleCollection'
import { useToast } from '@/composables/useToast'
import { getAssetUrl } from '@/utils/assets'

const uiStore = useUiStore()
const collectionStore = useAxleCollectionStore()
const toast = useToast()

const showBackToTop = ref(false)
const bgImageStyle = {
  backgroundImage: `url(${getAssetUrl('common/bg.webp')}), url(${getAssetUrl('common/bg_compress.webp')})`,
}

function onScroll() {
  showBackToTop.value = window.scrollY > 360
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

onMounted(() => {
  const migratedCount = collectionStore.migrateLegacyStorageIfNeeded()
  if (migratedCount > 0) {
    toast.info(`Migrated ${migratedCount} saved axle(s) to v2 format.`)
  }
  window.addEventListener('scroll', onScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
})
</script>

<template>
  <div class="relative min-h-dvh bg-[#09090b] text-[#f5f5f7]">
    <!-- Subtle dimmed HBR background for calm Apple dark-mode legibility -->
    <div
      class="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-45"
      :style="bgImageStyle"
    />
    <div
      class="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-black/70 via-[#09090b]/60 to-[#09090b]/90"
    />

    <Navbar />
    <Sidebar />

    <main
      class="relative z-10 flex min-h-dvh flex-col pt-14 transition-[padding] duration-300 ease-out"
      :class="uiStore.isSidebarOpen ? 'lg:pl-72' : ''"
    >
      <div class="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-3 py-4 sm:px-6 sm:py-5">
        <TeamComposition />
        <AxleEditor />
        <AppFooter />
      </div>
    </main>

    <!-- Back to Top -->
    <transition name="fade">
      <button
        v-if="showBackToTop"
        type="button"
        class="fixed bottom-5 right-5 z-[900] flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.14] bg-[#1c1c1e]/90 text-[#f5f5f7] shadow-[0_8px_24px_rgba(0,0,0,0.5)] backdrop-blur-xl transition-all cursor-pointer hover:(bg-[#2c2c2e] scale-105) active:scale-95"
        aria-label="Back to top"
        @click="scrollToTop"
      >
        <span class="i-lucide-arrow-up text-lg" />
      </button>
    </transition>

    <ToastHost />
  </div>
</template>
