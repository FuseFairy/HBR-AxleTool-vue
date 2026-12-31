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

const cardTintStyle = computed(() => {
  if (!odStyle.value) return undefined
  return {
    backgroundImage: `linear-gradient(90deg, ${odStyle.value.tint} 0%, rgba(28, 28, 31, 0) 40%)`,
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
    class="relative flex rounded-xl border border-white/[0.08] bg-[#1c1c1f] transition-all"
    :class="phase.type === 'extra' ? 'ml-3 sm:ml-5 border-white/[0.1]' : ''"
    :style="cardTintStyle"
  >
    <!-- Crisp 4px Apple Calendar-style left accent bar -->
    <div
      class="w-1 shrink-0 rounded-l-xl"
      :class="odStyle ? odStyle.bar : phase.type === 'extra' ? 'bg-[#5e5ce6]' : 'bg-[#636366]'"
    />

    <div class="min-w-0 flex-1 p-2.5 sm:p-3">
      <!-- Phase Controls -->
      <div class="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-1.5">
          <select
            :value="phase.od || ''"
            class="rounded-full border px-2.5 py-1 text-xs font-semibold outline-none transition-colors cursor-pointer"
            :class="
              odStyle
                ? [odStyle.badge, 'bg-[#161618]']
                : 'border-white/[0.1] bg-[#2c2c2e] text-[#d1d1d6] hover:bg-[#3a3a3c]'
            "
            @change="handleOdChange($event.target.value)"
          >
            <option value="">Normal</option>
            <option v-for="opt in OD_OPTIONS" :key="opt" :value="opt">{{ opt }}</option>
          </select>

          <button
            type="button"
            class="pill-btn py-1"
            :class="
              phase.type === 'extra'
                ? 'border-[#5e5ce6]/70 bg-[#5e5ce6]/22 text-[#a5a4ff]'
                : 'border-white/[0.08] bg-[#2c2c2e] text-[#a1a1a6] hover:text-white'
            "
            @click="toggleExtraType"
          >
            <span>↳ {{ getLocalizedName(GAME_LABELS.extraTurn, lang) }}</span>
          </button>

          <button
            type="button"
            class="pill-btn py-1"
            :class="
              phase.synchro
                ? 'border-[#64d2ff]/60 bg-[#64d2ff]/16 text-[#64d2ff]'
                : 'border-white/[0.08] bg-[#2c2c2e] text-[#a1a1a6] hover:text-white'
            "
            @click="axleStore.toggleSynchro(turnIndex, phaseIndex)"
          >
            <span class="i-lucide-users text-xs" />
            <span>{{ phase.synchro ? '6人同步' : '+ 同步後衛' }}</span>
          </button>

          <!-- State Event Trigger -->
          <div v-if="teamStateOptions.length" ref="stateMenuEl" class="relative">
            <button
              type="button"
              class="pill-btn border-[#ff9f0a]/45 bg-[#ff9f0a]/12 py-1 text-[#ffb340] hover:bg-[#ff9f0a]/22"
              @click="showStateMenu = !showStateMenu"
            >
              <span class="i-lucide-flame text-xs" />
              <span>State</span>
            </button>

            <div
              v-if="showStateMenu"
              class="absolute left-0 top-9 z-40 w-60 rounded-2xl border border-white/[0.12] bg-[#1c1c1e]/98 p-2.5 shadow-[0_18px_48px_rgba(0,0,0,0.7)] backdrop-blur-xl"
            >
              <div class="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[#ff9f0a]">
                Toggle State Event
              </div>
              <div class="flex flex-col gap-1">
                <button
                  v-for="opt in teamStateOptions"
                  :key="`${opt.teamId}:${opt.styleId}:${opt.stateId}`"
                  type="button"
                  class="flex items-center gap-2 rounded-xl border px-2 py-1.5 text-left text-xs transition-colors cursor-pointer"
                  :class="
                    isStateSelected(opt)
                      ? 'border-[#ff9f0a]/60 bg-[#ff9f0a]/18 text-[#ffb340]'
                      : 'border-white/[0.06] bg-[#2c2c2e]/70 text-[#e5e5ea] hover:bg-[#3a3a3c]'
                  "
                  @click="handleToggleState(opt)"
                >
                  <img
                    :src="getAssetUrl(opt.styleImg)"
                    :alt="opt.styleName"
                    class="h-7 w-7 shrink-0 rounded-lg object-cover"
                  />
                  <div class="min-w-0 flex-1">
                    <div class="truncate font-semibold">{{ opt.stateName }}</div>
                    <div class="truncate text-[10px] text-[#8e8e93]">
                      T{{ opt.teamId }} · {{ opt.styleName }}
                    </div>
                  </div>
                  <span v-if="isStateSelected(opt)" class="i-lucide-check shrink-0 text-sm text-[#ff9f0a]" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-0.5">
          <button
            type="button"
            class="icon-btn h-7 w-7 text-[#8e8e93] hover:text-white"
            title="Duplicate Action"
            @click="axleStore.duplicatePhase(turnIndex, phaseIndex)"
          >
            <span class="i-lucide-copy text-xs" />
          </button>
          <button
            v-if="canRemovePhase"
            type="button"
            class="icon-btn h-7 w-7 text-[#8e8e93] hover:text-[#ff453a]"
            title="Delete Action"
            @click="axleStore.removePhase(turnIndex, phaseIndex)"
          >
            <span class="i-lucide-x text-xs" />
          </button>
        </div>
      </div>

      <!-- Off-slot State Event Strip -->
      <div
        v-if="stripStates.length"
        class="mb-2.5 flex flex-wrap items-center gap-1.5 rounded-xl border border-[#ff9f0a]/30 bg-[#ff9f0a]/10 px-2.5 py-1.5"
      >
        <span class="text-[11px] font-semibold text-[#ffb340]">State</span>
        <button
          v-for="ev in stripStates"
          :key="`${ev.teamId}:${ev.styleId}:${ev.stateId}`"
          type="button"
          class="inline-flex items-center gap-1.5 rounded-full border border-[#ff9f0a]/45 bg-[#161618] py-0.5 pl-1 pr-2 text-xs text-[#ffb340] hover:border-[#ff453a] cursor-pointer"
          title="Click to remove"
          @click="handleToggleState(ev)"
        >
          <img :src="getAssetUrl(ev.style.imgPath)" alt="" class="h-5 w-5 rounded-full object-cover" />
          <span>{{ getLocalizedName(ev.state.names, lang) }}</span>
          <span class="i-lucide-x text-[10px] opacity-70" />
        </button>
      </div>

      <!-- Front 3 -->
      <div>
        <div v-if="phase.synchro" class="mb-1.5 text-[11px] font-semibold text-[#a1a1a6]">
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

      <!-- Synchro Back 3 -->
      <div v-if="phase.synchro" class="mt-2.5 border-t border-dashed border-white/[0.1] pt-2.5">
        <div class="mb-1.5 flex items-center gap-1.5">
          <span
            class="rounded-full border border-[#64d2ff]/35 bg-[#64d2ff]/12 px-2 py-0.5 text-[10px] font-semibold leading-none text-[#64d2ff]"
          >
            {{ getLocalizedName(GAME_LABELS.synchroBack, lang) }}
          </span>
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
  </div>
</template>
