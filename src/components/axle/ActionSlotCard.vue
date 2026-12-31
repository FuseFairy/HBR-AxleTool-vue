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
  <div
    ref="rootEl"
    class="relative flex items-center gap-3 rounded-xl p-2 transition-all"
    :class="[
      isDragging ? 'opacity-40 scale-95' : '',
      isDragOver ? 'bg-[#68a8f2]/15 ring-1 ring-[#68a8f2]/70' : 'hover:bg-white/3',
    ]"
  >
    <!-- 56px Circular Portrait -->
    <div
      :data-slot-key="`${phaseId}|${rowKey}:${slotIdx}`"
      role="button"
      tabindex="0"
      class="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full transition-all cursor-pointer"
      :class="
        styleInfo
          ? 'bg-[#252834] ring-1 ring-white/15 hover:ring-2 hover:ring-[#68a8f2]/70'
          : 'border border-dashed border-white/18 bg-white/2 hover:(border-white/35 bg-white/5)'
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
      <span v-else class="i-lucide-plus text-xl text-[#7a8090]" />

      <button
        v-if="styleInfo?.forms"
        type="button"
        title="Switch Form"
        class="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border border-white/25 bg-[#2a2e3d] text-white shadow cursor-pointer hover:bg-[#3a4054]"
        @pointerdown.stop
        @click.stop="axleStore.toggleActionForm(turnIndex, phaseIndex, rowKey, slotIdx)"
      >
        <span class="i-lucide-refresh-cw text-xs" />
      </button>
    </div>

    <!-- Comfortable 14px Skill + Target + State controls -->
    <div class="flex min-w-0 flex-1 flex-col gap-1.5">
      <template v-if="styleInfo">
        <div class="flex items-center gap-1.5">
          <select
            v-model="slot.skillId"
            class="h-9.5 w-full min-w-0 flex-1 rounded-lg border border-white/10 bg-[#232630] px-2.5 text-sm text-[#f0f1f5] outline-none transition-colors focus:border-[#68a8f2]"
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
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-all cursor-pointer"
            :class="
              slot.is1Damage
                ? 'border-[#ebd06b]/70 bg-[#ebd06b]/20'
                : 'border-white/8 bg-[#232630] opacity-45 hover:opacity-90'
            "
            @click="slot.is1Damage = !slot.is1Damage"
          >
            <img :src="getAssetUrl('common/1damage.webp')" alt="1 Damage" class="h-6 w-6 object-contain" />
          </button>

          <button
            type="button"
            class="flex h-9 w-8 shrink-0 items-center justify-center rounded-lg text-[#8a8f9e] transition-colors cursor-pointer hover:(bg-white/7 text-[#e87c7c])"
            title="Clear"
            @click="clearChar"
          >
            <span class="i-lucide-x text-sm" />
          </button>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            class="inline-flex max-w-full items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium transition-colors cursor-pointer"
            :class="
              selectedTargetMeta
                ? 'bg-[#262a36] text-[#e6e7eb]'
                : 'text-[#8a8f9e] hover:(bg-white/6 text-[#d5d7de])'
            "
            @click="toggleTargetPicker"
          >
            <img
              v-if="selectedTargetMeta"
              :src="selectedTargetMeta.icon"
              alt=""
              class="h-4.5 w-4.5 shrink-0 rounded-full object-cover"
            />
            <span v-else class="i-lucide-crosshair text-xs" />
            <span class="truncate">{{ selectedTargetMeta ? selectedTargetMeta.name : 'Target' }}</span>
            <span
              v-if="slot.target"
              class="i-lucide-x text-xs text-[#9aa0b0] hover:text-white"
              @click.stop="slot.target = null"
            />
          </button>

          <button
            v-for="st in availableStates"
            :key="st.id"
            type="button"
            class="inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-semibold transition-colors cursor-pointer"
            :class="
              isStateActive(st.id)
                ? 'border-[#f5b762]/60 bg-[#f5b762]/20 text-[#ffd394]'
                : 'border-white/8 bg-[#232630] text-[#9aa0b0] hover:(border-[#f5b762]/40 text-[#ffd394])'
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
        class="self-start py-2 text-sm text-[#8a8f9e] hover:text-[#e6e7eb] cursor-pointer"
        @click="toggleCharPicker"
      >
        + Select character
      </button>
    </div>

    <!-- Inline 6-Char Quick Picker Popover -->
    <div
      v-if="openPopover === 'char'"
      class="absolute left-0 top-17 z-40 w-[min(19.5rem,calc(100vw-2.5rem))] rounded-2xl border border-white/12 bg-[#1c1f29] p-3 shadow-2xl"
      @pointerdown.stop
    >
      <div v-if="teamsWithMembers.length > 1" class="mb-2.5 flex gap-1 border-b border-white/7 pb-2">
        <button
          v-for="tid in teamsWithMembers"
          :key="tid"
          type="button"
          class="rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer"
          :class="pickerTeamId === tid ? 'bg-[#68a8f2]/20 text-[#a3ccfa]' : 'text-[#9aa0b0] hover:text-white'"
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
          class="flex flex-col items-center gap-1.5 rounded-xl p-2 transition-colors cursor-pointer"
          :class="
            slot.styleId === st.id && slot.teamId === pickerTeamId
              ? 'bg-[#68a8f2]/20 text-white ring-1 ring-[#68a8f2]/60'
              : 'text-[#d5d7de] hover:bg-white/7'
          "
          @click="pickChar(st.id)"
        >
          <img
            :src="getAssetUrl(st.imgPath)"
            :alt="getLocalizedName(st.names, lang)"
            class="h-13 w-13 rounded-full object-cover"
          />
          <span class="w-full truncate text-center text-xs">
            {{ getLocalizedName(getCharacter(st.charId)?.names, lang) }}
          </span>
        </button>
      </div>
      <p v-else class="py-3 text-center text-sm text-[#8a8f9e]">No characters in Team {{ pickerTeamId }}.</p>
    </div>

    <!-- Target Picker Popover -->
    <div
      v-if="openPopover === 'target'"
      class="absolute bottom-10 left-14 z-40 w-[min(19.5rem,calc(100vw-2.5rem))] rounded-2xl border border-white/12 bg-[#1c1f29] p-3 shadow-2xl"
      @pointerdown.stop
    >
      <div class="mb-2 text-xs font-semibold uppercase tracking-wider text-[#8a8f9e]">Enemy</div>
      <div class="mb-3 grid grid-cols-3 gap-1.5">
        <button
          v-for="c in CANCER_TARGETS"
          :key="c.id"
          type="button"
          class="flex flex-col items-center gap-1 rounded-xl p-2 text-xs transition-colors cursor-pointer"
          :class="slot.target === c.id ? 'bg-[#f08cae]/20 text-[#f7b5cc]' : 'text-[#d5d7de] hover:bg-white/7'"
          @click="pickTarget(c.id)"
        >
          <img :src="getAssetUrl(c.icon)" :alt="c.id" class="h-9 w-9 rounded-full object-cover" />
          <span class="truncate">{{ getLocalizedName(c.names, lang) }}</span>
        </button>
      </div>

      <div class="mb-2 text-xs font-semibold uppercase tracking-wider text-[#8a8f9e]">
        Allies (Team {{ slot.teamId }})
      </div>
      <div class="grid grid-cols-3 gap-1.5">
        <button
          v-for="ch in teamTargetChars"
          :key="ch.id"
          type="button"
          class="flex flex-col items-center gap-1 rounded-xl p-2 text-xs transition-colors cursor-pointer"
          :class="
            slot.target === ch.id ? 'bg-[#68a8f2]/20 text-[#a3ccfa]' : 'text-[#d5d7de] hover:bg-white/7'
          "
          @click="pickTarget(ch.id)"
        >
          <img :src="getAssetUrl(ch.iconPath)" :alt="ch.id" class="h-9 w-9 rounded-full object-cover" />
          <span class="w-full truncate text-center">{{ getLocalizedName(ch.names, lang) }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
