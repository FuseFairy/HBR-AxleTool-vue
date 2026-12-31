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

onMounted(async () => {
  window.addEventListener('scroll', onScroll, { passive: true })
  const migratedCount = await collectionStore.migrateLegacyStorageIfNeeded()
  if (migratedCount > 0) {
    toast.info(`Migrated ${migratedCount} saved axle(s) to v2 format.`)
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
})
</script>

<template>
  <div class="relative min-h-dvh bg-[#0d0e14] text-zinc-100">
    <!-- HBR background artwork with gentle dark scrim for readability -->
    <div
      class="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-55"
      :style="bgImageStyle"
    />
    <div
      class="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#0d0e14]/35 via-[#0d0e14]/45 to-[#0d0e14]/75"
    />

    <Navbar />
    <Sidebar />

    <main
      class="relative z-10 flex min-h-dvh flex-col pt-16 transition-[padding] duration-300 ease-out"
      :class="uiStore.isSidebarOpen ? 'lg:pl-72' : ''"
    >
      <div class="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-3 py-5 sm:gap-10 sm:px-6 sm:py-7">
        <TeamComposition />
        <AxleEditor />
        <AppFooter />
      </div>
    </main>

    <transition name="pop">
      <button
        v-if="showBackToTop"
        type="button"
        class="fixed bottom-5 right-5 z-[900] flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#1a1d28]/95 text-zinc-200 shadow-xl backdrop-blur-md transition-colors cursor-pointer hover:bg-[#252938]"
        aria-label="Back to top"
        @click="scrollToTop"
      >
        <span class="i-lucide-arrow-up text-base" />
      </button>
    </transition>

    <ToastHost />
  </div>
</template>
