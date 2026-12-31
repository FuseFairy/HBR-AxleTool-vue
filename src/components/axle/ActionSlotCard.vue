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
const rootEl = ref(null)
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

onMounted(() => document.addEventListener('pointerdown', handleDocumentPointerDown))
onBeforeUnmount(() => document.removeEventListener('pointerdown', handleDocumentPointerDown))
</script>

<template>
  <!-- Borderless flat slot: clean portrait + inline skill & target, zero visual boxing -->
  <div
    ref="rootEl"
    class="relative flex items-start gap-2.5 rounded-xl p-1.5 transition-all"
    :class="[
      isDragging ? 'opacity-40 scale-95' : '',
      isDragOver ? 'bg-[#7aa2f7]/12 ring-1 ring-[#7aa2f7]/60' : 'hover:bg-white/[0.03]',
    ]"
  >
    <!-- Circular Avatar -->
    <div
      :data-slot-key="`${phaseId}|${rowKey}:${slotIdx}`"
      role="button"
      tabindex="0"
      class="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-all cursor-pointer"
      :class="
        styleInfo
          ? 'bg-[#252832] hover:ring-2 hover:ring-white/25'
          : 'border border-dashed border-white/[0.14] bg-white/[0.02] hover:(border-white/30 bg-white/[0.05])'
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
      <span v-else class="i-lucide-plus text-base text-[#686c78]" />

      <button
        v-if="styleInfo?.forms"
        type="button"
        title="Switch Form"
        class="absolute -right-1 -top-1 flex h-5.5 w-5.5 items-center justify-center rounded-full bg-[#2a2e3a] text-[#e6e7eb] shadow cursor-pointer hover:bg-[#383d4d]"
        @pointerdown.stop
        @click.stop="axleStore.toggleActionForm(turnIndex, phaseIndex, rowKey, slotIdx)"
      >
        <span class="i-lucide-refresh-cw text-[10px]" />
      </button>
    </div>

    <!-- Right Controls -->
    <div class="flex min-w-0 flex-1 flex-col gap-1.5">
      <template v-if="styleInfo">
        <!-- Skill + Target + 1Damage + Clear -->
        <div class="flex items-center gap-1">
          <select
            v-model="slot.skillId"
            class="w-full min-w-0 flex-1 rounded-lg border-0 bg-[#23262f] px-2 py-1.5 text-xs text-[#e6e7eb] outline-none transition-colors focus:ring-1 focus:ring-[#7aa2f7]/60"
          >
            <option :value="null" class="bg-[#1e2028]">Skill...</option>
            <optgroup v-for="grp in skillGroups" :key="grp.key" :label="grp.label" class="bg-[#1e2028]">
              <option v-for="sk in grp.items" :key="sk.id" :value="sk.id" class="bg-[#1e2028]">
                {{ getLocalizedName(sk.names, lang) }} ({{ sk.sp }}SP)
              </option>
            </optgroup>
          </select>

          <button
            v-if="hasDamageLimit"
            type="button"
            title="1 Damage"
            class="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-lg transition-all cursor-pointer"
            :class="slot.is1Damage ? 'bg-[#dcc477]/20' : 'opacity-40 hover:opacity-85'"
            @click="slot.is1Damage = !slot.is1Damage"
          >
            <img :src="getAssetUrl('common/1damage.webp')" alt="1 Damage" class="h-5 w-5 object-contain" />
          </button>

          <button
            type="button"
            class="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-lg text-[#686c78] transition-colors cursor-pointer hover:(bg-white/[0.06] text-[#e07a7a])"
            title="Clear"
            @click="clearChar"
          >
            <span class="i-lucide-x text-xs" />
          </button>
        </div>

        <!-- Secondary Row: Target & State toggle -->
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            class="inline-flex max-w-full items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[11px] transition-colors cursor-pointer"
            :class="
              selectedTargetMeta
                ? 'bg-[#252832] text-[#d5d7de]'
                : 'text-[#686c78] hover:(bg-white/[0.06] text-[#9a9da8])'
            "
            @click="toggleTargetPicker"
          >
            <img
              v-if="selectedTargetMeta"
              :src="selectedTargetMeta.icon"
              alt=""
              class="h-4 w-4 shrink-0 rounded-full object-cover"
            />
            <span v-else class="i-lucide-crosshair text-[11px]" />
            <span class="truncate">{{ selectedTargetMeta ? selectedTargetMeta.name : 'Target' }}</span>
            <span
              v-if="slot.target"
              class="i-lucide-x text-[10px] text-[#878b96] hover:text-white"
              @click.stop="slot.target = null"
            />
          </button>

          <button
            v-for="st in availableStates"
            :key="st.id"
            type="button"
            class="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer"
            :class="
              isStateActive(st.id)
                ? 'bg-[#e2ab68]/20 text-[#e7bd86]'
                : 'text-[#878b96] hover:(bg-white/[0.06] text-[#e7bd86])'
            "
            @click="toggleState(st.id)"
          >
            <span class="i-lucide-flame text-[10px]" />
            <span>{{ getLocalizedName(st.names, lang) }}</span>
          </button>
        </div>
      </template>

      <button
        v-else
        type="button"
        class="self-start py-2.5 text-xs text-[#686c78] hover:text-[#9a9da8] cursor-pointer"
        @click="toggleCharPicker"
      >
        + Select character
      </button>
    </div>

    <!-- Inline 6-Char Quick Picker Popover -->
    <div
      v-if="openPopover === 'char'"
      class="absolute left-0 top-14 z-40 w-[min(17.5rem,calc(100vw-2.5rem))] rounded-xl border border-white/[0.08] bg-[#1e2028] p-2.5 shadow-2xl"
      @pointerdown.stop
    >
      <div v-if="teamsWithMembers.length > 1" class="mb-2 flex gap-1 border-b border-white/[0.06] pb-1.5">
        <button
          v-for="tid in teamsWithMembers"
          :key="tid"
          type="button"
          class="rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer"
          :class="
            pickerTeamId === tid ? 'bg-[#7aa2f7]/20 text-[#9bb9fa]' : 'text-[#878b96] hover:text-[#e6e7eb]'
          "
          @click="selectPickerTeam(tid)"
        >
          T{{ tid }}
        </button>
      </div>

      <div v-if="pickerMembers.length" class="grid grid-cols-3 gap-1.5">
        <button
          v-for="st in pickerMembers"
          :key="st.id"
          type="button"
          class="flex flex-col items-center gap-1 rounded-lg p-1.5 transition-colors cursor-pointer"
          :class="
            slot.styleId === st.id && slot.teamId === pickerTeamId
              ? 'bg-[#7aa2f7]/18 text-[#e6e7eb]'
              : 'text-[#c8cbd4] hover:bg-white/[0.07]'
          "
          @click="pickChar(st.id)"
        >
          <img
            :src="getAssetUrl(st.imgPath)"
            :alt="getLocalizedName(st.names, lang)"
            class="h-11 w-11 rounded-full object-cover"
          />
          <span class="w-full truncate text-center text-[10px]">
            {{ getLocalizedName(getCharacter(st.charId)?.names, lang) }}
          </span>
        </button>
      </div>
      <p v-else class="py-3 text-center text-xs text-[#686c78]">No characters in Team {{ pickerTeamId }}.</p>
    </div>

    <!-- Target Picker Popover -->
    <div
      v-if="openPopover === 'target'"
      class="absolute bottom-8 left-12 z-40 w-[min(17.5rem,calc(100vw-2.5rem))] rounded-xl border border-white/[0.08] bg-[#1e2028] p-2.5 shadow-2xl"
      @pointerdown.stop
    >
      <div class="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-[#686c78]">Enemy</div>
      <div class="mb-2.5 grid grid-cols-3 gap-1">
        <button
          v-for="c in CANCER_TARGETS"
          :key="c.id"
          type="button"
          class="flex flex-col items-center gap-1 rounded-lg p-1.5 text-[10px] transition-colors cursor-pointer"
          :class="
            slot.target === c.id ? 'bg-[#d88ca4]/20 text-[#e8b4c4]' : 'text-[#c8cbd4] hover:bg-white/[0.06]'
          "
          @click="pickTarget(c.id)"
        >
          <img :src="getAssetUrl(c.icon)" :alt="c.id" class="h-7.5 w-7.5 rounded-full object-cover" />
          <span class="truncate">{{ getLocalizedName(c.names, lang) }}</span>
        </button>
      </div>

      <div class="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-[#686c78]">
        Allies (T{{ slot.teamId }})
      </div>
      <div class="grid grid-cols-3 gap-1">
        <button
          v-for="ch in teamTargetChars"
          :key="ch.id"
          type="button"
          class="flex flex-col items-center gap-1 rounded-lg p-1.5 text-[10px] transition-colors cursor-pointer"
          :class="
            slot.target === ch.id ? 'bg-[#7aa2f7]/20 text-[#9bb9fa]' : 'text-[#c8cbd4] hover:bg-white/[0.06]'
          "
          @click="pickTarget(ch.id)"
        >
          <img :src="getAssetUrl(ch.iconPath)" :alt="ch.id" class="h-7.5 w-7.5 rounded-full object-cover" />
          <span class="w-full truncate text-center">{{ getLocalizedName(ch.names, lang) }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
