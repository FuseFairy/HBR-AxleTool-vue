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
    <!-- Sticky Turn Header -->
    <div
      class="sticky top-12 z-20 flex flex-wrap items-center justify-between gap-2 rounded-t-2xl border-b border-white/8 bg-[#21242e]/96 px-4 py-2.5 backdrop-blur-md"
    >
      <div class="flex flex-wrap items-center gap-2">
        <div v-if="editingTurnNum" class="flex items-center gap-1.5">
          <span class="font-serif text-base font-bold text-[#f2f3f7]">T</span>
          <input
            v-model="turnNumInput"
            type="number"
            min="1"
            max="999"
            class="w-16 rounded-lg bg-[#2a2e3b] px-2 py-1 text-sm font-bold text-white outline-none ring-1 ring-[#68a8f2]"
            @keyup.enter="commitTurnNum"
            @keyup.esc="editingTurnNum = false"
            @blur="commitTurnNum"
          />
          <button
            v-if="entry.turnOverride != null"
            type="button"
            class="text-xs text-[#68a8f2] hover:underline cursor-pointer"
            @mousedown.prevent="resetTurnOverride"
          >
            Auto
          </button>
        </div>

        <button
          v-else
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg px-2 py-0.5 font-serif text-lg font-bold transition-colors cursor-pointer hover:bg-white/8"
          :class="entry.turnOverride != null ? 'text-[#f2dc86]' : 'text-[#f0d0d4]'"
          title="Click to override turn number"
          @click="startEditTurnNum"
        >
          <span>T{{ turnNumber }}</span>
          <span class="i-lucide-pencil text-xs text-[#8a8f9e]" />
        </button>

        <span class="text-xs font-medium text-[#8a8f9e]">
          {{ entry.phases.length }} {{ entry.phases.length === 1 ? 'step' : 'steps' }}
        </span>
      </div>

      <div class="flex items-center gap-1">
        <button
          type="button"
          class="icon-btn"
          title="Move Up"
          :disabled="index === 0"
          @click="axleStore.moveEntry(index, -1)"
        >
          <span class="i-lucide-chevron-up text-lg" />
        </button>
        <button
          type="button"
          class="icon-btn"
          title="Move Down"
          :disabled="index === total - 1"
          @click="axleStore.moveEntry(index, 1)"
        >
          <span class="i-lucide-chevron-down text-lg" />
        </button>
        <button
          type="button"
          class="icon-btn"
          title="Insert Turn Below"
          @click="axleStore.insertTurnAfter(index, { copyPreviousFront: true })"
        >
          <span class="i-lucide-plus text-base" />
        </button>
        <button
          type="button"
          class="icon-btn"
          title="Duplicate Turn"
          @click="axleStore.duplicateEntry(index)"
        >
          <span class="i-lucide-copy text-base" />
        </button>
        <button
          type="button"
          class="icon-btn hover:text-[#e87c7c]"
          title="Delete Turn"
          @click="axleStore.removeEntry(index)"
        >
          <span class="i-lucide-trash-2 text-base" />
        </button>
      </div>
    </div>

    <!-- Flat Horizontal Phase Rows -->
    <div class="divide-y divide-white/7">
      <TurnPhaseRow
        v-for="(phase, pIdx) in entry.phases"
        :key="phase.id"
        :turn-index="index"
        :phase-index="pIdx"
        :phase="phase"
        :can-remove-phase="entry.phases.length > 1"
      />
    </div>

    <!-- Bottom Quick-Add Phase Bar (never have to scroll back up in mega-turns!) -->
    <div
      class="flex flex-wrap items-center gap-2 rounded-b-2xl border-t border-white/6 bg-[#1e212b]/70 px-4 py-2"
    >
      <span class="text-xs font-medium text-[#8a8f9e]">Add in T{{ turnNumber }}:</span>
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border border-white/8 bg-[#262936] px-3 py-1.5 text-xs font-semibold text-[#f5a7c2] transition-colors cursor-pointer hover:bg-[#2f3344]"
        @click="axleStore.addPhase(index, 'od')"
      >
        <span class="i-lucide-zap text-sm" />
        <span>+ OD</span>
      </button>
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-lg border border-white/8 bg-[#262936] px-3 py-1.5 text-xs font-semibold text-[#b3b6f5] transition-colors cursor-pointer hover:bg-[#2f3344]"
        @click="axleStore.addPhase(index, 'extra')"
      >
        <span class="i-lucide-corner-down-right text-sm" />
        <span>+ {{ getLocalizedName(GAME_LABELS.extraTurn, lang) }}</span>
      </button>
    </div>
  </article>
</template>
