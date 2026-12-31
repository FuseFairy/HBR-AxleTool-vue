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
  <section class="surface-card overflow-hidden">
    <!-- Clean Minimal Underline Tabs -->
    <div class="grid grid-cols-3 border-b border-white/[0.06] sm:grid-cols-6">
      <button
        v-for="tid in TEAM_IDS"
        :key="tid"
        type="button"
        class="relative flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-colors cursor-pointer sm:text-sm"
        :class="
          activeTeamId === tid
            ? 'border-b-2 border-[#7aa2f7] text-[#e6e7eb]'
            : 'border-b-2 border-transparent text-[#878b96] hover:text-[#c8cbd4]'
        "
        @click="activeTeamId = tid"
      >
        <span>Team {{ tid }}</span>
        <span
          v-if="teamHasMember(tid)"
          class="h-1.5 w-1.5 rounded-full"
          :class="activeTeamId === tid ? 'bg-[#7aa2f7]' : 'bg-[#686c78]'"
        />
      </button>
    </div>

    <div class="p-4 sm:p-5">
      <!-- Tactics Bar -->
      <div class="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          class="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer"
          :class="
            tacticsInfo?.type === 'synchro'
              ? 'bg-[#7bc49e]/14 text-[#96d4b3]'
              : tacticsInfo
                ? 'bg-[#b392d6]/14 text-[#c9b0e6]'
                : 'bg-[#23262f] text-[#9a9da8] hover:(bg-[#2b2f3a] text-[#e6e7eb])'
          "
          @click="isTacticsModalOpen = true"
        >
          <img
            v-if="tacticsInfo"
            :src="getAssetUrl(tacticsInfo.icon)"
            :alt="getLocalizedName(tacticsInfo.names, lang)"
            class="h-5 w-5 object-contain"
          />
          <span v-else class="i-lucide-sparkles text-sm" />
          <span class="whitespace-nowrap">
            <template v-if="tacticsInfo">
              {{ getLocalizedName(tacticsInfo.names, lang) }}
              <span v-if="tacticsInfo.implemented === false" class="ml-1 text-[11px] text-[#e5d296]">
                ({{ getLocalizedName(GAME_LABELS.unimplemented, lang) }})
              </span>
            </template>
            <template v-else>Tactics</template>
          </span>
        </button>

        <span class="text-[11px] text-[#686c78]">Click to edit · Drag or hold to swap</span>
      </div>

      <!-- 6 Circular Character Slots -->
      <div class="mt-4 grid grid-cols-3 justify-items-center gap-4 sm:grid-cols-6">
        <div
          v-for="idx in SLOT_INDICES"
          :key="idx"
          :data-team-slot="idx"
          role="button"
          tabindex="0"
          class="group relative flex h-19 w-19 items-center justify-center rounded-full transition-all duration-150 cursor-pointer sm:h-22 sm:w-22"
          :class="[
            activeSlots[idx].styleId
              ? 'bg-[#23262f] hover:ring-2 hover:ring-white/25'
              : 'border border-dashed border-white/[0.14] bg-white/[0.02] hover:(border-white/30 bg-white/[0.05])',
            draggingKey === String(idx) ? 'opacity-40 scale-95' : '',
            overKey === String(idx) ? 'ring-2 ring-[#7aa2f7] scale-105' : '',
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
            <span
              v-if="activeSlots[idx].rank !== null"
              class="pointer-events-none absolute -bottom-0.5 -left-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#14151a]/95 px-1 text-[11px] font-bold text-[#e6e7eb] ring-1 ring-white/15"
            >
              {{ activeSlots[idx].rank }}
            </span>
            <img
              v-if="activeSlots[idx].flower"
              :src="getAssetUrl('common/flower.webp')"
              alt="flower"
              class="pointer-events-none absolute -left-1 -top-1 h-5.5 w-5.5 object-contain"
            />
            <span
              v-if="activeSlots[idx].support?.styleId"
              class="pointer-events-none absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-[#1a1c22]"
              :class="activeSlots[idx].support.crucial ? 'bg-[#d88ca4]' : 'bg-[#7cc5c9]'"
              title="Resonance"
            />
          </template>
          <span
            v-else
            class="i-lucide-plus text-xl text-[#686c78] transition-colors group-hover:text-[#c8cbd4]"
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
