<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import LoadingOverlay from '@/components/ui/LoadingOverlay.vue'
import AxlePreviewCell from '@/components/axle/AxlePreviewCell.vue'
import { EARRING_MAP, GAME_LABELS, OD_STYLES, SHOW_TAGS, getLocalizedName } from '@/data/constants'
import { getPassive, getSkill, getState, getStyle } from '@/data/registry'
import { getAssetUrl } from '@/utils/assets'
import { exportElementToJpg } from '@/utils/exportImage'
import { useTeamStore } from '@/stores/team'
import { useAxleStore } from '@/stores/axle'
import { useUiStore } from '@/stores/ui'
import { useSettingStore } from '@/stores/setting'
import { useToast } from '@/composables/useToast'

const emit = defineEmits(['close'])

const teamStore = useTeamStore()
const axleStore = useAxleStore()
const uiStore = useUiStore()
const settingStore = useSettingStore()
const toast = useToast()

const lang = computed(() => settingStore.lang)
const isDownloading = ref(false)
const showFilter = ref(false)
const filterEl = ref(null)
const captureEl = ref(null)

const availableTeams = computed(() => axleStore.usedTeams)

onMounted(() => {
  uiStore.showTeams = [...availableTeams.value]
  document.addEventListener('pointerdown', onDocPointerDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocPointerDown)
})

function onDocPointerDown(e) {
  if (showFilter.value && filterEl.value && !filterEl.value.contains(e.target)) {
    showFilter.value = false
  }
}

const tagSet = computed(() => new Set(uiStore.showTags))
const visibleTeams = computed(() => uiStore.showTeams.filter((tid) => availableTeams.value.includes(tid)))

const usedSkillsByTeam = computed(() => {
  const result = new Map()
  for (const tid of visibleTeams.value) {
    result.set(tid, axleStore.getUsedSkillsByTeam(tid))
  }
  return result
})

function getSortedUsedSkills(teamId, styleId) {
  const counts = usedSkillsByTeam.value.get(teamId)?.get(styleId)
  if (!counts) return []
  return [...counts.entries()]
    .map(([skillId, count]) => ({
      skillId,
      count,
      name: getLocalizedName(getSkill(skillId)?.names, lang.value),
    }))
    .filter((x) => x.name)
    .toSorted((a, b) => a.name.length - b.name.length)
}

function teamHasResonance(teamId) {
  return tagSet.value.has('resonance') && teamStore.ensureTeam(teamId).slots.some((s) => s.support?.styleId)
}

function teamHasPassives(teamId) {
  return tagSet.value.has('passive') && teamStore.ensureTeam(teamId).slots.some((s) => s.passives?.length > 0)
}

function parseOdMeta(od) {
  if (!od) return null
  const prefix = od.slice(0, 3)
  const style = OD_STYLES[prefix] || null
  const bonusMatch = od.match(/^OD\d+\/Bonus(\d+)$/)
  return {
    level: prefix,
    bonus: bonusMatch ? `Bonus ${bonusMatch[1]}` : null,
    style,
  }
}

function getPhaseCardStyle(phase) {
  const meta = parseOdMeta(phase.od)
  if (!meta?.style) return undefined
  return {
    backgroundImage: `linear-gradient(90deg, ${meta.style.tint} 0%, rgba(28, 28, 30, 0) 45%)`,
  }
}

function getOffSlotStates(phase) {
  if (!phase.states?.length) return []
  const acting = new Set()
  for (const a of phase.front) {
    if (a.teamId && a.styleId) acting.add(`${a.teamId}:${a.styleId}`)
  }
  if (phase.synchro) {
    for (const a of phase.back) {
      if (a.teamId && a.styleId) acting.add(`${a.teamId}:${a.styleId}`)
    }
  }
  return phase.states
    .filter((ev) => !acting.has(`${ev.teamId}:${ev.styleId}`))
    .map((ev) => ({
      ...ev,
      style: getStyle(ev.styleId),
      state: getState(ev.stateId),
    }))
    .filter((ev) => ev.style && ev.state)
}

