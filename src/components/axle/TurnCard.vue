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

const isCollapsed = ref(false)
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
      class="sticky top-14 z-20 flex flex-wrap items-center justify-between gap-2 border-b bg-[#181b26]/95 px-3.5 py-3 backdrop-blur-xl transition-[border-color,border-radius] duration-200 sm:px-4"
      :class="isCollapsed ? 'rounded-2xl border-transparent' : 'rounded-t-2xl border-white/8'"
    >
      <div class="flex flex-wrap items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          class="icon-btn h-8 w-8"
          :title="isCollapsed ? 'Expand Turn' : 'Collapse Turn'"
          :aria-expanded="!isCollapsed"
          @click="isCollapsed = !isCollapsed"
        >
          <span
            class="i-lucide-chevron-down text-base transition-transform duration-200 ease-out"
            :class="isCollapsed ? '-rotate-90' : ''"
          />
        </button>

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
          class="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-0.5 font-serif text-lg font-bold tracking-wide transition-colors cursor-pointer"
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

        <span v-if="isCollapsed || entry.phases.length > 1" class="text-xs font-medium text-zinc-500">
          {{ entry.phases.length }} {{ entry.phases.length === 1 ? 'step' : 'steps' }}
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

    <!-- Smooth Zero-JS CSS Grid Collapse Body -->
    <div
      class="grid transition-[grid-template-rows,opacity] duration-200 ease-out"
      :class="isCollapsed ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'"
    >
      <div class="overflow-hidden">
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
          <button type="button" class="btn-tint-pink" @click="axleStore.addPhase(index, 'od')">
            <span class="i-lucide-plus shrink-0 text-xs" />
            <span>OD</span>
          </button>
          <button type="button" class="btn-tint-indigo" @click="axleStore.addPhase(index, 'extra')">
            <span class="i-lucide-plus shrink-0 text-xs" />
            <span>{{ getLocalizedName(GAME_LABELS.extraTurn, lang) }}</span>
          </button>
        </div>
      </div>
    </div>
  </article>
</template>
