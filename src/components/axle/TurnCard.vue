<script setup>
import { computed, ref } from 'vue'
import TurnPhaseRow from '@/components/axle/TurnPhaseRow.vue'
import { GAME_LABELS, getLocalizedName } from '@/data/constants'
import { useAxleStore } from '@/stores/axle'
import { useSettingStore } from '@/stores/setting'

const props = defineProps({
  entry: { type: Object, required: true },
  index: { type: Number, required: true },
  total: { type: Number, required: true },
})

const axleStore = useAxleStore()
const settingStore = useSettingStore()

const lang = computed(() => settingStore.lang)
const turnNumber = computed(() => axleStore.turnNumberMap.get(props.entry.id) ?? 1)

const editingTurnNum = ref(false)
const turnNumInput = ref('')

function startEditTurnNum() {
  turnNumInput.value = String(turnNumber.value)
  editingTurnNum.value = true
}

function commitTurnNum() {
  const parsed = Number.parseInt(turnNumInput.value, 10)
  props.entry.turnOverride = Number.isFinite(parsed) && parsed > 0 ? parsed : null
  editingTurnNum.value = false
}

function resetTurnOverride() {
  props.entry.turnOverride = null
  editingTurnNum.value = false
}
</script>

<template>
  <article class="surface-card">
    <!-- Clean Sticky Turn Header -->
    <div
      class="sticky top-12 z-20 flex flex-wrap items-center justify-between gap-2 rounded-t-2xl border-b border-white/[0.06] bg-[#1d2028]/95 px-4 py-2 backdrop-blur-md"
    >
      <div class="flex flex-wrap items-center gap-1.5">
        <div v-if="editingTurnNum" class="flex items-center gap-1.5">
          <span class="font-serif text-sm font-bold text-[#e6e7eb]">T</span>
          <input
            v-model="turnNumInput"
            type="number"
            min="1"
            max="999"
            class="w-15 rounded-md bg-[#272b35] px-2 py-0.5 text-sm font-semibold text-[#e6e7eb] outline-none ring-1 ring-[#7aa2f7]/60"
            @keyup.enter="commitTurnNum"
            @keyup.esc="editingTurnNum = false"
            @blur="commitTurnNum"
          />
          <button
            v-if="entry.turnOverride != null"
            type="button"
            class="text-xs text-[#7aa2f7] hover:underline cursor-pointer"
            @mousedown.prevent="resetTurnOverride"
          >
            Auto
          </button>
        </div>

        <button
          v-else
          type="button"
          class="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-serif text-sm font-bold transition-colors cursor-pointer hover:bg-white/[0.07]"
          :class="entry.turnOverride != null ? 'text-[#e5d296]' : 'text-[#e6e7eb]'"
          title="Click to override turn number"
          @click="startEditTurnNum"
        >
          <span>T{{ turnNumber }}</span>
          <span class="i-lucide-pencil text-[11px] text-[#686c78]" />
        </button>

        <span class="mr-1 text-[11px] text-[#686c78]">· {{ entry.phases.length }}</span>

        <button type="button" class="ghost-pill" @click="axleStore.addPhase(index, 'od')">
          <span class="i-lucide-zap text-xs text-[#d88ca4]" />
          <span>OD</span>
        </button>
        <button type="button" class="ghost-pill" @click="axleStore.addPhase(index, 'extra')">
          <span class="i-lucide-corner-down-right text-xs text-[#999be6]" />
          <span>{{ getLocalizedName(GAME_LABELS.extraTurn, lang) }}</span>
        </button>
      </div>

      <div class="flex items-center gap-0.5">
        <button
          type="button"
          class="icon-btn h-7.5 w-7.5"
          title="Move Up"
          :disabled="index === 0"
          @click="axleStore.moveEntry(index, -1)"
        >
          <span class="i-lucide-chevron-up text-base" />
        </button>
        <button
          type="button"
          class="icon-btn h-7.5 w-7.5"
          title="Move Down"
          :disabled="index === total - 1"
          @click="axleStore.moveEntry(index, 1)"
        >
          <span class="i-lucide-chevron-down text-base" />
        </button>
        <button
          type="button"
          class="icon-btn h-7.5 w-7.5"
          title="Insert Turn Below"
          @click="axleStore.insertTurnAfter(index, { copyPreviousFront: true })"
        >
          <span class="i-lucide-plus text-sm" />
        </button>
        <button
          type="button"
          class="icon-btn h-7.5 w-7.5"
          title="Duplicate Turn"
          @click="axleStore.duplicateEntry(index)"
        >
          <span class="i-lucide-copy text-sm" />
        </button>
        <button
          type="button"
          class="icon-btn h-7.5 w-7.5 hover:text-[#e07a7a]"
          title="Delete Turn"
          @click="axleStore.removeEntry(index)"
        >
          <span class="i-lucide-trash-2 text-sm" />
        </button>
      </div>
    </div>

    <!-- Flat Horizontal Phase Rows (separated by subtle 1px hairlines, NO inner cards!) -->
    <div class="divide-y divide-white/[0.05]">
      <TurnPhaseRow
        v-for="(phase, pIdx) in entry.phases"
        :key="phase.id"
        :turn-index="index"
        :phase-index="pIdx"
        :phase="phase"
        :can-remove-phase="entry.phases.length > 1"
      />
    </div>
  </article>
</template>
