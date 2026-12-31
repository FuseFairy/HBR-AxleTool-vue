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
  <div class="relative min-h-dvh bg-black text-white">
    <!-- Fixed HBR Background -->
    <div
      class="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-90"
      :style="bgImageStyle"
    />
    <div
      class="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-black/45 via-black/30 to-black/70"
    />

    <Navbar />
    <Sidebar />

    <main
      class="relative z-10 flex min-h-dvh flex-col pt-14 transition-[padding] duration-300 ease-in-out"
      :class="uiStore.isSidebarOpen ? 'lg:pl-72' : ''"
    >
      <div class="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-3 py-3 sm:px-5 sm:py-4">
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
        class="fixed bottom-5 right-5 z-[900] flex h-11 w-11 items-center justify-center rounded-full border border-purple-400/50 bg-[#18161d]/90 text-purple-200 shadow-lg backdrop-blur-md transition-all cursor-pointer hover:scale-105 hover:bg-purple-500/35"
        aria-label="Back to top"
        @click="scrollToTop"
      >
        <span class="i-lucide-arrow-up text-lg" />
      </button>
    </transition>

    <ToastHost />
  </div>
</template>
