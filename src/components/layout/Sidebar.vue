<script setup>
import { computed, ref } from 'vue'
import { useAxleCollectionStore } from '@/stores/axleCollection'
import { useAxleStore } from '@/stores/axle'
import { useTeamStore } from '@/stores/team'
import { useSettingStore } from '@/stores/setting'
import { useUiStore } from '@/stores/ui'
import { loadCompressedAxle } from '@/utils/axleCodec'
import { useToast } from '@/composables/useToast'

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
    if (window.innerWidth < 1024) {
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
      class="fixed inset-0 top-12 z-[999] bg-black/55 backdrop-blur-xs lg:hidden"
      @click="uiStore.isSidebarOpen = false"
    />
  </transition>

  <aside
    class="fixed left-0 top-12 z-[1000] flex h-[calc(100dvh-3rem)] w-[min(18rem,85vw)] flex-col border-r border-white/[0.08] bg-[#141416]/94 text-[#f5f5f7] backdrop-blur-2xl transition-transform duration-300 ease-out"
    :class="uiStore.isSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'"
  >
    <div class="flex flex-col gap-2 border-b border-white/[0.07] p-3">
      <div class="relative">
        <span
          class="i-lucide-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#6e6e73]"
        />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search saved axles..."
          class="input-dark py-1.5 pl-8 text-xs"
        />
      </div>
      <button
        type="button"
        class="flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#1c1c1e] py-1.5 text-xs font-medium text-[#d1d1d6] transition-colors cursor-pointer hover:(bg-[#2c2c2e] text-white)"
        @click="toggleSort"
      >
        <span
          :class="
            collectionStore.sortOrder === 'asc'
              ? 'i-lucide-arrow-up-narrow-wide'
              : 'i-lucide-arrow-down-wide-narrow'
          "
          class="text-sm text-[#8e8e93]"
        />
        <span>{{ collectionStore.sortOrder === 'asc' ? 'Oldest First' : 'Newest First' }}</span>
      </button>
    </div>

    <div class="flex-1 overflow-y-auto p-3">
      <p v-if="!filteredAxles.length" class="py-10 text-center text-xs text-[#6e6e73]">No saved axles yet.</p>

      <div v-else class="flex flex-col gap-1.5">
        <div
          v-for="axle in filteredAxles"
          :key="axle.id"
          class="rounded-xl border px-3 py-2.5 transition-all cursor-pointer"
          :class="
            axle.id === axleStore.axleId
              ? 'border-[#0a84ff]/55 bg-[#0a84ff]/14'
              : 'border-white/[0.06] bg-[#1c1c1e]/70 hover:(border-white/[0.12] bg-[#2c2c2e]/85)'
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
                class="icon-btn h-7 w-7 text-[#30d158]"
                title="Confirm"
                @click.stop="saveRename(axle)"
              >
                <span class="i-lucide-check text-sm" />
              </button>
            </template>

            <template v-else>
              <span class="min-w-0 flex-1 truncate text-sm font-medium text-[#f5f5f7]" :title="axle.name">
                {{ axle.name }}
              </span>
              <button
                type="button"
                class="icon-btn h-7 w-7 text-[#8e8e93] hover:text-white"
                title="Rename"
                @click.stop="startRename(axle)"
              >
                <span class="i-lucide-pencil text-xs" />
              </button>
              <button
                type="button"
                class="icon-btn h-7 w-7 text-[#8e8e93] hover:text-[#ff453a]"
                title="Delete"
                @click.stop="handleDelete(axle)"
              >
                <span class="i-lucide-trash-2 text-xs" />
              </button>
            </template>
          </div>
          <div class="mt-1 text-right text-[11px] text-[#6e6e73]">
            {{ formatDate(axle.updatedAt) }}
          </div>
        </div>
      </div>
    </div>
  </aside>
</template>
