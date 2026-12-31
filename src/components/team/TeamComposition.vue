<script setup>
import { computed, ref } from 'vue'
import SelectCharModal from '@/components/team/SelectCharModal.vue'
import SelectTeamTacticsModal from '@/components/team/SelectTeamTacticsModal.vue'
import { GAME_LABELS, SLOT_INDICES, TEAM_IDS, getLocalizedName } from '@/data/constants'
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
</script>

<template>
  <section class="apple-card p-3.5 sm:p-5">
    <!-- Apple Segmented Control for Team 1..6 -->
    <div class="grid grid-cols-3 gap-1 rounded-xl bg-[#2c2c2e]/75 p-1 sm:grid-cols-6">
      <button
        v-for="tid in TEAM_IDS"
        :key="tid"
        type="button"
        class="relative flex items-center justify-center gap-1.5 rounded-[9px] px-2 py-1.5 text-xs font-semibold transition-all duration-150 cursor-pointer sm:text-sm"
        :class="
          activeTeamId === tid
            ? 'bg-[#48484a] text-white shadow-[0_1px_4px_rgba(0,0,0,0.4)]'
            : 'text-[#a1a1a6] hover:text-white'
        "
        @click="activeTeamId = tid"
      >
        <span>Team {{ tid }}</span>
        <span
          v-if="teamHasMember(tid)"
          class="h-1.5 w-1.5 rounded-full"
          :class="activeTeamId === tid ? 'bg-[#0a84ff]' : 'bg-[#64d2ff]/70'"
        />
      </button>
    </div>

    <!-- Tactics Bar -->
    <div class="mt-3.5 flex flex-wrap items-center justify-between gap-2">
      <button
        type="button"
        class="inline-flex items-center gap-2 rounded-full border py-1 pl-1.5 pr-3.5 text-xs font-semibold transition-all cursor-pointer"
        :class="
          tacticsInfo?.type === 'synchro'
            ? 'border-[#30d158]/50 bg-[#30d158]/12 text-[#5ee07e]'
            : tacticsInfo
              ? 'border-[#bf5af2]/50 bg-[#bf5af2]/12 text-[#d896ff]'
              : 'border-white/[0.1] bg-[#1c1c1e] text-[#d1d1d6] hover:(border-white/20 bg-[#2c2c2e])'
        "
        @click="isTacticsModalOpen = true"
      >
        <span class="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-white/[0.06]">
          <img
            v-if="tacticsInfo"
            :src="getAssetUrl(tacticsInfo.icon)"
            :alt="getLocalizedName(tacticsInfo.names, lang)"
            class="h-5 w-5 object-contain"
          />
          <span v-else class="i-lucide-sparkles text-sm text-[#a1a1a6]" />
        </span>
        <span class="whitespace-nowrap">
          <template v-if="tacticsInfo">
            {{ getLocalizedName(tacticsInfo.names, lang) }}
            <span v-if="tacticsInfo.implemented === false" class="ml-1 text-[11px] text-[#ffd60a]">
              ({{ getLocalizedName(GAME_LABELS.unimplemented, lang) }})
            </span>
          </template>
          <template v-else>Tactics</template>
        </span>
      </button>

      <span class="text-[11px] text-[#6e6e73]">Tap to configure · Drag or hold to reorder</span>
    </div>

    <!-- 6 Character Slots -->
    <div class="mt-4 grid grid-cols-3 justify-items-center gap-3 sm:grid-cols-6 sm:gap-4">
      <div
        v-for="idx in SLOT_INDICES"
        :key="idx"
        :data-team-slot="idx"
        role="button"
        tabindex="0"
        class="group relative flex h-20 w-20 items-center justify-center rounded-[22px] border transition-all duration-150 cursor-pointer sm:h-24 sm:w-24"
        :class="[
          activeSlots[idx].styleId
            ? 'border-white/[0.14] bg-[#1c1c1e] shadow-[0_6px_20px_rgba(0,0,0,0.4)] hover:(border-white/30 scale-[1.02])'
            : 'border-dashed border-white/[0.14] bg-[#1c1c1e]/55 hover:(border-white/30 bg-[#2c2c2e]/70)',
          draggingKey === String(idx) ? 'opacity-40 scale-95' : '',
          overKey === String(idx) ? 'ring-2 ring-[#0a84ff] scale-105' : '',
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
            class="h-full w-full rounded-[21px] object-cover"
          />
          <span
            v-if="activeSlots[idx].rank !== null"
            class="pointer-events-none absolute -bottom-1 -left-1 flex h-5 min-w-5 items-center justify-center rounded-md border border-white/15 bg-[#161618]/95 px-1 text-[11px] font-bold text-[#f5f5f7]"
          >
            {{ activeSlots[idx].rank }}
          </span>
          <img
            v-if="activeSlots[idx].flower"
            :src="getAssetUrl('common/flower.webp')"
            alt="flower"
            class="pointer-events-none absolute -left-1.5 -top-1.5 h-5.5 w-5.5 object-contain drop-shadow"
          />
          <span
            v-if="activeSlots[idx].support?.styleId"
            class="pointer-events-none absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-[#161618]"
            :class="activeSlots[idx].support.crucial ? 'bg-[#ff6482]' : 'bg-[#64d2ff]'"
            title="Resonance"
          />
        </template>
        <span
          v-else
          class="i-lucide-plus text-xl text-[#6e6e73] transition-colors group-hover:text-[#f5f5f7]"
        />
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
