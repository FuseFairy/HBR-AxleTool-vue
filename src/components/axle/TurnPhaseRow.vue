<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import ActionSlotCard from '@/components/axle/ActionSlotCard.vue'
import { GAME_LABELS, OD_OPTIONS, OD_STYLES, TEAM_IDS, getLocalizedName } from '@/data/constants'
import { getState, getStyle } from '@/data/registry'
import { getAssetUrl } from '@/utils/assets'
import { useTeamStore } from '@/stores/team'
import { useAxleStore } from '@/stores/axle'
import { useSettingStore } from '@/stores/setting'
import { usePointerSwap } from '@/composables/usePointerSwap'

const props = defineProps({
  turnIndex: { type: Number, required: true },
  phaseIndex: { type: Number, required: true },
  phase: { type: Object, required: true },
  canRemovePhase: { type: Boolean, default: true },
})

const teamStore = useTeamStore()
const axleStore = useAxleStore()
const settingStore = useSettingStore()

const lang = computed(() => settingStore.lang)
const showStateMenu = ref(false)
const stateMenuEl = ref(null)

const odPrefix = computed(() => (props.phase.od ? props.phase.od.slice(0, 3) : null))
const odStyle = computed(() => (odPrefix.value ? OD_STYLES[odPrefix.value] : null))

// All characters in configured teams that possess state skills (e.g. 神威化, 鬼神化)
const teamStateOptions = computed(() => {
  const list = []
  for (const tid of TEAM_IDS) {
    const slots = teamStore.teams[tid]?.slots || []
    for (const s of slots) {
      if (!s.styleId) continue
      const st = getStyle(s.styleId)
      if (!st?.states?.length) continue
      for (const stateItem of st.states) {
        list.push({
          teamId: tid,
          styleId: st.id,
          stateId: stateItem.id,
          styleImg: st.imgPath,
          stateName: getLocalizedName(stateItem.names, lang.value),
          styleName: getLocalizedName(st.names, lang.value),
        })
      }
    }
  }
  return list
})

// Set of active acting (teamId + styleId) in this phase so we know which states are off-slot
const actingKeys = computed(() => {
  const set = new Set()
  for (const a of props.phase.front) {
    if (a.teamId && a.styleId) set.add(`${a.teamId}:${a.styleId}`)
  }
  if (props.phase.synchro) {
    for (const a of props.phase.back) {
      if (a.teamId && a.styleId) set.add(`${a.teamId}:${a.styleId}`)
    }
  }
  return set
})

// States whose owner is NOT currently in front/back slots -> displayed in the phase's top state strip
const stripStates = computed(() =>
  props.phase.states
    .filter((ev) => !actingKeys.value.has(`${ev.teamId}:${ev.styleId}`))
    .map((ev) => ({
      ...ev,
      style: getStyle(ev.styleId),
      state: getState(ev.stateId),
    }))
    .filter((ev) => ev.style && ev.state),
)

function isStateSelected(opt) {
  return props.phase.states.some(
    (s) => s.teamId === opt.teamId && s.styleId === opt.styleId && s.stateId === opt.stateId,
  )
}

function handleToggleState(opt) {
  axleStore.toggleStateEvent(props.turnIndex, props.phaseIndex, {
    teamId: opt.teamId,
    styleId: opt.styleId,
    stateId: opt.stateId,
  })
}

function handleOdChange(val) {
  const nextOd = val || null
  props.phase.od = nextOd
  if (nextOd && props.phase.type === 'normal') {
    props.phase.type = 'od'
  } else if (!nextOd && props.phase.type === 'od') {
    props.phase.type = 'normal'
  }
}

function toggleExtraType() {
  if (props.phase.type === 'extra') {
    props.phase.type = props.phase.od ? 'od' : 'normal'
  } else {
    props.phase.type = 'extra'
  }
}

