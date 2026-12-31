<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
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
  rowKey: { type: String, required: true }, // 'front' | 'back'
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
const rootEl = ref(null)
const openPopover = ref(null) // 'char' | 'target' | null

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

const availableStates = computed(() => styleInfo.value?.states || [])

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

// Inline char picker state
const pickerTeamId = ref(props.slot.teamId || uiStore.pickerTeamTab || uiStore.activeTeamTab || 1)

const teamsWithMembers = computed(() =>
  TEAM_IDS.filter((tid) => teamStore.teams[tid]?.slots.some((s) => s.styleId !== null)),
)

const pickerMembers = computed(() => {
  const slots = teamStore.teams[pickerTeamId.value]?.slots || []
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
  const preferred =
    props.slot.teamId ||
    (teamsWithMembers.value.includes(uiStore.pickerTeamTab)
      ? uiStore.pickerTeamTab
      : teamsWithMembers.value[0] || uiStore.activeTeamTab || 1)
  pickerTeamId.value = preferred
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

// Target options: characters in same team + 3 cancer positions
const teamTargetChars = computed(() => {
  if (!props.slot.teamId) return []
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

function handleDocumentPointerDown(e) {
  if (openPopover.value && rootEl.value && !rootEl.value.contains(e.target)) {
    openPopover.value = null
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', handleDocumentPointerDown)
})
</script>

<template>
  <div
    ref="rootEl"
    class="relative flex flex-col gap-2 rounded-xl border p-2 transition-all"
    :class="[
      styleInfo ? 'border-white/12 bg-black/38' : 'border-dashed border-white/10 bg-black/20',
      isDragging ? 'opacity-45 scale-95' : '',
      isDragOver ? 'ring-2 ring-cyan-300 border-cyan-300/70' : '',
    ]"
  >
    <!-- Top row: Avatar + Quick actions (Form / State / Clear) -->
    <div class="flex items-center gap-2">
      <div
        :data-slot-key="`${phaseId}|${rowKey}:${slotIdx}`"
        role="button"
        tabindex="0"
        class="relative flex h-13 w-13 shrink-0 items-center justify-center rounded-full border-2 transition-all cursor-pointer sm:h-15 sm:w-15"
        :class="
          styleInfo
            ? 'border-sky-300/70 bg-zinc-900 shadow-[0_0_10px_rgba(126,156,204,0.45)] hover:shadow-[0_0_14px_rgba(126,156,204,0.8)]'
            : 'border-white/15 bg-white/5 hover:border-purple-300/60 hover:bg-white/12'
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
          class="h-full w-full rounded-full object-cover"
        />
        <span v-else class="i-lucide-plus text-xl text-zinc-400" />

        <!-- Dual form toggle button -->
        <button
          v-if="styleInfo?.forms"
          type="button"
          title="Switch Form"
          class="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border border-white/50 bg-zinc-900 text-white shadow cursor-pointer hover:bg-zinc-700"
          @pointerdown.stop
          @click.stop="axleStore.toggleActionForm(turnIndex, phaseIndex, rowKey, slotIdx)"
        >
          <span class="i-lucide-refresh-cw text-xs" />
        </button>
      </div>

      <div class="flex min-w-0 flex-1 flex-col gap-1">
        <div class="flex items-center justify-between gap-1">
          <span class="truncate text-xs font-semibold" :class="styleInfo ? 'text-zinc-100' : 'text-zinc-500'">
            {{ styleInfo ? getLocalizedName(styleInfo.names, lang) : `Slot ${slotIdx + 1}` }}
          </span>
          <button
            v-if="styleInfo"
            type="button"
            class="shrink-0 rounded p-0.5 text-zinc-400 hover:bg-white/10 hover:text-rose-300 cursor-pointer"
            title="Clear slot"
            @click="clearChar"
          >
            <span class="i-lucide-x text-xs" />
          </button>
        </div>

        <!-- Inline State Pills (e.g. 神威化 / 鬼神化) -->
        <div v-if="availableStates.length" class="flex flex-wrap gap-1">
          <button
            v-for="st in availableStates"
            :key="st.id"
            type="button"
            class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-all cursor-pointer"
            :class="
              isStateActive(st.id)
                ? 'border-amber-300/80 bg-amber-400/25 text-amber-100 shadow-[0_0_8px_rgba(251,191,36,0.35)]'
                : 'border-white/15 bg-white/5 text-zinc-300 hover:border-amber-300/50 hover:text-amber-100'
            "
            @click="toggleState(st.id)"
          >
            <span class="i-lucide-flame text-[11px]" />
            {{ getLocalizedName(st.names, lang) }}
          </button>
        </div>
        <span v-else-if="slot.teamId" class="text-[10px] text-zinc-400"> Team {{ slot.teamId }} </span>
      </div>
    </div>

    <!-- Skill select + 1 Damage toggle -->
    <div v-if="styleInfo" class="flex items-center gap-1.5">
      <select
        v-model="slot.skillId"
        class="w-full min-w-0 flex-1 rounded-lg border border-indigo-400/45 bg-black/80 px-2 py-1.5 text-xs text-white outline-none transition-colors focus:border-purple-400"
      >
        <option :value="null">-- Skill --</option>
        <optgroup v-for="grp in skillGroups" :key="grp.key" :label="grp.label">
          <option v-for="sk in grp.items" :key="sk.id" :value="sk.id">
            {{ getLocalizedName(sk.names, lang) }} ({{ sk.sp }}SP)
          </option>
        </optgroup>
      </select>

      <button
        v-if="hasDamageLimit"
        type="button"
        title="1 Damage"
        class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-all cursor-pointer"
        :class="
          slot.is1Damage
            ? 'border-amber-300/80 bg-amber-400/25 shadow-[0_0_8px_rgba(251,191,36,0.35)]'
            : 'border-white/15 bg-black/50 opacity-50 hover:opacity-90'
        "
        @click="slot.is1Damage = !slot.is1Damage"
      >
        <img :src="getAssetUrl('common/1damage.webp')" alt="1 Damage" class="h-6 w-6 object-contain" />
      </button>
    </div>

    <!-- Target quick trigger -->
    <button
      v-if="styleInfo"
      type="button"
      class="flex w-full items-center justify-between gap-2 rounded-lg border border-indigo-400/35 bg-black/70 px-2 py-1 text-left text-xs transition-colors cursor-pointer hover:border-purple-400/70"
      @click="toggleTargetPicker"
    >
      <span v-if="selectedTargetMeta" class="flex min-w-0 items-center gap-1.5 text-zinc-100">
        <img :src="selectedTargetMeta.icon" alt="" class="h-5 w-5 shrink-0 rounded-full object-cover" />
        <span class="truncate">{{ selectedTargetMeta.name }}</span>
      </span>
      <span v-else class="text-zinc-400">Target (optional)</span>
      <span
        v-if="slot.target"
        class="i-lucide-x shrink-0 text-xs text-zinc-400 hover:text-white"
        @click.stop="slot.target = null"
      />
      <span v-else class="i-lucide-crosshair shrink-0 text-xs text-zinc-500" />
    </button>

    <!-- Popover: Inline 6-Char Quick Picker -->
    <div
      v-if="openPopover === 'char'"
      class="absolute left-0 top-16 z-40 w-[min(18rem,calc(100vw-2.5rem))] rounded-xl border border-purple-400/45 bg-[#141318]/98 p-2.5 shadow-2xl backdrop-blur-md"
      @pointerdown.stop
    >
      <!-- Team switcher tabs if multiple teams configured -->
      <div v-if="teamsWithMembers.length > 1" class="mb-2 flex flex-wrap gap-1">
        <button
          v-for="tid in teamsWithMembers"
          :key="tid"
          type="button"
          class="rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer"
          :class="
            pickerTeamId === tid ? 'bg-purple-500 text-white' : 'bg-white/8 text-zinc-300 hover:bg-white/16'
          "
          @click="selectPickerTeam(tid)"
        >
          T{{ tid }}
        </button>
      </div>

      <div v-if="pickerMembers.length" class="grid grid-cols-3 gap-2">
        <button
          v-for="st in pickerMembers"
          :key="st.id"
          type="button"
          class="relative flex flex-col items-center gap-1 rounded-lg border p-1.5 transition-all cursor-pointer"
          :class="
            slot.styleId === st.id && slot.teamId === pickerTeamId
              ? 'border-purple-400 bg-purple-500/30'
              : 'border-white/10 bg-white/4 hover:border-purple-300/60 hover:bg-white/12'
          "
          @click="pickChar(st.id)"
        >
          <img
            :src="getAssetUrl(st.imgPath)"
            :alt="getLocalizedName(st.names, lang)"
            class="h-12 w-12 rounded-full object-cover"
          />
          <span class="w-full truncate text-center text-[10px] text-zinc-200">
            {{ getLocalizedName(getCharacter(st.charId)?.names, lang) }}
          </span>
        </button>
      </div>
      <p v-else class="py-3 text-center text-xs text-zinc-400">
        No characters in Team {{ pickerTeamId }}. Add them in Team Composition above.
      </p>
    </div>

    <!-- Popover: Visual Target Picker -->
    <div
      v-if="openPopover === 'target'"
      class="absolute bottom-11 left-0 z-40 w-[min(18rem,calc(100vw-2.5rem))] rounded-xl border border-indigo-400/50 bg-[#141318]/98 p-2.5 shadow-2xl backdrop-blur-md"
      @pointerdown.stop
    >
      <div class="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Enemy</div>
      <div class="mb-2.5 grid grid-cols-3 gap-1.5">
        <button
          v-for="c in CANCER_TARGETS"
          :key="c.id"
          type="button"
          class="flex flex-col items-center gap-1 rounded-lg border p-1.5 text-[10px] transition-all cursor-pointer"
          :class="
            slot.target === c.id
              ? 'border-rose-400 bg-rose-500/25 text-white'
              : 'border-white/10 bg-white/4 text-zinc-300 hover:bg-white/12'
          "
          @click="pickTarget(c.id)"
        >
          <img :src="getAssetUrl(c.icon)" :alt="c.id" class="h-8 w-8 rounded-full object-cover" />
          <span class="truncate">{{ getLocalizedName(c.names, lang) }}</span>
        </button>
      </div>

      <div class="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
        Allies (Team {{ slot.teamId }})
      </div>
      <div class="grid grid-cols-3 gap-1.5">
        <button
          v-for="ch in teamTargetChars"
          :key="ch.id"
          type="button"
          class="flex flex-col items-center gap-1 rounded-lg border p-1.5 text-[10px] transition-all cursor-pointer"
          :class="
            slot.target === ch.id
              ? 'border-cyan-300 bg-cyan-500/25 text-white'
              : 'border-white/10 bg-white/4 text-zinc-300 hover:bg-white/12'
          "
          @click="pickTarget(ch.id)"
        >
          <img :src="getAssetUrl(ch.iconPath)" :alt="ch.id" class="h-8 w-8 rounded-full object-cover" />
          <span class="w-full truncate text-center">{{ getLocalizedName(ch.names, lang) }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
