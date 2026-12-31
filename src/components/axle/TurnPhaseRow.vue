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

const rowBgStyle = computed(() => {
  const base = props.phaseIndex % 2 === 1 ? 'rgba(255, 255, 255, 0.02)' : 'transparent'
  if (!odStyle.value) return { backgroundColor: base }
  return {
    backgroundColor: base,
    backgroundImage: `linear-gradient(90deg, ${odStyle.value.rowTint} 0%, transparent 45%)`,
  }
})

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
    class="relative px-3.5 py-3 transition-colors sm:px-4"
    :class="phase.type === 'extra' ? 'pl-6 sm:pl-8' : ''"
    :style="rowBgStyle"
  >
    <!-- Slender 3px Left Accent Rail (only when OD is set) -->
    <span v-if="odStyle" class="absolute bottom-2 left-1 top-2 w-[3px] rounded-full" :class="odStyle.bar" />

    <!-- Quiet Ghost Controls Strip -->
    <div class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1">
        <select
          :value="phase.od || ''"
          class="rounded-lg border-0 px-2 py-1 text-xs font-medium outline-none transition-colors cursor-pointer"
          :class="
            odStyle
              ? [odStyle.activeBg, 'bg-[#23262f]']
              : 'bg-transparent text-[#878b96] hover:(bg-white/[0.06] text-[#e6e7eb])'
          "
          @change="handleOdChange($event.target.value)"
        >
          <option value="" class="bg-[#1e2028] text-[#e6e7eb]">Normal</option>
          <option v-for="opt in OD_OPTIONS" :key="opt" :value="opt" class="bg-[#1e2028] text-[#e6e7eb]">
            {{ opt }}
          </option>
        </select>

        <button
          type="button"
          class="ghost-pill"
          :class="phase.type === 'extra' ? 'bg-[#999be6]/16 text-[#b3b5f0]' : ''"
          @click="toggleExtraType"
        >
          <span>↳ {{ getLocalizedName(GAME_LABELS.extraTurn, lang) }}</span>
        </button>

        <button
          type="button"
          class="ghost-pill"
          :class="phase.synchro ? 'bg-[#7cc5c9]/15 text-[#98d4d8]' : ''"
          @click="axleStore.toggleSynchro(turnIndex, phaseIndex)"
        >
          <span class="i-lucide-users text-xs" />
          <span>{{ phase.synchro ? '6人同步' : '同步後衛' }}</span>
        </button>

        <!-- State Trigger -->
        <div v-if="teamStateOptions.length" ref="stateMenuEl" class="relative">
          <button
            type="button"
            class="ghost-pill"
            :class="phase.states.length ? 'bg-[#e2ab68]/15 text-[#e7bd86]' : ''"
            @click="showStateMenu = !showStateMenu"
          >
            <span class="i-lucide-flame text-xs" />
            <span>State</span>
          </button>

          <div
            v-if="showStateMenu"
            class="absolute left-0 top-9 z-40 w-60 rounded-xl border border-white/[0.08] bg-[#1e2028] p-2 shadow-2xl"
          >
            <div class="mb-1.5 px-1 text-[10px] font-medium uppercase tracking-wider text-[#e2ab68]">
              State Event
            </div>
            <div class="flex flex-col gap-0.5">
              <button
                v-for="opt in teamStateOptions"
                :key="`${opt.teamId}:${opt.styleId}:${opt.stateId}`"
                type="button"
                class="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors cursor-pointer"
                :class="
                  isStateSelected(opt)
                    ? 'bg-[#e2ab68]/15 text-[#e7bd86]'
                    : 'text-[#c8cbd4] hover:bg-white/[0.06]'
                "
                @click="handleToggleState(opt)"
              >
                <img
                  :src="getAssetUrl(opt.styleImg)"
                  :alt="opt.styleName"
                  class="h-6.5 w-6.5 shrink-0 rounded-full object-cover"
                />
                <div class="min-w-0 flex-1">
                  <div class="truncate font-medium">{{ opt.stateName }}</div>
                  <div class="truncate text-[10px] text-[#686c78]">
                    T{{ opt.teamId }} · {{ opt.styleName }}
                  </div>
                </div>
                <span v-if="isStateSelected(opt)" class="i-lucide-check shrink-0 text-sm text-[#e2ab68]" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-0.5">
        <button
          type="button"
          class="icon-btn h-7 w-7"
          title="Duplicate"
          @click="axleStore.duplicatePhase(turnIndex, phaseIndex)"
        >
          <span class="i-lucide-copy text-xs" />
        </button>
        <button
          v-if="canRemovePhase"
          type="button"
          class="icon-btn h-7 w-7 hover:text-[#e07a7a]"
          title="Remove"
          @click="axleStore.removePhase(turnIndex, phaseIndex)"
        >
          <span class="i-lucide-x text-xs" />
        </button>
      </div>
    </div>

    <!-- Off-slot State Strip -->
    <div v-if="stripStates.length" class="mb-2.5 flex flex-wrap items-center gap-2">
      <button
        v-for="ev in stripStates"
        :key="`${ev.teamId}:${ev.styleId}:${ev.stateId}`"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-full bg-[#e2ab68]/14 py-0.5 pl-1 pr-2.5 text-xs text-[#e7bd86] hover:bg-[#e07a7a]/20 hover:text-[#e07a7a] cursor-pointer"
        title="Click to remove"
        @click="handleToggleState(ev)"
      >
        <img :src="getAssetUrl(ev.style.imgPath)" alt="" class="h-5 w-5 rounded-full object-cover" />
        <span>{{ getLocalizedName(ev.state.names, lang) }}</span>
        <span class="i-lucide-x text-[10px] opacity-70" />
      </button>
    </div>

    <!-- Front 3 Slots (borderless flat layout) -->
    <div>
      <div v-if="phase.synchro" class="mb-1.5 text-[11px] font-medium text-[#878b96]">
        {{ getLocalizedName(GAME_LABELS.frontRow, lang) }}
      </div>
      <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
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

    <!-- Synchro Back 3 Slots -->
    <div v-if="phase.synchro" class="mt-3 border-t border-white/[0.05] pt-3">
      <div class="mb-1.5 text-[11px] font-medium text-[#7cc5c9]">
        {{ getLocalizedName(GAME_LABELS.synchroBack, lang) }}
      </div>
      <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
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
