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
    .filter(Boolean)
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
  if (pos === 'left') return 'right-[80%] top-1/2 -translate-y-1/2'
  if (pos === 'right') return 'left-[80%] top-1/2 -translate-y-1/2'
  if (pos === 'top') return 'bottom-[80%] left-1/2 -translate-x-1/2'
  return ''
})
</script>

<template>
  <div class="flex min-w-0 items-center gap-2.5 px-1">
    <template v-if="visible">
      <div class="relative h-10.5 w-10.5 shrink-0">
        <img :src="styleImg" alt="" class="h-full w-full rounded-[11px] object-cover ring-1 ring-white/12" />
        <img
          v-if="show1Damage"
          :src="getAssetUrl('common/1damage.webp')"
          alt="1 Damage"
          class="absolute -bottom-1.5 -right-1.5 h-6 w-6 object-contain drop-shadow"
        />
      </div>

      <div class="flex min-w-0 flex-1 flex-col gap-0.5">
        <div v-if="slotStates.length" class="flex flex-wrap gap-1">
          <span
            v-for="st in slotStates"
            :key="st.id"
            class="inline-flex items-center rounded-full border border-[#ff9f0a]/45 bg-[#ff9f0a]/16 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-[#ffb340]"
          >
            {{ getLocalizedName(st.names, lang) }}
          </span>
        </div>

        <div class="flex items-center gap-1.5">
          <span
            v-if="skillName"
            class="min-w-0 break-words text-[13px] leading-snug"
            :class="isCommand ? 'text-[#8e8e93]' : 'text-[#f5f5f7] font-medium'"
          >
            {{ skillName }}
          </span>

          <span v-if="targetInfo" class="relative ml-auto inline-block h-7 w-7 shrink-0">
            <span
              v-if="targetInfo.badge"
              class="cancer-badge pointer-events-none absolute z-10 text-sm font-black leading-none text-[#ff8da3]"
              :class="badgePosClass"
            >
              {{ targetInfo.badge.text }}
            </span>
            <img
              :src="targetInfo.icon"
              alt=""
              class="h-full w-full rounded-full object-cover ring-1.5 ring-white/45"
            />
          </span>
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.cancer-badge {
  -webkit-text-stroke: 2.5px #161618;
  paint-order: stroke fill;
}
</style>