async function handleDownload() {
  if (isDownloading.value || !axleStore.hasItems) return
  isDownloading.value = true
  try {
    await exportElementToJpg(captureEl.value, { teamStore, axleStore, settingStore })
    toast.success('Image downloaded!')
  } catch (err) {
    console.error(err)
    toast.error('Download failed. Please try using Chrome or Edge.')
  } finally {
    isDownloading.value = false
  }
}
</script>

<template>
  <LoadingOverlay :visible="isDownloading" text="Rendering JPG..." />
  <BaseModal max-width="max-w-5xl" full-height :dismissible="!isDownloading" @close="emit('close')">
    <template #header>
      <div class="flex items-center gap-2">
        <div ref="filterEl" class="relative">
          <button
            type="button"
            class="pill-btn border-white/[0.12] bg-[#2c2c2e] text-[#f5f5f7] hover:bg-[#3a3a3c]"
            @click="showFilter = !showFilter"
          >
            <span class="i-lucide-sliders-horizontal text-sm" />
            <span>Filter</span>
          </button>

          <div
            v-if="showFilter"
            class="absolute left-0 top-10 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-white/[0.12] bg-[#1c1c1e]/98 p-4 shadow-[0_18px_48px_rgba(0,0,0,0.65)] backdrop-blur-xl"
          >
            <div v-if="availableTeams.length" class="mb-3.5">
              <div class="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#a1a1a6]">Teams</div>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="tid in availableTeams"
                  :key="tid"
                  type="button"
                  class="rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer"
                  :class="
                    uiStore.showTeams.includes(tid)
                      ? 'border-[#0a84ff]/70 bg-[#0a84ff]/20 text-[#5eaeff]'
                      : 'border-white/[0.08] bg-[#2c2c2e] text-[#a1a1a6] hover:text-white'
                  "
                  @click="uiStore.toggleShowTeam(tid)"
                >
                  Team {{ tid }}
                </button>
              </div>
            </div>

            <div>
              <div class="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#a1a1a6]">
                Display Sections
              </div>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="tag in SHOW_TAGS"
                  :key="tag.id"
                  type="button"
                  class="rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer"
                  :class="
                    tagSet.has(tag.id)
                      ? 'border-[#0a84ff]/70 bg-[#0a84ff]/20 text-[#5eaeff]'
                      : 'border-white/[0.08] bg-[#2c2c2e] text-[#a1a1a6] hover:text-white'
                  "
                  @click="uiStore.toggleShowTag(tag.id)"
                >
                  {{ tag.label }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          class="pill-btn border-transparent bg-[#0a84ff] text-white hover:bg-[#3399ff]"
          :disabled="!axleStore.hasItems || isDownloading"
          @click="handleDownload"
        >
          <span class="i-lucide-download text-sm" />
          <span>Download JPG</span>
        </button>
      </div>
    </template>

    <div class="overflow-x-auto bg-[#09090b] p-3 sm:p-5">
      <div v-if="!axleStore.hasItems" class="flex flex-col items-center justify-center gap-3 py-16">
        <img :src="getAssetUrl('common/sleeping.webp')" alt="Empty" class="max-w-56 opacity-85" />
        <p class="text-sm text-[#a1a1a6]">No turns yet.</p>
      </div>

      <!-- Export Capture Root (Apple HIG Dark Mode Grouped Timeline) -->
      <div
        v-else
        id="show-axle"
        ref="captureEl"
        class="mx-auto flex min-w-[780px] max-w-[940px] flex-col gap-4 bg-[#09090b] px-4 py-5 text-[#f5f5f7]"
      >
        <!-- Title -->
        <div
          v-if="axleStore.axleName.trim()"
          class="pb-2 text-center font-xiaolai text-3xl tracking-wide text-[#f5f5f7]"
        >
          {{ axleStore.axleName.trim() }}
        </div>

        <!-- Team Summary Cards -->
        <div
          v-for="tid in visibleTeams"
          :key="tid"
          class="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#141417]"
        >
          <!-- Portraits + Tactics -->
          <div class="grid grid-cols-[104px_repeat(6,1fr)] items-center gap-2 px-3 py-3.5">
            <div class="flex flex-col items-center justify-center gap-1.5 text-center">
              <template v-if="teamStore.getTacticsInfo(tid)">
                <div
                  class="flex h-11 w-11 items-center justify-center rounded-full border bg-[#1c1c1e]"
                  :class="
                    teamStore.getTacticsInfo(tid).type === 'synchro'
                      ? 'border-[#30d158]/65'
                      : 'border-[#bf5af2]/65'
                  "
                >
                  <img
                    :src="getAssetUrl(teamStore.getTacticsInfo(tid).icon)"
                    alt=""
                    class="h-7 w-7 object-contain"
                  />
                </div>
                <span class="break-words text-[11px] font-medium leading-tight text-[#a1a1a6]">
                  {{ getLocalizedName(teamStore.getTacticsInfo(tid).names, lang) }}
                </span>
              </template>
              <span v-else class="text-xs font-semibold text-[#6e6e73]">Team {{ tid }}</span>
            </div>

            <div
              v-for="(slot, sIdx) in teamStore.ensureTeam(tid).slots"
              :key="sIdx"
              class="flex justify-center"
            >
              <div v-if="slot.styleId && getStyle(slot.styleId)" class="relative h-19 w-19">
                <img
                  :src="getAssetUrl(getStyle(slot.styleId).imgPath)"
                  alt=""
                  class="h-full w-full rounded-2xl object-cover ring-1 ring-white/12"
                />
                <span
                  v-if="tagSet.has('rank')"
                  class="absolute -bottom-1 -left-1 rounded-md border border-white/15 bg-[#161618]/95 px-1.5 py-0.5 text-xs font-bold leading-none text-[#f5f5f7]"
                >
                  {{ slot.rank ?? 0 }}
                </span>
                <img
                  v-if="tagSet.has('rank') && slot.flower"
                  :src="getAssetUrl('common/flower.webp')"
                  alt=""
                  class="absolute -left-2 -top-2 h-6.5 w-6.5 object-contain"
                />
                <span
                  v-if="tagSet.has('spiritual') && slot.spiritual !== null"
                  class="absolute -right-1 -top-1 rounded-md bg-[#161618]/95 px-1 py-0.5 text-[11px] font-bold leading-none text-[#64d2ff]"
                >
                  +{{ slot.spiritual }}
                </span>
                <span
                  v-if="tagSet.has('reincarnation') && slot.reincarnation !== null"
                  class="absolute -bottom-1 -right-1 rounded-md bg-[#161618]/95 px-1 py-0.5 text-[11px] font-bold leading-none text-[#ffd60a]"
                >
                  {{ slot.reincarnation }}
                </span>
                <img
                  v-if="tagSet.has('earring') && slot.earring && EARRING_MAP.get(slot.earring)"
                  :src="getAssetUrl(EARRING_MAP.get(slot.earring).icon)"
                  alt=""
                  class="absolute right-0 top-1/2 h-6 w-6 -translate-y-1/2 translate-x-1/4 object-contain drop-shadow"
                />
              </div>
            </div>
          </div>

          <!-- Resonance -->
          <div
            v-if="teamHasResonance(tid)"
            class="grid grid-cols-[104px_repeat(6,1fr)] items-center gap-2 border-t border-white/[0.06] px-3 py-2.5"
          >
            <div class="text-center text-xs font-semibold text-[#64d2ff]">Resonance</div>
            <div
              v-for="(slot, sIdx) in teamStore.ensureTeam(tid).slots"
              :key="sIdx"
              class="flex justify-center"
            >
              <div v-if="slot.support?.styleId && getStyle(slot.support.styleId)" class="relative h-13 w-13">
                <img
                  :src="getAssetUrl(getStyle(slot.support.styleId).imgPath)"
                  alt=""
                  class="h-full w-full rounded-full object-cover"
                  :class="
                    slot.support.crucial
                      ? 'ring-2 ring-[#ff6482] shadow-[0_0_12px_rgba(255,100,130,0.65)]'
                      : 'ring-1 ring-[#64d2ff]/50'
                  "
                />
                <span
                  v-if="tagSet.has('rank')"
                  class="absolute -bottom-1 -left-0.5 rounded bg-[#161618]/95 px-1 text-[11px] font-bold text-[#f5f5f7]"
                >
                  {{ slot.support.rank ?? 0 }}
                </span>
              </div>
              <span v-else-if="slot.styleId" class="text-xs text-[#6e6e73]">—</span>
            </div>
          </div>

          <!-- Passive Skill -->
          <div
            v-if="teamHasPassives(tid)"
            class="grid grid-cols-[104px_repeat(6,1fr)] items-center gap-2 border-t border-white/[0.06] px-3 py-2.5"
          >
            <div class="text-center text-xs font-semibold leading-tight text-[#a1a1a6]">
              Passive<br />Skill
            </div>
            <div
              v-for="(slot, sIdx) in teamStore.ensureTeam(tid).slots"
              :key="sIdx"
              class="flex flex-col items-center gap-1 text-center text-[11px] text-[#64d2ff]"
            >
              <span v-for="pid in slot.passives" :key="pid" class="break-words leading-snug">
                {{ getLocalizedName(getPassive(pid)?.names, lang) }}
              </span>
            </div>
          </div>

          <!-- Used Skills Summary -->
          <div
            v-if="tagSet.has('skill')"
            class="grid grid-cols-[104px_repeat(6,1fr)] items-start gap-2 border-t border-white/[0.06] bg-[#1a1a1e] px-3 py-3"
          >
            <div class="pt-0.5 text-center text-xs font-semibold text-[#a1a1a6]">Skills</div>
            <div
              v-for="(slot, sIdx) in teamStore.ensureTeam(tid).slots"
              :key="sIdx"
              class="flex flex-col items-center gap-1 text-center text-[11.5px] text-[#d1d1d6]"
            >
              <template v-if="slot.styleId">
                <span
                  v-for="used in getSortedUsedSkills(tid, slot.styleId)"
                  :key="used.skillId"
                  class="break-words leading-snug"
                >
                  {{ used.name
                  }}<span v-if="used.count > 1" class="ml-0.5 text-[#a1a1a6]">[{{ used.count }}]</span>
                </span>
              </template>
            </div>
          </div>
        </div>

        <!-- Axle Timeline (Separated Turn Groups + Separated Action Cards with Apple Accent Bars) -->
        <div v-if="tagSet.has('axle')" class="flex flex-col gap-3.5">
          <template v-for="entry in axleStore.items" :key="entry.id">
            <!-- Switch Divider -->
            <div v-if="entry.kind === 'switch'" class="flex items-center gap-3 px-2 py-1">
              <div class="h-px flex-1 bg-[#ffd60a]/30" />
              <span
                class="rounded-full border border-[#ffd60a]/45 bg-[#ffd60a]/12 px-4 py-1 font-xiaolai text-lg font-bold italic text-[#ffd60a]"
              >
                Switch
              </span>
              <div class="h-px flex-1 bg-[#ffd60a]/30" />
            </div>

            <!-- Turn Grouped Container -->
            <section v-else class="overflow-hidden rounded-2xl border border-white/[0.09] bg-[#121215]">
              <!-- Turn Header -->
              <div
                class="flex items-center justify-between border-b border-white/[0.07] bg-[#1c1c1e] px-4 py-2"
              >
                <span class="font-serif text-base font-bold tracking-wide text-[#f5f5f7]">
                  T{{ axleStore.turnNumberMap.get(entry.id) }}
                </span>
                <span class="text-[11px] font-medium text-[#8e8e93]">
                  {{ entry.phases.length }}
                  {{ entry.phases.length === 1 ? 'action' : 'actions' }}
                </span>
              </div>

              <!-- Separated Phase Cards (physical gap prevents adjacent OD colors from ever merging!) -->
              <div class="flex flex-col gap-2 p-2.5">
                <div
                  v-for="phase in entry.phases"
                  :key="phase.id"
                  class="relative flex overflow-hidden rounded-xl border border-white/[0.07] bg-[#1c1c1f]"
                  :class="phase.type === 'extra' ? 'ml-4 border-white/[0.09]' : ''"
                  :style="getPhaseCardStyle(phase)"
                >
                  <!-- Left Accent Indicator Bar (Apple Calendar style) -->
                  <div
                    class="w-1 shrink-0"
                    :class="
                      parseOdMeta(phase.od)?.style
                        ? parseOdMeta(phase.od).style.bar
                        : phase.type === 'extra'
                          ? 'bg-[#5e5ce6]'
                          : 'bg-[#636366]'
                    "
                  />

                  <!-- Card Body -->
                  <div class="flex min-w-0 flex-1 items-stretch">
                    <!-- Left Phase Context Column (always visible even in 25-action mega-turns) -->
                    <div
                      class="flex w-[104px] shrink-0 flex-col items-center justify-center gap-1 border-r border-white/[0.06] px-2 py-2.5 text-center"
                    >
                      <template v-if="parseOdMeta(phase.od)">
                        <span
                          class="rounded-full border px-2 py-0.5 text-[11px] font-bold leading-none"
                          :class="parseOdMeta(phase.od).style?.badge"
                        >
                          {{ parseOdMeta(phase.od).level }}
                        </span>
                        <span
                          v-if="parseOdMeta(phase.od).bonus"
                          class="text-[11px] font-semibold leading-tight text-[#e5e5ea]"
                        >
                          {{ parseOdMeta(phase.od).bonus }}
                        </span>
                      </template>

                      <span
                        v-if="phase.type === 'extra'"
                        class="inline-flex items-center gap-0.5 rounded-full bg-white/[0.07] px-2 py-0.5 text-[10px] font-semibold text-[#c7c7cc]"
                      >
                        ↳ {{ getLocalizedName(GAME_LABELS.extraTurn, lang) }}
                      </span>

                      <span
                        v-if="!phase.od && phase.type !== 'extra'"
                        class="font-serif text-xs font-bold text-[#a1a1a6]"
                      >
                        T{{ axleStore.turnNumberMap.get(entry.id) }}
                      </span>
                    </div>

                    <!-- Right Actions Area -->
                    <div class="flex min-w-0 flex-1 flex-col justify-center gap-2 px-3 py-2.5">
                      <!-- Off-slot State Strip -->
                      <div v-if="getOffSlotStates(phase).length" class="flex flex-wrap items-center gap-1.5">
                        <span
                          v-for="ev in getOffSlotStates(phase)"
                          :key="`${ev.teamId}:${ev.styleId}:${ev.stateId}`"
                          class="inline-flex items-center gap-1.5 rounded-full border border-[#ff9f0a]/45 bg-[#ff9f0a]/14 py-0.5 pl-1 pr-2.5 text-[11px] font-semibold text-[#ffb340]"
                        >
                          <img
                            :src="getAssetUrl(ev.style.imgPath)"
                            alt=""
                            class="h-4.5 w-4.5 rounded-full object-cover"
                          />
                          <span>{{ getLocalizedName(ev.state.names, lang) }}</span>
                        </span>
                      </div>

                      <!-- Front 3 Actions -->
                      <div class="grid grid-cols-3 gap-2">
                        <AxlePreviewCell
                          v-for="(slot, sIdx) in phase.front"
                          :key="`f-${sIdx}`"
                          :slot="slot"
                          :phase-states="phase.states"
                          :lang="lang"
                        />
                      </div>

                      <!-- Synchro Back 3 Actions (unified inside the same phase card) -->
                      <div v-if="phase.synchro" class="border-t border-dashed border-white/[0.1] pt-2">
                        <div class="mb-1.5 flex items-center gap-1.5">
                          <span
                            class="rounded-full border border-[#64d2ff]/35 bg-[#64d2ff]/12 px-2 py-0.5 text-[10px] font-semibold leading-none text-[#64d2ff]"
                          >
                            {{ getLocalizedName(GAME_LABELS.synchroBack, lang) }}
                          </span>
                        </div>
                        <div class="grid grid-cols-3 gap-2">
                          <AxlePreviewCell
                            v-for="(slot, sIdx) in phase.back"
                            :key="`b-${sIdx}`"
                            :slot="slot"
                            :phase-states="phase.states"
                            :lang="lang"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </template>
        </div>
      </div>
    </div>
  </BaseModal>
</template>
