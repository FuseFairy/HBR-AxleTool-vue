<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import ActionSlotCard from '@/components/axle/ActionSlotCard.vue'
import { GAME_LABELS, OD_OPTIONS, OD_STYLES, TEAM_IDS, getLocalizedName } from '@/data/constants'
import { getState, getStyle } from '@/data/registry'
import { getAssetUrl } from '@/utils/assets'
import { useTeamStore } from '@/stores/team'
import { useAxleStore } from '@/stores/axle'
import { useUiStore } from '@/stores/ui'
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
const uiStore = useUiStore()
const settingStore = useSettingStore()

const lang = computed(() => settingStore.lang)
const showStateMenu = ref(false)
const stateMenuEl = ref(null)

const odPrefix = computed(() => (props.phase.od ? props.phase.od.slice(0, 3) : null))
const odStyle = computed(() => (odPrefix.value ? OD_STYLES[odPrefix.value] : null))

const isFrontEmpty = computed(() => props.phase.front.every((s) => !s.styleId))

const rowBgStyle = computed(() => {
  const base = props.phaseIndex % 2 === 1 ? 'rgba(255, 255, 255, 0.025)' : 'transparent'
  if (!odStyle.value) return { backgroundColor: base }
  return {
    backgroundColor: base,
    backgroundImage: `linear-gradient(90deg, ${odStyle.value.rowTint} 0%, transparent 48%)`,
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

// 1-click fill front 3 slots from active team's first 3 configured characters
function quickFillFront() {
  const tid = uiStore.activeTeamTab || 1
  const filled = teamStore
    .ensureTeam(tid)
    .slots.filter((s) => s.styleId !== null)
    .slice(0, 3)
  filled.forEach((slotCfg, idx) => {
    axleStore.setActionChar(props.turnIndex, props.phaseIndex, 'front', idx, tid, slotCfg.styleId)
  })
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
    class="relative px-4 py-3.5 transition-colors sm:px-5"
    :class="phase.type === 'extra' ? 'pl-7 sm:pl-9' : ''"
    :style="rowBgStyle"
  >
    <!-- Crisp 4px Left OD Bar -->
    <span v-if="odStyle" class="absolute bottom-2 left-1 top-2 w-1 rounded-full" :class="odStyle.bar" />

    <!-- Phase Controls Bar -->
    <div class="mb-3 flex flex-wrap items-center gap-1.5 sm:gap-2">
      <select
        :value="phase.od || ''"
        class="h-8.5 rounded-lg border px-2.5 text-[13px] font-semibold outline-none transition-colors cursor-pointer"
        :class="
          odStyle
            ? [odStyle.badge, 'bg-[#1a1c24]']
            : 'border-white/10 bg-[#252834] text-[#c8cbd4] hover:border-white/20'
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
        class="inline-flex h-8.5 items-center gap-1 rounded-lg border px-3 text-[13px] font-semibold transition-colors cursor-pointer"
        :class="
          phase.type === 'extra'
            ? 'border-[#999be6]/55 bg-[#999be6]/18 text-[#c3c5fa]'
            : 'border-white/8 bg-[#252834] text-[#9aa0b0] hover:text-white'
        "
        @click="toggleExtraType"
      >
        <span>↳ {{ getLocalizedName(GAME_LABELS.extraTurn, lang) }}</span>
      </button>

      <button
        type="button"
        class="inline-flex h-8.5 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-semibold transition-colors cursor-pointer"
        :class="
          phase.synchro
            ? 'border-[#5ce8c4]/55 bg-[#5ce8c4]/16 text-[#8cf2d8]'
            : 'border-white/8 bg-[#252834] text-[#9aa0b0] hover:text-white'
        "
        @click="axleStore.toggleSynchro(turnIndex, phaseIndex)"
      >
        <span class="i-lucide-users text-sm" />
        <span>{{ phase.synchro ? '6人同步' : '同步後衛' }}</span>
      </button>

      <button
        v-if="isFrontEmpty"
        type="button"
        class="inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-[#68a8f2]/35 bg-[#68a8f2]/12 px-3 text-[13px] font-semibold text-[#9bc6f7] transition-colors cursor-pointer hover:bg-[#68a8f2]/22"
        @click="quickFillFront"
      >
        <span class="i-lucide-wand-sparkles text-sm" />
        <span>Fill Team {{ uiStore.activeTeamTab }}</span>
      </button>

      <!-- State Trigger -->
      <div v-if="teamStateOptions.length" ref="stateMenuEl" class="relative">
        <button
          type="button"
          class="inline-flex h-8.5 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-semibold transition-colors cursor-pointer"
          :class="
            phase.states.length
              ? 'border-[#f5b762]/55 bg-[#f5b762]/18 text-[#ffd394]'
              : 'border-white/8 bg-[#252834] text-[#9aa0b0] hover:text-[#ffd394]'
          "
          @click="showStateMenu = !showStateMenu"
        >
          <span class="i-lucide-flame text-sm" />
          <span>State</span>
        </button>

        <div
          v-if="showStateMenu"
          class="absolute left-0 top-10 z-40 w-64 rounded-xl border border-white/12 bg-[#1c1f29] p-2.5 shadow-2xl"
        >
          <div class="mb-2 px-1 text-xs font-semibold text-[#ffd394]">Toggle State Event</div>
          <div class="flex flex-col gap-1">
            <button
              v-for="opt in teamStateOptions"
              :key="`${opt.teamId}:${opt.styleId}:${opt.stateId}`"
              type="button"
              class="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors cursor-pointer"
              :class="
                isStateSelected(opt) ? 'bg-[#f5b762]/18 text-[#ffd394]' : 'text-[#d5d7de] hover:bg-white/7'
              "
              @click="handleToggleState(opt)"
            >
              <img
                :src="getAssetUrl(opt.styleImg)"
                :alt="opt.styleName"
                class="h-8 w-8 shrink-0 rounded-full object-cover"
              />
              <div class="min-w-0 flex-1">
                <div class="truncate font-semibold">{{ opt.stateName }}</div>
                <div class="truncate text-xs text-[#8a8f9e]">T{{ opt.teamId }} · {{ opt.styleName }}</div>
              </div>
              <span v-if="isStateSelected(opt)" class="i-lucide-check shrink-0 text-base text-[#f5b762]" />
            </button>
          </div>
        </div>
      </div>
      <div class="ml-auto flex items-center gap-0.5">
        <button
          type="button"
          class="icon-btn"
          title="Duplicate Step"
          @click="axleStore.duplicatePhase(turnIndex, phaseIndex)"
        >
          <span class="i-lucide-copy text-sm" />
        </button>
        <button
          v-if="canRemovePhase"
          type="button"
          class="icon-btn hover:text-[#e87c7c]"
          title="Remove Step"
          @click="axleStore.removePhase(turnIndex, phaseIndex)"
        >
          <span class="i-lucide-x text-base" />
        </button>
      </div>
    </div>

    <!-- Off-slot State Strip -->
    <div v-if="stripStates.length" class="mb-3 flex flex-wrap items-center gap-2">
      <button
        v-for="ev in stripStates"
        :key="`${ev.teamId}:${ev.styleId}:${ev.stateId}`"
        type="button"
        class="inline-flex items-center gap-2 rounded-full border border-[#f5b762]/50 bg-[#f5b762]/14 py-1 pl-1 pr-3 text-xs font-semibold text-[#ffd394] hover:border-[#e87c7c] hover:text-[#e87c7c] cursor-pointer"
        title="Click to remove"
        @click="handleToggleState(ev)"
      >
        <img :src="getAssetUrl(ev.style.imgPath)" alt="" class="h-6 w-6 rounded-full object-cover" />
        <span>{{ getLocalizedName(ev.state.names, lang) }}</span>
        <span class="i-lucide-x text-xs opacity-75" />
      </button>
    </div>

    <!-- Front 3 Slots -->
    <div>
      <div v-if="phase.synchro" class="mb-2 text-xs font-semibold text-[#9aa0b0]">
        {{ getLocalizedName(GAME_LABELS.frontRow, lang) }}
      </div>
      <div class="grid grid-cols-1 gap-3 lg:grid-cols-3">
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
    <div v-if="phase.synchro" class="mt-3.5 border-t border-[#5ce1c6]/22 pt-3">
      <div class="mb-2 text-xs font-semibold text-[#7ae8ce]">
        {{ getLocalizedName(GAME_LABELS.synchroBack, lang) }}
      </div>
      <div class="grid grid-cols-1 gap-3 lg:grid-cols-3">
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
