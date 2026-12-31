<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useAxleCollectionStore } from '@/stores/axleCollection'
import { useAxleStore } from '@/stores/axle'
import { useTeamStore } from '@/stores/team'
import { useSettingStore } from '@/stores/setting'
import { useUiStore } from '@/stores/ui'
import { loadCompressedAxle } from '@/utils/axleCodec'
import { useToast } from '@/composables/useToast'
import { useScrollLock } from '@/composables/useScrollLock'

const MAX_NAME_LEN = 35

const collectionStore = useAxleCollectionStore()
const axleStore = useAxleStore()
const teamStore = useTeamStore()
const settingStore = useSettingStore()
const uiStore = useUiStore()
const toast = useToast()

const searchQuery = ref('')
const editingId = ref(null)
const editNameValue = ref('')
const isMobileViewport = ref(typeof window !== 'undefined' ? window.innerWidth < 1024 : false)

function onResize() {
  isMobileViewport.value = window.innerWidth < 1024
}

onMounted(() => window.addEventListener('resize', onResize, { passive: true }))
onBeforeUnmount(() => window.removeEventListener('resize', onResize))

// Lock background page scroll when mobile drawer sidebar is open
useScrollLock(computed(() => uiStore.isSidebarOpen && isMobileViewport.value))

const filteredAxles = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  const list = q
    ? collectionStore.axles.filter((a) => a.name.toLowerCase().includes(q))
    : [...collectionStore.axles]

  list.sort((a, b) =>
    collectionStore.sortOrder === 'asc' ? a.updatedAt - b.updatedAt : b.updatedAt - a.updatedAt,
  )
  return list
})

function toggleSort() {
  collectionStore.sortOrder = collectionStore.sortOrder === 'asc' ? 'desc' : 'asc'
}

function startRename(axle) {
  editingId.value = axle.id
  editNameValue.value = axle.name
}

function saveRename(axle) {
  const changed = collectionStore.renameAxle(axle.id, editNameValue.value)
  if (changed && axle.id === axleStore.axleId) {
    axleStore.axleName = editNameValue.value.trim()
  }
  editingId.value = null
  editNameValue.value = ''
}

function cancelRename() {
  editingId.value = null
  editNameValue.value = ''
}

function handleDelete(axle) {
  collectionStore.deleteAxle(axle.id)
  if (axle.id === axleStore.axleId) {
    axleStore.resetCurrent()
  }
}

function handleLoad(axle) {
  if (editingId.value === axle.id) return
  if (axle.id === axleStore.axleId) {
    axleStore.resetCurrent()
    return
  }
  try {
    loadCompressedAxle(axle.data, { teamStore, axleStore, settingStore, uiStore })
    axleStore.axleId = axle.id
    if (isMobileViewport.value) {
      uiStore.isSidebarOpen = false
    }
  } catch (err) {
    toast.error(err?.message || 'Failed to load axle.')
  }
}

function formatDate(ts) {
  if (!ts) return ''
  return new Date(ts).toLocaleString()
}
</script>

<template>
  <transition name="fade">
    <div
      v-if="uiStore.isSidebarOpen"
      class="fixed inset-0 top-13 z-[999] bg-black/55 backdrop-blur-xs lg:hidden"
      @click="uiStore.isSidebarOpen = false"
      @touchmove.self.prevent
    />
  </transition>

  <aside
    class="fixed left-0 top-13 z-[1000] flex h-[calc(100dvh-3.25rem)] w-[min(18rem,85vw)] flex-col border-r border-white/8 bg-[#11131b]/96 text-zinc-100 backdrop-blur-xl transition-transform duration-300 ease-out"
    :class="uiStore.isSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'"
  >
    <div class="flex flex-col gap-2 border-b border-white/8 p-3">
      <div class="relative">
        <span
          class="i-lucide-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-zinc-500"
        />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search saved axles..."
          class="input-dark py-1.5 pl-8.5 text-xs"
        />
      </div>
      <button
        type="button"
        class="inline-flex h-8.5 w-full items-center justify-center gap-1.5 rounded-full border border-white/10 bg-[#1e212e] px-3 text-xs font-medium leading-none text-zinc-200 transition-colors cursor-pointer hover:border-white/20 hover:bg-[#282d3f] hover:text-white active:scale-95"
        @click="toggleSort"
      >
        <span
          :class="
            collectionStore.sortOrder === 'asc'
              ? 'i-lucide-arrow-up-narrow-wide'
              : 'i-lucide-arrow-down-wide-narrow'
          "
          class="shrink-0 text-sm text-zinc-400"
        />
        <span>{{ collectionStore.sortOrder === 'asc' ? 'Oldest First' : 'Newest First' }}</span>
      </button>
    </div>

    <div class="flex-1 overflow-y-auto overscroll-contain p-2.5">
      <p v-if="!filteredAxles.length" class="py-10 text-center text-xs text-zinc-500">No saved axles yet.</p>

      <div v-else class="flex flex-col gap-1">
        <div
          v-for="axle in filteredAxles"
          :key="axle.id"
          class="rounded-xl border px-3 py-2.5 transition-colors cursor-pointer"
          :class="
            axle.id === axleStore.axleId
              ? 'border-rose-400/40 bg-rose-500/12 text-white'
              : 'border-transparent hover:bg-white/5'
          "
          @click="handleLoad(axle)"
        >
          <div class="flex items-center gap-1.5">
            <template v-if="editingId === axle.id">
              <input
                v-model="editNameValue"
                type="text"
                :maxlength="MAX_NAME_LEN"
                class="input-dark py-1 text-xs"
                @click.stop
                @keyup.enter="saveRename(axle)"
                @keyup.esc="cancelRename"
              />
              <button
                type="button"
                class="icon-btn h-7 w-7 text-emerald-400"
                title="Confirm"
                @click.stop="saveRename(axle)"
              >
                <span class="i-lucide-check text-sm" />
              </button>
            </template>

            <template v-else>
              <span class="min-w-0 flex-1 truncate text-sm font-medium text-zinc-100" :title="axle.name">
                {{ axle.name }}
              </span>
              <button type="button" class="icon-btn h-7 w-7" title="Rename" @click.stop="startRename(axle)">
                <span class="i-lucide-pencil text-xs" />
              </button>
              <button
                type="button"
                class="icon-btn h-7 w-7 hover:text-rose-400"
                title="Delete"
                @click.stop="handleDelete(axle)"
              >
                <span class="i-lucide-trash-2 text-xs" />
              </button>
            </template>
          </div>
          <div class="mt-0.5 text-right text-[11px] text-zinc-500">
            {{ formatDate(axle.updatedAt) }}
          </div>
        </div>
      </div>
    </div>
  </aside>
</template>
