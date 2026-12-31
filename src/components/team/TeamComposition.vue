<script setup>
import { computed, ref } from 'vue'
import SelectCharModal from '@/components/team/SelectCharModal.vue'
import SelectTeamTacticsModal from '@/components/team/SelectTeamTacticsModal.vue'
import { GAME_LABELS, SLOT_INDICES, TACTICS_RING_STYLES, TEAM_IDS, getLocalizedName } from '@/data/constants'
import { getStyle } from '@/data/registry'
import { getAssetUrl } from '@/utils/assets'
import { useTeamStore } from '@/stores/team'
import { useUiStore } from '@/stores/ui'
import { useSettingStore } from '@/stores/setting'
import { usePointerSwap } from '@/composables/usePointerSwap'

const teamStore = useTeamStore()
const uiStore = useUiStore()
const settingStore = useSettingStore()

const lang = computed(() => settingStore.lang)
const activeTeamId = computed({
  get: () => uiStore.activeTeamTab || 1,
  set: (v) => {
    uiStore.activeTeamTab = v
  },
})

const activeStyles = computed(() =>
  teamStore.ensureTeam(activeTeamId.value).slots.map((s) => (s.styleId ? getStyle(s.styleId) : null)),
)
const tacticsInfo = computed(() => teamStore.getTacticsInfo(activeTeamId.value))
const populatedTeams = computed(() => {
  const set = new Set()
  for (const tid of TEAM_IDS) {
    if (teamStore.teams[tid]?.slots.some((s) => s.styleId !== null)) set.add(tid)
  }
  return set
})

const editingSlotIdx = ref(null)
const isTacticsModalOpen = ref(false)

const { draggingKey, overKey, suppressNextClick, handlePointerDown } = usePointerSwap({
  groupAttr: 'data-team-slot',
  onSwap: (fromKey, toKey) => {
    teamStore.swapSlots(activeTeamId.value, Number(fromKey), Number(toKey))
  },
})

function openSlot(idx) {
  if (suppressNextClick.value) return
  editingSlotIdx.value = idx
}

function getTacticsRingClass(info) {
  if (!info) return 'border-white/15'
  return info.type === 'synchro'
    ? TACTICS_RING_STYLES.synchro
    : TACTICS_RING_STYLES[info.element] || 'border-purple-400/70'
}
</script>

<template>
  <section class="surface-card overflow-hidden">
    <!-- Clean Team Tabs -->
    <div class="grid grid-cols-3 border-b border-white/8 sm:grid-cols-6">
      <button
        v-for="tid in TEAM_IDS"
        :key="tid"
        type="button"
        class="flex h-11 items-center justify-center gap-2 border-b-2 text-sm transition-colors duration-150 cursor-pointer"
        :class="
          activeTeamId === tid
            ? 'border-rose-400 bg-white/4 font-semibold text-white'
            : 'border-transparent font-medium text-zinc-500 hover:text-zinc-200'
        "
        @click="activeTeamId = tid"
      >
        <span>Team {{ tid }}</span>
        <span
          v-if="populatedTeams.has(tid)"
          class="h-1.5 w-1.5 rounded-full transition-colors duration-150"
          :class="activeTeamId === tid ? 'bg-rose-400' : 'bg-zinc-600'"
        />
      </button>
    </div>

    <div class="p-4 sm:p-6">
      <!-- Tactics Bar -->
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-[#1c1f2b] py-1 pl-1.5 pr-4 text-sm font-semibold text-zinc-100 transition-colors duration-150 cursor-pointer hover:border-white/20 hover:bg-[#242838]"
          @click="isTacticsModalOpen = true"
        >
          <span
            class="flex h-8 w-8 items-center justify-center rounded-full border bg-white/6"
            :class="getTacticsRingClass(tacticsInfo)"
          >
            <img
              v-if="tacticsInfo"
              :src="getAssetUrl(tacticsInfo.icon)"
              :alt="getLocalizedName(tacticsInfo.names, lang)"
              class="h-5.5 w-5.5 object-contain"
              draggable="false"
            />
            <span v-else class="i-lucide-sparkles text-sm text-zinc-400" />
          </span>
          <span class="whitespace-nowrap">
            <template v-if="tacticsInfo">
              {{ getLocalizedName(tacticsInfo.names, lang) }}
              <span v-if="tacticsInfo.implemented === false" class="ml-1 text-xs text-amber-300">
                ({{ getLocalizedName(GAME_LABELS.unimplemented, lang) }})
              </span>
            </template>
            <template v-else>Select Tactics</template>
          </span>
        </button>
      </div>

      <!-- 6 Character Slots (Clean Portraits Only) -->
      <div class="mt-6 grid grid-cols-3 justify-items-center gap-4 sm:grid-cols-6">
        <div
          v-for="idx in SLOT_INDICES"
          :key="idx"
          :data-team-slot="idx"
          role="button"
          tabindex="0"
          class="group relative flex h-21 w-21 touch-pan-y select-none items-center justify-center rounded-full transition-[transform,opacity,box-shadow,border-color] duration-150 cursor-grab active:cursor-grabbing sm:h-24 sm:w-24"
          :class="[
            activeStyles[idx]
              ? 'bg-[#1c1f2b] ring-1 ring-white/15 hover:scale-[1.03] hover:ring-2 hover:ring-rose-400/70'
              : 'border border-dashed border-white/18 bg-white/2 hover:border-white/35 hover:bg-white/5',
            draggingKey === String(idx) ? 'opacity-35 scale-95' : '',
            overKey === String(idx) ? 'ring-2 ring-rose-400 scale-105' : '',
          ]"
          @pointerdown="handlePointerDown($event, idx)"
          @click="openSlot(idx)"
          @keydown.enter="openSlot(idx)"
          @keydown.space.prevent="openSlot(idx)"
        >
          <img
            v-if="activeStyles[idx]"
            :src="getAssetUrl(activeStyles[idx].imgPath)"
            :alt="getLocalizedName(activeStyles[idx].names, lang)"
            class="pointer-events-none h-full w-full rounded-full object-cover"
            draggable="false"
          />
          <span
            v-else
            class="i-lucide-plus text-2xl text-zinc-500 transition-colors group-hover:text-zinc-200"
          />
        </div>
      </div>
    </div>

    <SelectCharModal
      v-if="editingSlotIdx !== null"
      :team-id="activeTeamId"
      :slot-idx="editingSlotIdx"
      @close="editingSlotIdx = null"
    />
    <SelectTeamTacticsModal
      v-if="isTacticsModalOpen"
      :team-id="activeTeamId"
      @close="isTacticsModalOpen = false"
    />
  </section>
</template>
