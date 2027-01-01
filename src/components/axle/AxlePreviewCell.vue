<script setup>
import { computed } from 'vue'
import { CANCER_TARGET_MAP, DAMAGE_LIMIT_PASSIVE_ID, getLocalizedName } from '@/data/constants'
import { getCharacter, getSkill, getState, getStyleImgPath, isCommandAction } from '@/data/registry'
import { getAssetUrl } from '@/utils/assets'
import { useTeamStore } from '@/stores/team'

const props = defineProps({
  slot: { type: Object, required: true },
  phaseStates: { type: Array, required: true },
  lang: { type: String, required: true },
})

const teamStore = useTeamStore()

const slotStates = computed(() => {
  if (!props.slot.teamId || !props.slot.styleId || !props.phaseStates.length) return []
  return props.phaseStates
    .filter((ev) => ev.teamId === props.slot.teamId && ev.styleId === props.slot.styleId)
    .map((ev) => getState(ev.stateId))
    .filter((st) => st && !st.global)
})

const visible = computed(() =>
  Boolean(props.slot.styleId && (props.slot.skillId || slotStates.value.length > 0)),
)

const styleImg = computed(() =>
  props.slot.styleId ? getAssetUrl(getStyleImgPath(props.slot.styleId, props.slot.activeFormId)) : '',
)

const show1Damage = computed(() => {
  if (!props.slot.is1Damage || !props.slot.teamId || !props.slot.styleId) return false
  const cfg = teamStore.getTeamSlotByStyle(props.slot.teamId, props.slot.styleId)
  return Boolean(cfg?.passives?.includes(DAMAGE_LIMIT_PASSIVE_ID))
})

const skillName = computed(() =>
  props.slot.skillId ? getLocalizedName(getSkill(props.slot.skillId)?.names, props.lang) : '',
)

const isCommand = computed(() =>
  props.slot.styleId && props.slot.skillId ? isCommandAction(props.slot.styleId, props.slot.skillId) : false,
)

const targetInfo = computed(() => {
  const targetId = props.slot.target
  if (!targetId) return null
  const cancer = CANCER_TARGET_MAP.get(targetId)
  if (cancer) {
    return { icon: getAssetUrl(cancer.icon), badge: cancer.badge }
  }
  const ch = getCharacter(targetId)
  if (ch) {
    return { icon: getAssetUrl(ch.iconPath), badge: null }
  }
  return null
})

const badgePosClass = computed(() => {
  const pos = targetInfo.value?.badge?.pos
  if (pos === 'left') return 'right-[78%] top-1/2 -translate-y-1/2'
  if (pos === 'right') return 'left-[78%] top-1/2 -translate-y-1/2'
  if (pos === 'top') return 'bottom-[78%] left-1/2 -translate-x-1/2'
  return ''
})
</script>

<template>
  <div class="flex min-w-0 items-center gap-3 px-2 py-0.5">
    <template v-if="visible">
      <div class="relative h-12 w-12 shrink-0">
        <img :src="styleImg" alt="" class="h-full w-full rounded-full object-cover ring-1 ring-white/15" />
        <img
          v-if="show1Damage"
          :src="getAssetUrl('common/1damage.webp')"
          alt="1 Damage"
          class="absolute -bottom-2 -right-2 h-7.5 w-7.5 object-contain drop-shadow-[0_0_5px_rgba(255,220,120,0.85)]"
        />
      </div>

      <div class="flex min-w-0 flex-1 flex-col items-center gap-1 text-center">
        <div v-if="slotStates.length" class="flex flex-wrap justify-center gap-1">
          <span
            v-for="st in slotStates"
            :key="st.id"
            class="rounded-full border border-[#f5b762]/55 bg-[#f5b762]/18 px-2 py-0.5 text-xs font-semibold leading-none text-[#ffd394]"
          >
            {{ getLocalizedName(st.names, lang) }}
          </span>
        </div>

        <div class="flex flex-wrap items-center justify-center gap-2">
          <span
            v-if="skillName"
            class="break-words leading-snug"
            :class="
              isCommand
                ? 'text-[15px] font-normal text-[#9a9eab]'
                : 'text-[17px] font-semibold text-[#f5f6fa]'
            "
          >
            {{ skillName }}
          </span>

          <span
            v-if="targetInfo"
            class="relative inline-block h-8.5 w-8.5 shrink-0"
            :class="{
              'ml-3': targetInfo.badge?.pos === 'left',
              'mr-3': targetInfo.badge?.pos === 'right',
              'mt-2': targetInfo.badge?.pos === 'top',
            }"
          >
            <span
              v-if="targetInfo.badge"
              class="pointer-events-none absolute z-10 text-base font-black leading-none text-[#fab6ba] [text-shadow:0_0_3px_#240817,0_0_6px_#240817]"
              :class="badgePosClass"
            >
              {{ targetInfo.badge.text }}
            </span>
            <img
              :src="targetInfo.icon"
              alt=""
              class="h-full w-full rounded-full object-cover ring-2 ring-white/65 shadow-[0_0_8px_rgba(255,255,255,0.45)]"
            />
          </span>
        </div>
      </div>
    </template>
  </div>
</template>