// Pointer swap scoped strictly to this phase (supports front <-> back when synchro is on!)
const { draggingKey, overKey, suppressNextClick, handlePointerDown } = usePointerSwap({
  groupAttr: 'data-slot-key',
  onSwap: (fromKey, toKey) => {
    const [fromPhase, fromPos] = fromKey.split('|')
    const [toPhase, toPos] = toKey.split('|')
    if (fromPhase !== props.phase.id || toPhase !== props.phase.id) return
    const [fromRow, fromIdx] = fromPos.split(':')
    const [toRow, toIdx] = toPos.split(':')
    axleStore.swapActionSlots(
      props.turnIndex,
      props.phaseIndex,
      fromRow,
      Number(fromIdx),
      toRow,
      Number(toIdx),
    )
  },
})

function onDocPointerDown(e) {
  if (showStateMenu.value && stateMenuEl.value && !stateMenuEl.value.contains(e.target)) {
    showStateMenu.value = false
  }
}

onMounted(() => document.addEventListener('pointerdown', onDocPointerDown))
onBeforeUnmount(() => document.removeEventListener('pointerdown', onDocPointerDown))
</script>

<template>
  <div
    class="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 transition-colors sm:p-3"
    :class="odStyle ? ['border-l-3 border-r-3', odStyle.border] : ''"
  >
    <!-- Phase Controls Bar -->
    <div class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5">
        <!-- OD Select -->
        <select
          :value="phase.od || ''"
          class="rounded-lg border px-2 py-1 text-xs font-semibold outline-none transition-colors cursor-pointer"
          :class="
            odStyle
              ? [odStyle.badge, 'bg-black/75']
              : 'border-white/15 bg-black/60 text-zinc-300 hover:border-white/30'
          "
          @change="handleOdChange($event.target.value)"
        >
          <option value="">Normal</option>
          <option v-for="opt in OD_OPTIONS" :key="opt" :value="opt">{{ opt }}</option>
        </select>

        <!-- Extra Turn toggle -->
        <button
          type="button"
          class="pill-btn py-1"
          :class="
            phase.type === 'extra'
              ? 'border-fuchsia-400/75 bg-fuchsia-500/25 text-fuchsia-100'
              : 'border-white/12 bg-black/45 text-zinc-400 hover:text-zinc-100'
          "
          @click="toggleExtraType"
        >
          {{ getLocalizedName(GAME_LABELS.extraTurn, lang) }}
        </button>

        <!-- Synchro 3 <-> 6 toggle -->
        <button
          type="button"
          class="pill-btn py-1"
          :class="
            phase.synchro
              ? 'border-emerald-300/80 bg-emerald-500/22 text-emerald-100 shadow-[0_0_10px_rgba(28,184,152,0.28)]'
              : 'border-white/12 bg-black/45 text-zinc-300 hover:border-emerald-300/45 hover:text-emerald-100'
          "
          @click="axleStore.toggleSynchro(turnIndex, phaseIndex)"
        >
          <span class="i-lucide-users text-xs" />
          <span>{{ phase.synchro ? '6人同步' : '同步 +後衛' }}</span>
        </button>

        <!-- State trigger (only shown when at least one team member has state skills like 神威化/鬼神化) -->
        <div v-if="teamStateOptions.length" ref="stateMenuEl" class="relative">
          <button
            type="button"
            class="pill-btn border-amber-300/45 bg-amber-500/12 py-1 text-amber-200 hover:bg-amber-500/25"
            @click="showStateMenu = !showStateMenu"
          >
            <span class="i-lucide-flame text-xs" />
            <span>State</span>
          </button>

          <div
            v-if="showStateMenu"
            class="absolute left-0 top-9 z-40 w-60 rounded-xl border border-amber-300/40 bg-[#151419]/98 p-2 shadow-2xl backdrop-blur-md"
          >
            <div class="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-200/80">
              Toggle State Event
            </div>
            <div class="flex flex-col gap-1">
              <button
                v-for="opt in teamStateOptions"
                :key="`${opt.teamId}:${opt.styleId}:${opt.stateId}`"
                type="button"
                class="flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-xs transition-colors cursor-pointer"
                :class="
                  isStateSelected(opt)
                    ? 'border-amber-300/75 bg-amber-400/22 text-amber-100'
                    : 'border-white/10 bg-white/4 text-zinc-200 hover:bg-white/10'
                "
                @click="handleToggleState(opt)"
              >
                <img
                  :src="getAssetUrl(opt.styleImg)"
                  :alt="opt.styleName"
                  class="h-7 w-7 shrink-0 rounded-full object-cover"
                />
                <div class="min-w-0 flex-1">
                  <div class="truncate font-semibold">{{ opt.stateName }}</div>
                  <div class="truncate text-[10px] text-zinc-400">
                    T{{ opt.teamId }} · {{ opt.styleName }}
                  </div>
                </div>
                <span v-if="isStateSelected(opt)" class="i-lucide-check shrink-0 text-sm text-amber-300" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Phase Duplicate / Delete -->
      <div class="flex items-center gap-1">
        <button
          type="button"
          class="icon-btn h-7 w-7 text-zinc-400 hover:text-white"
          title="Duplicate Phase"
          @click="axleStore.duplicatePhase(turnIndex, phaseIndex)"
        >
          <span class="i-lucide-copy text-sm" />
        </button>
        <button
          v-if="canRemovePhase"
          type="button"
          class="icon-btn h-7 w-7 text-zinc-400 hover:text-rose-400"
          title="Delete Phase"
          @click="axleStore.removePhase(turnIndex, phaseIndex)"
        >
          <span class="i-lucide-x text-sm" />
        </button>
      </div>
    </div>

    <!-- Off-slot State Event Strip (e.g. char activated 神威化 without taking a main action slot) -->
    <div
      v-if="stripStates.length"
      class="mb-2.5 flex flex-wrap items-center gap-1.5 rounded-lg border border-amber-300/30 bg-amber-500/10 px-2.5 py-1.5"
    >
      <span class="text-[11px] font-semibold text-amber-200/90">State:</span>
      <button
        v-for="ev in stripStates"
        :key="`${ev.teamId}:${ev.styleId}:${ev.stateId}`"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-full border border-amber-300/55 bg-black/50 py-0.5 pl-1 pr-2 text-xs text-amber-100 hover:border-rose-400 cursor-pointer"
        title="Click to remove"
        @click="handleToggleState(ev)"
      >
        <img :src="getAssetUrl(ev.style.imgPath)" alt="" class="h-5 w-5 rounded-full object-cover" />
        <span>{{ getLocalizedName(ev.state.names, lang) }}</span>
        <span class="i-lucide-x text-[10px] text-amber-200/70" />
      </button>
    </div>

    <!-- Front Row (3 slots) -->
    <div>
      <div
        v-if="phase.synchro"
        class="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-purple-200/85"
      >
        <span class="h-1.5 w-1.5 rounded-full bg-purple-400" />
        {{ getLocalizedName(GAME_LABELS.frontRow, lang) }}
      </div>
      <div class="grid grid-cols-1 gap-2 md:grid-cols-3">
        <ActionSlotCard
          v-for="(slot, idx) in phase.front"
          :key="`front-${idx}`"
          :turn-index="turnIndex"
          :phase-index="phaseIndex"
          :phase-id="phase.id"
          row-key="front"
          :slot-idx="idx"
          :slot="slot"
          :phase-states="phase.states"
          :is-dragging="draggingKey === `${phase.id}|front:${idx}`"
          :is-drag-over="overKey === `${phase.id}|front:${idx}`"
          :suppress-click="suppressNextClick"
          @pointerdown-avatar="handlePointerDown"
        />
      </div>
    </div>

    <!-- Back Row (Synchro 3 slots) -->
    <div v-if="phase.synchro" class="mt-2.5 border-t border-dashed border-emerald-400/35 pt-2.5">
      <div class="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
        <span class="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        {{ getLocalizedName(GAME_LABELS.synchroBack, lang) }}
      </div>
      <div class="grid grid-cols-1 gap-2 md:grid-cols-3">
        <ActionSlotCard
          v-for="(slot, idx) in phase.back"
          :key="`back-${idx}`"
          :turn-index="turnIndex"
          :phase-index="phaseIndex"
          :phase-id="phase.id"
          row-key="back"
          :slot-idx="idx"
          :slot="slot"
          :phase-states="phase.states"
          :is-dragging="draggingKey === `${phase.id}|back:${idx}`"
          :is-drag-over="overKey === `${phase.id}|back:${idx}`"
          :suppress-click="suppressNextClick"
          @pointerdown-avatar="handlePointerDown"
        />
      </div>
    </div>
  </div>
</template>
