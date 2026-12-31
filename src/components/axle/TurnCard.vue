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
      class="sticky top-13 z-20 flex flex-wrap items-center justify-between gap-2 rounded-t-2xl border-b border-white/8 bg-[#181b26]/95 px-4 py-2.5 backdrop-blur-xl"
    >
      <div class="flex flex-wrap items-center gap-2">
        <div v-if="editingTurnNum" class="flex items-center gap-1.5">
          <span class="font-serif text-base font-bold text-zinc-100">T</span>
          <input
            v-model="turnNumInput"
            type="number"
            min="1"
            max="999"
            class="w-16 rounded-lg bg-[#242838] px-2 py-1 text-sm font-bold text-white outline-none ring-1 ring-rose-400"
            @keyup.enter="commitTurnNum"
            @keyup.esc="editingTurnNum = false"
            @blur="commitTurnNum"
          />
          <button
            v-if="entry.turnOverride != null"
            type="button"
            class="text-xs text-rose-300 hover:underline cursor-pointer"
            @mousedown.prevent="resetTurnOverride"
          >
            Auto
          </button>
        </div>

        <button
          v-else
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xl border px-3 py-0.5 font-serif text-base font-bold transition-colors cursor-pointer"
          :class="
            entry.turnOverride != null
              ? 'border-amber-400/40 bg-amber-400/12 text-amber-200'
              : 'border-rose-400/25 bg-rose-500/12 text-rose-200 hover:border-rose-400/50'
          "
          title="Click to override turn number"
          @click="startEditTurnNum"
        >
          <span>T{{ turnNumber }}</span>
          <span class="i-lucide-pencil text-[11px] opacity-60" />
        </button>

        <span v-if="entry.phases.length > 1" class="text-xs font-medium text-zinc-500">
          {{ entry.phases.length }} steps
        </span>
      </div>

      <div class="flex items-center gap-0.5">
        <button
          type="button"
          class="icon-btn h-8 w-8"
          title="Move Up"
          :disabled="index === 0"
          @click="axleStore.moveEntry(index, -1)"
        >
          <span class="i-lucide-chevron-up text-lg" />
        </button>
        <button
          type="button"
          class="icon-btn h-8 w-8"
          title="Move Down"
          :disabled="index === total - 1"
          @click="axleStore.moveEntry(index, 1)"
        >
          <span class="i-lucide-chevron-down text-lg" />
        </button>
        <button
          type="button"
          class="icon-btn h-8 w-8"
          title="Insert Turn Below"
          @click="axleStore.insertTurnAfter(index, { copyPreviousFront: true })"
        >
          <span class="i-lucide-plus text-base" />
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
          class="icon-btn h-8 w-8 hover:text-rose-400"
          title="Delete Turn"
          @click="axleStore.removeEntry(index)"
        >
          <span class="i-lucide-trash-2 text-sm" />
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

    <!-- Bottom Quick-Add Phase Bar -->
    <div
      class="flex flex-wrap items-center gap-2 rounded-b-2xl border-t border-white/8 bg-[#181b26]/75 px-4 py-2.5"
    >
      <button
        type="button"
        class="inline-flex h-8 items-center justify-center gap-1.5 rounded-full border border-pink-400/35 bg-pink-500/12 px-3.5 text-xs font-semibold leading-none text-pink-200 transition-colors cursor-pointer hover:border-pink-400/55 hover:bg-pink-500/22 hover:text-pink-100 active:scale-95"
        @click="axleStore.addPhase(index, 'od')"
      >
        <span class="i-lucide-plus shrink-0 text-xs" />
        <span>OD</span>
      </button>
      <button
        type="button"
        class="inline-flex h-8 items-center justify-center gap-1.5 rounded-full border border-indigo-400/35 bg-indigo-500/12 px-3.5 text-xs font-semibold leading-none text-indigo-200 transition-colors cursor-pointer hover:border-indigo-400/55 hover:bg-indigo-500/22 hover:text-indigo-100 active:scale-95"
        @click="axleStore.addPhase(index, 'extra')"
      >
        <span class="i-lucide-plus shrink-0 text-xs" />
        <span>{{ getLocalizedName(GAME_LABELS.extraTurn, lang) }}</span>
      </button>
    </div>
  </article>
</template>
