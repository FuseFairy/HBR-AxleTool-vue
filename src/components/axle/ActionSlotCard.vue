<script setup>
import { computed, ref } from 'vue'
import FloatingPopover from '@/components/ui/FloatingPopover.vue'
import SkillPicker from '@/components/axle/SkillPicker.vue'
import {
  CANCER_TARGETS,
  CANCER_TARGET_MAP,
  DAMAGE_LIMIT_PASSIVE_ID,
  TEAM_IDS,
  getLocalizedName,
} from '@/data/constants'
import { getCharacter, getGroupedSkillsForStyle, getStyle, getStyleImgPath } from '@/data/registry'
import { getAssetUrl } from '@/utils/assets'
import { useTeamStore } from '@/stores/team'
import { useAxleStore } from '@/stores/axle'
import { useUiStore } from '@/stores/ui'
import { useSettingStore } from '@/stores/setting'

const props = defineProps({
  turnIndex: { type: Number, required: true },
  phaseIndex: { type: Number, required: true },
  phaseId: { type: String, required: true },
  rowKey: { type: String, required: true },
  slotIdx: { type: Number, required: true },
  slot: { type: Object, required: true },
  phaseStates: { type: Array, required: true },
  isDragging: { type: Boolean, default: false },
  isDragOver: { type: Boolean, default: false },
  suppressClick: { type: Boolean, default: false },
})

const emit = defineEmits(['pointerdown-avatar'])

const teamStore = useTeamStore()
const axleStore = useAxleStore()
const uiStore = useUiStore()
const settingStore = useSettingStore()

const lang = computed(() => settingStore.lang)
const avatarEl = ref(null)
const targetBtnEl = ref(null)
const openPopover = ref(null)

const styleInfo = computed(() => (props.slot.styleId ? getStyle(props.slot.styleId) : null))
const avatarImgPath = computed(() =>
  props.slot.styleId ? getStyleImgPath(props.slot.styleId, props.slot.activeFormId) : '',
)

const skillGroups = computed(() =>
  props.slot.styleId ? getGroupedSkillsForStyle(props.slot.styleId, props.slot.activeFormId) : [],
)

const teamSlotConfig = computed(() =>
  props.slot.teamId && props.slot.styleId
    ? teamStore.getTeamSlotByStyle(props.slot.teamId, props.slot.styleId)
    : null,
)

const hasDamageLimit = computed(
  () => teamSlotConfig.value?.passives?.includes(DAMAGE_LIMIT_PASSIVE_ID) || false,
)

const availableStates = computed(() => (styleInfo.value?.states || []).filter((st) => !st.global))

function isStateActive(stateId) {
  return props.phaseStates.some(
    (s) => s.teamId === props.slot.teamId && s.styleId === props.slot.styleId && s.stateId === stateId,
  )
}

function toggleState(stateId) {
  if (!props.slot.teamId || !props.slot.styleId) return
  axleStore.toggleStateEvent(props.turnIndex, props.phaseIndex, {
    teamId: props.slot.teamId,
    styleId: props.slot.styleId,
    stateId,
  })
}

const EMPTY_LIST = Object.freeze([])

const pickerTeamId = ref(props.slot.teamId || uiStore.pickerTeamTab || uiStore.activeTeamTab || 1)

const teamsWithMembers = computed(() => {
  if (openPopover.value !== 'char') return EMPTY_LIST
  return TEAM_IDS.filter((tid) => teamStore.teams[tid]?.slots.some((s) => s.styleId !== null))
})

const pickerMembers = computed(() => {
  if (openPopover.value !== 'char') return EMPTY_LIST
  const slots = teamStore.teams[pickerTeamId.value]?.slots || EMPTY_LIST
  const list = []
  for (const s of slots) {
    if (!s.styleId) continue
    const st = getStyle(s.styleId)
    if (st) list.push(st)
  }
  return list
})

function toggleCharPicker() {
  if (props.suppressClick) return
  if (openPopover.value === 'char') {
    openPopover.value = null
    return
  }
  const available = TEAM_IDS.filter((tid) => teamStore.teams[tid]?.slots.some((s) => s.styleId !== null))
  pickerTeamId.value =
    props.slot.teamId ||
    (available.includes(uiStore.pickerTeamTab)
      ? uiStore.pickerTeamTab
      : available[0] || uiStore.activeTeamTab || 1)
  openPopover.value = 'char'
}

function selectPickerTeam(tid) {
  pickerTeamId.value = tid
  uiStore.pickerTeamTab = tid
}

function pickChar(styleId) {
  uiStore.pickerTeamTab = pickerTeamId.value
  axleStore.setActionChar(
    props.turnIndex,
    props.phaseIndex,
    props.rowKey,
    props.slotIdx,
    pickerTeamId.value,
    styleId,
  )
  openPopover.value = null
}

function clearChar() {
  axleStore.setActionChar(props.turnIndex, props.phaseIndex, props.rowKey, props.slotIdx, null, null)
  openPopover.value = null
}

