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
  <section class="glass-card p-3 sm:p-4">
    <!-- Team Tabs -->
    <div class="grid grid-cols-3 gap-1.5 border-b border-white/12 pb-2.5 sm:grid-cols-6 sm:gap-2">
      <button
        v-for="tid in TEAM_IDS"
        :key="tid"
        type="button"
        class="relative flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 font-serif text-sm font-semibold transition-all cursor-pointer sm:text-base"
        :class="
          activeTeamId === tid
            ? 'bg-zinc-200 text-black shadow-md'
            : 'bg-white/6 text-zinc-200 hover:bg-white/15 hover:text-white'
        "
        @click="activeTeamId = tid"
      >
        <span>Team {{ tid }}</span>
        <span
          v-if="teamHasMember(tid)"
          class="h-1.5 w-1.5 rounded-full"
          :class="activeTeamId === tid ? 'bg-purple-600' : 'bg-purple-400'"
        />
      </button>
    </div>

    <!-- Tactics Bar -->
    <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
      <button
        type="button"
        class="inline-flex items-center gap-2.5 rounded-full border py-1 pl-1.5 pr-3.5 text-xs font-semibold transition-all cursor-pointer sm:text-sm"
        :class="
          tacticsInfo?.type === 'synchro'
            ? 'border-emerald-300/75 bg-emerald-500/15 text-emerald-100 shadow-[0_0_12px_rgba(28,184,152,0.28)]'
            : tacticsInfo
              ? 'border-purple-400/75 bg-purple-500/15 text-purple-100 shadow-[0_0_12px_rgba(157,73,206,0.28)]'
              : 'border-white/20 bg-white/5 text-zinc-200 hover:border-purple-300/60 hover:bg-white/12'
        "
        @click="isTacticsModalOpen = true"
      >
        <span
          class="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-white/20 bg-white/8"
        >
          <img
            v-if="tacticsInfo"
            :src="getAssetUrl(tacticsInfo.icon)"
            :alt="getLocalizedName(tacticsInfo.names, lang)"
            class="h-6 w-6 object-contain"
          />
          <span v-else class="i-lucide-sparkles text-base text-purple-300" />
        </span>
        <span class="whitespace-nowrap">
          <template v-if="tacticsInfo">
            {{ getLocalizedName(tacticsInfo.names, lang) }}
            <span v-if="tacticsInfo.implemented === false" class="ml-1 text-[11px] text-amber-200">
              ({{ getLocalizedName(GAME_LABELS.unimplemented, lang) }})
            </span>
          </template>
          <template v-else>Tactics</template>
        </span>
      </button>

      <span class="text-[11px] text-zinc-400"> Tap slot to edit · Drag / Hold to swap </span>
    </div>

    <!-- 6 Character Slots -->
    <div class="mt-3 grid grid-cols-3 justify-items-center gap-3 sm:grid-cols-6 sm:gap-4">
      <div
        v-for="idx in SLOT_INDICES"
        :key="idx"
        :data-team-slot="idx"
        role="button"
        tabindex="0"
        class="group relative flex h-20 w-20 items-center justify-center rounded-full border-2 transition-all cursor-pointer sm:h-24 sm:w-24 md:h-26 md:w-26"
        :class="[
          activeSlots[idx].styleId
            ? 'border-purple-400/65 bg-black/50 shadow-[0_0_12px_rgba(188,115,194,0.45)] hover:shadow-[0_0_18px_rgba(188,115,194,0.75)]'
            : 'border-dashed border-white/20 bg-white/5 hover:border-purple-300/60 hover:bg-white/12',
          draggingKey === String(idx) ? 'opacity-45 scale-95' : '',
          overKey === String(idx) ? 'ring-2 ring-cyan-300 scale-105' : '',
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
            class="h-full w-full rounded-full object-cover transition-transform duration-200 group-hover:scale-105"
          />
          <!-- Mini rank badge -->
          <span
            v-if="activeSlots[idx].rank !== null"
            class="pointer-events-none absolute -bottom-1 -left-1 flex h-5 min-w-5 items-center justify-center rounded-full border border-white/30 bg-black/85 px-1 text-[11px] font-bold text-zinc-100"
          >
            {{ activeSlots[idx].rank }}
          </span>
          <!-- Mini flower indicator -->
          <img
            v-if="activeSlots[idx].flower"
            :src="getAssetUrl('common/flower.webp')"
            alt="flower"
            class="pointer-events-none absolute -top-1 -left-1 h-5 w-5 object-contain drop-shadow"
          />
          <!-- Mini resonance indicator -->
          <span
            v-if="activeSlots[idx].support?.styleId"
            class="pointer-events-none absolute -bottom-1 -right-1 h-4 w-4 rounded-full border border-black"
            :class="activeSlots[idx].support.crucial ? 'bg-pink-400' : 'bg-cyan-300'"
            title="Resonance"
          />
        </template>
        <span v-else class="i-lucide-plus text-2xl text-zinc-400 transition-colors group-hover:text-white" />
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
