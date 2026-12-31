<script setup>
import { computed, ref } from 'vue'
import SelectCharModal from '@/components/team/SelectCharModal.vue'
import SelectTeamTacticsModal from '@/components/team/SelectTeamTacticsModal.vue'
import {
  EARRING_MAP,
  GAME_LABELS,
  SLOT_INDICES,
  TACTICS_RING_STYLES,
  TEAM_IDS,
  getLocalizedName,
} from '@/data/constants'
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

const activeSlots = computed(() => teamStore.ensureTeam(activeTeamId.value).slots)
const tacticsInfo = computed(() => teamStore.getTacticsInfo(activeTeamId.value))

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

function getSlotStyle(slot) {
  return slot.styleId ? getStyle(slot.styleId) : null
}

function teamHasMember(teamId) {
  return teamStore.teams[teamId]?.slots.some((s) => s.styleId !== null)
}

function getTacticsRingClass(info) {
  if (!info) return 'border-white/15'
  if (info.type === 'synchro') return TACTICS_RING_STYLES.synchro
  return TACTICS_RING_STYLES[info.element] || 'border-purple-400/70'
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
        class="flex h-11 items-center justify-center gap-2 border-b-2 text-sm font-semibold transition-colors cursor-pointer"
        :class="
          activeTeamId === tid
            ? 'border-rose-400 bg-white/3 text-white'
            : 'border-transparent text-zinc-400 hover:text-zinc-200'
        "
        @click="activeTeamId = tid"
      >
        <span>Team {{ tid }}</span>
        <span
          v-if="teamHasMember(tid)"
          class="h-1.5 w-1.5 rounded-full"
          :class="activeTeamId === tid ? 'bg-rose-400' : 'bg-zinc-600'"
        />
      </button>
    </div>

    <div class="p-4 sm:p-5">
      <!-- Tactics Bar -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          class="inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-[#1c1f2b] py-1 pl-1.5 pr-4 text-sm font-medium text-zinc-100 transition-colors cursor-pointer hover:bg-[#242838]"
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

        <span class="text-xs text-zinc-500">Click to edit · Drag or hold to swap</span>
      </div>

      <!-- 6 Character Slots -->
      <div class="mt-5 grid grid-cols-3 justify-items-center gap-4 sm:grid-cols-6">
        <div
          v-for="idx in SLOT_INDICES"
          :key="idx"
          :data-team-slot="idx"
          role="button"
          tabindex="0"
          class="group relative flex h-21 w-21 touch-pan-y select-none items-center justify-center rounded-full transition-all duration-150 cursor-grab active:cursor-grabbing sm:h-24 sm:w-24"
          :class="[
            activeSlots[idx].styleId
              ? 'bg-[#1c1f2b] ring-1 ring-white/15 hover:(ring-2 ring-rose-400/70)'
              : 'border border-dashed border-white/18 bg-white/2 hover:(border-white/35 bg-white/5)',
            draggingKey === String(idx) ? 'opacity-35 scale-95' : '',
            overKey === String(idx) ? 'ring-2 ring-rose-400 scale-105' : '',
          ]"
          @pointerdown="handlePointerDown($event, idx)"
          @click="openSlot(idx)"
          @keydown.enter="openSlot(idx)"
          @keydown.space.prevent="openSlot(idx)"
        >
          <template v-if="getSlotStyle(activeSlots[idx])">
            <img
              :src="getAssetUrl(getSlotStyle(activeSlots[idx]).imgPath)"
              :alt="getLocalizedName(getSlotStyle(activeSlots[idx]).names, lang)"
              class="pointer-events-none h-full w-full rounded-full object-cover"
              draggable="false"
            />
            <span
              v-if="activeSlots[idx].rank !== null"
              class="pointer-events-none absolute -right-1 -top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#2d2a30]/85 font-xiaolai text-base leading-none text-[#c0e5fa] shadow-[0_0_8px_rgba(215,215,225,0.55)] [text-shadow:0_0_6px_#000]"
            >
              {{ activeSlots[idx].rank }}
            </span>
            <img
              v-if="activeSlots[idx].earring && EARRING_MAP.get(activeSlots[idx].earring)"
              :src="getAssetUrl(EARRING_MAP.get(activeSlots[idx].earring).icon)"
              alt="earring"
              class="pointer-events-none absolute -bottom-0.5 -left-1.5 h-7 w-7 object-contain [filter:drop-shadow(0_0_2px_rgba(0,0,0,0.95))_drop-shadow(0_0_7px_rgb(190,240,255))]"
              draggable="false"
            />
            <img
              v-if="activeSlots[idx].flower"
              :src="getAssetUrl('common/flower.webp')"
              alt="flower"
              class="pointer-events-none absolute -bottom-0.5 -right-1 h-6.5 w-6.5 object-contain [filter:drop-shadow(0_0_2px_rgba(0,0,0,0.9))_drop-shadow(0_0_7px_rgb(255,190,218))]"
              draggable="false"
            />
            <span
              v-if="activeSlots[idx].support?.styleId"
              class="pointer-events-none absolute -left-0.5 -top-0.5 h-4 w-4 rounded-full border-2 border-[#14161f]"
              :class="activeSlots[idx].support.crucial ? 'bg-pink-400' : 'bg-cyan-300'"
              title="Resonance"
            />
          </template>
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