const teamTargetChars = computed(() => {
  if (openPopover.value !== 'target' || !props.slot.teamId) return EMPTY_LIST
  return teamStore
    .getTeamCharIds(props.slot.teamId)
    .map((cid) => getCharacter(cid))
    .filter(Boolean)
})

const selectedTargetMeta = computed(() => {
  const target = props.slot.target
  if (!target) return null
  const cancer = CANCER_TARGET_MAP.get(target)
  if (cancer) {
    return {
      name: getLocalizedName(cancer.names, lang.value),
      icon: getAssetUrl(cancer.icon),
    }
  }
  const ch = getCharacter(target)
  if (ch) {
    return {
      name: getLocalizedName(ch.names, lang.value),
      icon: getAssetUrl(ch.iconPath),
    }
  }
  return null
})

function toggleTargetPicker() {
  if (!props.slot.styleId) return
  openPopover.value = openPopover.value === 'target' ? null : 'target'
}

function pickTarget(targetId) {
  props.slot.target = props.slot.target === targetId ? null : targetId
  openPopover.value = null
}
</script>

<template>
  <div
    class="flex items-start gap-3 rounded-xl p-1.5 transition-all"
    :class="[
      isDragging ? 'opacity-35 scale-95' : '',
      isDragOver ? 'bg-rose-500/14 ring-1 ring-rose-400/70' : 'hover:bg-white/3',
    ]"
  >
    <!-- 56px Circular Draggable Avatar -->
    <div
      ref="avatarEl"
      :data-slot-key="`${phaseId}|${rowKey}:${slotIdx}`"
      role="button"
      tabindex="0"
      class="relative flex h-14 w-14 shrink-0 touch-none select-none items-center justify-center rounded-full transition-[transform,opacity,box-shadow,border-color] duration-150 cursor-grab active:cursor-grabbing"
      :class="
        styleInfo
          ? 'bg-[#1c1f2b] ring-1 ring-white/15 hover:ring-2 hover:ring-rose-400/70'
          : 'border border-dashed border-white/18 bg-white/3 hover:border-white/35 hover:bg-white/6'
      "
      @pointerdown="emit('pointerdown-avatar', $event, `${phaseId}|${rowKey}:${slotIdx}`)"
      @click="toggleCharPicker"
      @keydown.enter="toggleCharPicker"
      @keydown.space.prevent="toggleCharPicker"
    >
      <img
        v-if="avatarImgPath"
        :src="getAssetUrl(avatarImgPath)"
        :alt="getLocalizedName(styleInfo?.names, lang)"
        class="pointer-events-none h-full w-full rounded-full object-cover"
        draggable="false"
      />
      <span v-else class="i-lucide-plus text-xl text-zinc-500" />

      <button
        v-if="styleInfo?.forms"
        type="button"
        title="Switch Form"
        class="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border border-white/20 bg-[#262a3a] text-white shadow cursor-pointer hover:bg-[#343a50]"
        @pointerdown.stop
        @click.stop="axleStore.toggleActionForm(turnIndex, phaseIndex, rowKey, slotIdx)"
      >
        <span class="i-lucide-refresh-cw text-xs" />
      </button>
    </div>

    <!-- Right Column: SkillPicker + 1Damage + Clear + Target + Inline State -->
    <div class="flex min-w-0 flex-1 flex-col gap-1.5">
      <template v-if="styleInfo">
        <div class="flex items-center gap-1.5">
          <SkillPicker v-model="slot.skillId" :groups="skillGroups" :lang="lang" />

          <button
            v-if="hasDamageLimit"
            type="button"
            title="1 Damage"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all cursor-pointer"
            :class="
              slot.is1Damage
                ? 'border-amber-400/60 bg-amber-400/18'
                : 'border-white/8 bg-[#1c1f2b] opacity-50 hover:opacity-95'
            "
            @click="slot.is1Damage = !slot.is1Damage"
          >
            <img
              :src="getAssetUrl('common/1damage.webp')"
              alt="1 Damage"
              class="h-6 w-6 object-contain"
              draggable="false"
            />
          </button>

          <button
            type="button"
            class="flex h-10 w-8 shrink-0 items-center justify-center rounded-xl text-zinc-500 transition-colors cursor-pointer hover:bg-white/8 hover:text-rose-400"
            title="Clear character"
            @click="clearChar"
          >
            <span class="i-lucide-x text-sm" />
          </button>
        </div>

        <div class="flex min-h-7 flex-wrap items-center gap-1.5">
          <button
            ref="targetBtnEl"
            type="button"
            class="inline-flex h-7 max-w-full items-center gap-1.5 rounded-lg border px-2 text-xs font-medium transition-colors cursor-pointer"
            :class="
              selectedTargetMeta
                ? 'border-white/12 bg-[#222636] text-zinc-100 hover:border-white/22'
                : 'border-white/8 bg-white/3 text-zinc-400 hover:border-white/18 hover:bg-white/7 hover:text-zinc-200'
            "
            @click="toggleTargetPicker"
          >
            <img
              v-if="selectedTargetMeta"
              :src="selectedTargetMeta.icon"
              alt=""
              class="h-4 w-4 shrink-0 rounded-full object-cover"
            />
            <span v-else class="i-lucide-crosshair text-xs" />
            <span class="truncate">{{ selectedTargetMeta ? selectedTargetMeta.name : 'Target' }}</span>
            <span
              v-if="slot.target"
              class="i-lucide-x text-xs text-zinc-400 hover:text-white"
              @click.stop="slot.target = null"
            />
          </button>

          <button
            v-for="st in availableStates"
            :key="st.id"
            type="button"
            class="inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-xs font-semibold transition-colors cursor-pointer"
            :class="
              isStateActive(st.id)
                ? 'border-amber-400/55 bg-amber-400/18 text-amber-200'
                : 'border-white/8 bg-[#1c1f2b] text-zinc-400 hover:border-amber-400/40 hover:text-amber-200'
            "
            @click="toggleState(st.id)"
          >
            <span class="i-lucide-flame text-xs" />
            <span>{{ getLocalizedName(st.names, lang) }}</span>
          </button>
        </div>
      </template>

      <button
        v-else
        type="button"
        class="mt-2 self-start rounded-xl border border-dashed border-white/12 px-3 py-2 text-sm text-zinc-400 transition-colors cursor-pointer hover:border-white/25 hover:bg-white/4 hover:text-zinc-200"
        @click="toggleCharPicker"
      >
        + Select character
      </button>
    </div>

    <!-- Teleported 6-Char Quick Picker -->
    <FloatingPopover
      :open="openPopover === 'char'"
      :anchor-el="avatarEl"
      :width="304"
      @close="openPopover = null"
    >
      <div class="p-3">
        <div v-if="teamsWithMembers.length > 1" class="mb-2.5 flex gap-1 border-b border-white/8 pb-2">
          <button
            v-for="tid in teamsWithMembers"
            :key="tid"
            type="button"
            class="rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer"
            :class="pickerTeamId === tid ? 'bg-rose-500/20 text-rose-200' : 'text-zinc-400 hover:text-white'"
            @click="selectPickerTeam(tid)"
          >
            Team {{ tid }}
          </button>
        </div>

        <div v-if="pickerMembers.length" class="grid grid-cols-3 gap-2">
          <button
            v-for="st in pickerMembers"
            :key="st.id"
            type="button"
            class="flex flex-col items-center gap-1.5 rounded-xl p-2 transition-colors cursor-pointer"
            :class="
              slot.styleId === st.id && slot.teamId === pickerTeamId
                ? 'bg-rose-500/20 text-white ring-1 ring-rose-400/60'
                : 'text-zinc-200 hover:bg-white/8'
            "
            @click="pickChar(st.id)"
          >
            <img
              :src="getAssetUrl(st.imgPath)"
              :alt="getLocalizedName(st.names, lang)"
              class="h-13 w-13 rounded-full object-cover"
              draggable="false"
            />
            <span class="w-full truncate text-center text-xs">
              {{ getLocalizedName(getCharacter(st.charId)?.names, lang) }}
            </span>
          </button>
        </div>
        <p v-else class="py-3 text-center text-sm text-zinc-500">No characters in Team {{ pickerTeamId }}.</p>
      </div>
    </FloatingPopover>

    <!-- Teleported Target Picker -->
    <FloatingPopover
      :open="openPopover === 'target'"
      :anchor-el="targetBtnEl"
      :width="304"
      @close="openPopover = null"
    >
      <div class="p-3">
        <div class="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">Enemy</div>
        <div class="mb-3 grid grid-cols-3 gap-1.5">
          <button
            v-for="c in CANCER_TARGETS"
            :key="c.id"
            type="button"
            class="flex flex-col items-center gap-1 rounded-xl p-2 text-xs transition-colors cursor-pointer"
            :class="slot.target === c.id ? 'bg-rose-500/20 text-rose-200' : 'text-zinc-200 hover:bg-white/8'"
            @click="pickTarget(c.id)"
          >
            <img :src="getAssetUrl(c.icon)" :alt="c.id" class="h-9 w-9 rounded-full object-cover" />
            <span class="truncate">{{ getLocalizedName(c.names, lang) }}</span>
          </button>
        </div>

        <div class="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">Allies</div>
        <div class="grid grid-cols-3 gap-1.5">
          <button
            v-for="ch in teamTargetChars"
            :key="ch.id"
            type="button"
            class="flex flex-col items-center gap-1 rounded-xl p-2 text-xs transition-colors cursor-pointer"
            :class="slot.target === ch.id ? 'bg-rose-500/20 text-rose-200' : 'text-zinc-200 hover:bg-white/8'"
            @click="pickTarget(ch.id)"
          >
            <img :src="getAssetUrl(ch.iconPath)" :alt="ch.id" class="h-9 w-9 rounded-full object-cover" />
            <span class="w-full truncate text-center">{{ getLocalizedName(ch.names, lang) }}</span>
          </button>
        </div>
      </div>
    </FloatingPopover>
  </div>
</template>
