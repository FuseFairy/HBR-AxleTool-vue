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
  <article
    class="glass-card p-3 transition-shadow duration-200 hover:shadow-[0_0_0_1px_rgba(193,34,119,0.5),0_0_20px_rgba(240,152,199,0.22)] sm:p-4"
  >
    <!-- Turn Header -->
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
      <div class="flex flex-wrap items-center gap-2">
        <!-- Turn badge / inline override editor -->
        <div v-if="editingTurnNum" class="flex items-center gap-1">
          <span class="font-serif text-sm font-bold text-pink-200">T</span>
          <input
            v-model="turnNumInput"
            type="number"
            min="1"
            max="999"
            class="w-16 rounded-md border border-purple-400 bg-black/80 px-2 py-0.5 text-sm font-bold text-white outline-none"
            @keyup.enter="commitTurnNum"
            @keyup.esc="editingTurnNum = false"
            @blur="commitTurnNum"
          />
          <button
            v-if="entry.turnOverride != null"
            type="button"
            class="text-[11px] text-zinc-400 hover:text-white cursor-pointer"
            @mousedown.prevent="resetTurnOverride"
          >
            Auto
          </button>
        </div>
        <button
          v-else
          type="button"
          class="inline-flex items-center gap-1 rounded-xl border px-3 py-1 font-serif text-base font-bold transition-colors cursor-pointer"
          :class="
            entry.turnOverride != null
              ? 'border-amber-300/65 bg-amber-500/20 text-amber-100'
              : 'border-pink-300/40 bg-pink-400/15 text-pink-100 hover:border-pink-300/70'
          "
          title="Click to override turn number"
          @click="startEditTurnNum"
        >
          <span>T{{ turnNumber }}</span>
          <span class="i-lucide-pencil text-[11px] opacity-60" />
        </button>

        <!-- Quick add phase inside this turn -->
        <button
          type="button"
          class="pill-btn border-purple-300/35 bg-purple-500/15 text-purple-100 hover:bg-purple-500/30"
          @click="axleStore.addPhase(index, 'od')"
        >
          <span class="i-lucide-zap text-xs" />
          <span>+ OD</span>
        </button>
        <button
          type="button"
          class="pill-btn border-fuchsia-300/35 bg-fuchsia-500/15 text-fuchsia-100 hover:bg-fuchsia-500/30"
          @click="axleStore.addPhase(index, 'extra')"
        >
          <span class="i-lucide-plus text-xs" />
          <span>{{ getLocalizedName(GAME_LABELS.extraTurn, lang) }}</span>
        </button>
      </div>

      <!-- Turn controls -->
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
          <span class="i-lucide-corner-down-right text-sm" />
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

    <!-- Phases belonging to this Turn -->
    <div class="flex flex-col gap-2.5">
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
