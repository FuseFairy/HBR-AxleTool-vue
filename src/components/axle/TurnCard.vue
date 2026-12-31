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
  <article class="apple-card">
    <!-- Sticky Turn Header (stays visible when scrolling through 20+ action mega-turns) -->
    <div
      class="sticky top-12 z-20 flex flex-wrap items-center justify-between gap-2 rounded-t-2xl border-b border-white/[0.08] bg-[#1c1c1e]/92 px-3.5 py-2.5 backdrop-blur-xl sm:px-4"
    >
      <div class="flex flex-wrap items-center gap-2">
        <div v-if="editingTurnNum" class="flex items-center gap-1.5">
          <span class="font-serif text-sm font-bold text-[#f5f5f7]">T</span>
          <input
            v-model="turnNumInput"
            type="number"
            min="1"
            max="999"
            class="w-16 rounded-lg border border-[#0a84ff] bg-[#161618] px-2 py-0.5 text-sm font-bold text-white outline-none"
            @keyup.enter="commitTurnNum"
            @keyup.esc="editingTurnNum = false"
            @blur="commitTurnNum"
          />
          <button
            v-if="entry.turnOverride != null"
            type="button"
            class="text-xs text-[#0a84ff] hover:underline cursor-pointer"
            @mousedown.prevent="resetTurnOverride"
          >
            Auto
          </button>
        </div>

        <button
          v-else
          type="button"
          class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-serif text-sm font-bold transition-colors cursor-pointer"
          :class="
            entry.turnOverride != null
              ? 'border-[#ffd60a]/55 bg-[#ffd60a]/15 text-[#ffd60a]'
              : 'border-white/[0.12] bg-[#2c2c2e] text-[#f5f5f7] hover:bg-[#3a3a3c]'
          "
          title="Click to override turn number"
          @click="startEditTurnNum"
        >
          <span>T{{ turnNumber }}</span>
          <span class="i-lucide-pencil text-[11px] text-[#8e8e93]" />
        </button>

        <span class="text-[11px] font-medium text-[#8e8e93]">
          {{ entry.phases.length }} {{ entry.phases.length === 1 ? 'action' : 'actions' }}
        </span>

        <button
          type="button"
          class="pill-btn border-white/[0.1] bg-[#2c2c2e] py-1 text-[#d1d1d6] hover:(bg-[#3a3a3c] text-white)"
          @click="axleStore.addPhase(index, 'od')"
        >
          <span class="i-lucide-zap text-xs text-[#ff6482]" />
          <span>+ OD</span>
        </button>
        <button
          type="button"
          class="pill-btn border-white/[0.1] bg-[#2c2c2e] py-1 text-[#d1d1d6] hover:(bg-[#3a3a3c] text-white)"
          @click="axleStore.addPhase(index, 'extra')"
        >
          <span class="i-lucide-corner-down-right text-xs text-[#5e5ce6]" />
          <span>{{ getLocalizedName(GAME_LABELS.extraTurn, lang) }}</span>
        </button>
      </div>

      <!-- Turn actions -->
      <div class="flex items-center gap-0.5">
        <button
          type="button"
          class="icon-btn h-8 w-8"
          title="Move Up"
          :disabled="index === 0"
          @click="axleStore.moveEntry(index, -1)"
        >
          <span class="i-lucide-chevron-up text-base" />
        </button>
        <button
          type="button"
          class="icon-btn h-8 w-8"
          title="Move Down"
          :disabled="index === total - 1"
          @click="axleStore.moveEntry(index, 1)"
        >
          <span class="i-lucide-chevron-down text-base" />
        </button>
        <button
          type="button"
          class="icon-btn h-8 w-8"
          title="Insert Turn Below"
          @click="axleStore.insertTurnAfter(index, { copyPreviousFront: true })"
        >
          <span class="i-lucide-plus text-sm" />
        </button>
        <button
          type="button"
          class="icon-btn h-8 w-8"
          title="Duplicate Turn"
          @click="axleStore.duplicateEntry(index)"
        >
          <span class="i-lucide-copy text-sm" />
        </button>
        <button
          type="button"
          class="icon-btn h-8 w-8 hover:text-[#ff453a]"
          title="Delete Turn"
          @click="axleStore.removeEntry(index)"
        >
          <span class="i-lucide-trash-2 text-sm" />
        </button>
      </div>
    </div>

    <!-- Separated Phase Cards -->
    <div class="flex flex-col gap-2.5 p-3 sm:p-3.5">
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
