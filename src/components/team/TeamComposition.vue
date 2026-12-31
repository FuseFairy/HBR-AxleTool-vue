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
    <!-- Clean Spacious Team Tabs -->
    <div class="grid grid-cols-3 border-b border-white/7 sm:grid-cols-6">
      <button
        v-for="tid in TEAM_IDS"
        :key="tid"
        type="button"
        class="flex h-11 items-center justify-center gap-2 text-sm font-semibold transition-colors cursor-pointer"
        :class="
          activeTeamId === tid
            ? 'border-b-2 border-[#68a8f2] bg-white/3 text-[#f2f3f7]'
            : 'border-b-2 border-transparent text-[#9aa0b0] hover:text-[#e6e7eb]'
        "
        @click="activeTeamId = tid"
      >
        <span>Team {{ tid }}</span>
        <span
          v-if="teamHasMember(tid)"
          class="h-2 w-2 rounded-full"
          :class="activeTeamId === tid ? 'bg-[#68a8f2]' : 'bg-[#686c78]'"
        />
      </button>
    </div>

    <div class="p-4 sm:p-5">
      <!-- Tactics Bar -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          class="inline-flex items-center gap-2.5 rounded-full border border-white/10 bg-[#232630] py-1 pl-1.5 pr-4 text-sm font-medium text-[#e6e7eb] transition-colors cursor-pointer hover:bg-[#2c303d]"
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
            />
            <span v-else class="i-lucide-sparkles text-sm text-[#9aa0b0]" />
          </span>
          <span class="whitespace-nowrap">
            <template v-if="tacticsInfo">
              {{ getLocalizedName(tacticsInfo.names, lang) }}
              <span v-if="tacticsInfo.implemented === false" class="ml-1 text-xs text-[#f2dc86]">
                ({{ getLocalizedName(GAME_LABELS.unimplemented, lang) }})
              </span>
            </template>
            <template v-else>Select Tactics</template>
          </span>
        </button>

        <span class="text-xs text-[#8a8f9e]">Click to edit · Drag or hold to reorder</span>
      </div>

      <!-- 6 Character Slots with Iconic Glowing Indicators -->
      <div class="mt-5 grid grid-cols-3 justify-items-center gap-4 sm:grid-cols-6">
        <div
          v-for="idx in SLOT_INDICES"
          :key="idx"
          :data-team-slot="idx"
          role="button"
          tabindex="0"
          class="group relative flex h-21 w-21 items-center justify-center rounded-full transition-all duration-150 cursor-pointer sm:h-24 sm:w-24"
          :class="[
            activeSlots[idx].styleId
              ? 'bg-[#232630] ring-1 ring-white/15 hover:ring-2 hover:ring-[#68a8f2]/70'
              : 'border border-dashed border-white/18 bg-white/2 hover:(border-white/35 bg-white/5)',
            draggingKey === String(idx) ? 'opacity-40 scale-95' : '',
            overKey === String(idx) ? 'ring-2 ring-[#68a8f2] scale-105' : '',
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
              class="h-full w-full rounded-full object-cover"
            />
            <span v-if="activeSlots[idx].rank !== null" class="mini-rank-orb">
              {{ activeSlots[idx].rank }}
            </span>
            <img
              v-if="activeSlots[idx].earring && EARRING_MAP.get(activeSlots[idx].earring)"
              :src="getAssetUrl(EARRING_MAP.get(activeSlots[idx].earring).icon)"
              alt="earring"
              class="mini-earring-glow"
            />
            <img
              v-if="activeSlots[idx].flower"
              :src="getAssetUrl('common/flower.webp')"
              alt="flower"
              class="mini-flower-glow"
            />
            <span
              v-if="activeSlots[idx].support?.styleId"
              class="pointer-events-none absolute -left-0.5 -top-0.5 h-4 w-4 rounded-full border-2 border-[#1a1c22]"
              :class="activeSlots[idx].support.crucial ? 'bg-[#f08cae]' : 'bg-[#64d2ff]'"
              title="Resonance"
            />
          </template>
          <span
            v-else
            class="i-lucide-plus text-2xl text-[#6e7382] transition-colors group-hover:text-[#e6e7eb]"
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

<style scoped>
.mini-rank-orb {
  pointer-events: none;
  position: absolute;
  top: -2px;
  right: -4px;
  width: 24px;
  height: 24px;
  border-radius: 9999px;
  background-color: rgba(45, 42, 48, 0.85);
  font-family: 'Xiaolai', 'Noto Sans TC', sans-serif;
  color: rgb(192, 229, 250);
  font-size: 16px;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  text-shadow: 0 0 6px #000;
  box-shadow: 0 0 8px rgba(215, 215, 225, 0.55);
}

.mini-earring-glow {
  pointer-events: none;
  position: absolute;
  bottom: -2px;
  left: -6px;
  width: 28px;
  height: 28px;
  object-fit: contain;
  filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.95)) drop-shadow(0 0 7px rgb(190, 240, 255));
}

.mini-flower-glow {
  pointer-events: none;
  position: absolute;
  bottom: -2px;
  right: -4px;
  width: 26px;
  height: 26px;
  object-fit: contain;
  filter: drop-shadow(0 0 2px rgba(0, 0, 0, 0.9)) drop-shadow(0 0 7px rgb(255, 190, 218));
}
</style>
