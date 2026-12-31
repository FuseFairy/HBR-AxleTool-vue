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

function getPhaseBg(phase, phaseIndex, turnIndex) {
  if (phase.od) {
    const prefix = phase.od.slice(0, 3)
    if (OD_STYLES[prefix]) return OD_STYLES[prefix].tableBg
  }
  return (turnIndex + phaseIndex) % 2 === 1 ? 'rgba(34, 34, 38, 0.85)' : 'transparent'
}

function formatOdLabel(od) {
  if (!od) return ''
  const match = od.match(/^(OD\d+)\/Bonus(\d+)$/)
  return match ? `${match[1]} · Bonus ${match[2]}` : od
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
            class="pill-btn border-white/15 bg-white/8 text-zinc-100 hover:bg-white/15"
            @click="showFilter = !showFilter"
          >
            <span class="i-lucide-sliders-horizontal text-sm" />
            <span>Filter</span>
          </button>

          <div
            v-if="showFilter"
            class="absolute left-0 top-10 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-white/15 bg-[#120e14]/98 p-3.5 shadow-2xl backdrop-blur-md"
          >
            <div v-if="availableTeams.length" class="mb-3">
              <div class="mb-1.5 font-serif text-xs text-sky-200">Teams</div>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="tid in availableTeams"
                  :key="tid"
                  type="button"
                  class="rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer"
                  :class="
                    uiStore.showTeams.includes(tid)
                      ? 'border-purple-400 bg-purple-500/30 text-white'
                      : 'border-white/12 bg-white/5 text-zinc-400 hover:text-white'
                  "
                  @click="uiStore.toggleShowTeam(tid)"
                >
                  Team {{ tid }}
                </button>
              </div>
            </div>

            <div>
              <div class="mb-1.5 font-serif text-xs text-sky-200">Display Sections</div>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="tag in SHOW_TAGS"
                  :key="tag.id"
                  type="button"
                  class="rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer"
                  :class="
                    tagSet.has(tag.id)
                      ? 'border-sky-400/70 bg-sky-500/25 text-sky-100'
                      : 'border-white/12 bg-white/5 text-zinc-400 hover:text-white'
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
          class="pill-btn border-purple-400/60 bg-purple-500/25 text-purple-100 hover:bg-purple-500/40"
          :disabled="!axleStore.hasItems || isDownloading"
          @click="handleDownload"
        >
          <span class="i-lucide-download text-sm" />
          <span>Download JPG</span>
        </button>
      </div>
    </template>

    <div class="overflow-x-auto bg-[#0a0a0c] p-3 sm:p-5">
      <div v-if="!axleStore.hasItems" class="flex flex-col items-center justify-center gap-3 py-14">
        <img :src="getAssetUrl('common/sleeping.webp')" alt="Empty" class="max-w-60 opacity-90" />
        <p class="font-serif text-sm text-zinc-400">No turns yet.</p>
      </div>

      <div
        v-else
        id="show-axle"
        ref="captureEl"
        class="mx-auto flex min-w-[740px] max-w-[920px] flex-col bg-[#0a0a0c] px-3 py-4 text-white"
      >
        <div
          v-if="axleStore.axleName.trim()"
          class="mx-auto mb-5 max-w-[96%] break-words border-b-4 border-zinc-600 px-6 pb-1 text-center font-xiaolai text-3xl text-[#e1e6d1]"
        >
          {{ axleStore.axleName.trim() }}
        </div>

        <!-- Team Blocks -->
        <div v-for="(tid, tIdx) in visibleTeams" :key="tid">
          <div v-if="tIdx > 0" class="my-4 border-t-3 border-[#4c71c9]" />

          <div class="grid grid-cols-[100px_repeat(6,1fr)] items-center gap-2 py-1">
            <div class="flex flex-col items-center justify-center gap-1 text-center">
              <template v-if="teamStore.getTacticsInfo(tid)">
                <div
                  class="flex h-11 w-11 items-center justify-center rounded-full border-1.5 bg-white/8"
                  :class="
                    teamStore.getTacticsInfo(tid).type === 'synchro'
                      ? 'border-emerald-300/80 shadow-[0_0_8px_rgba(28,184,152,0.45)]'
                      : 'border-purple-400/75 shadow-[0_0_8px_rgba(157,73,206,0.45)]'
                  "
                >
                  <img
                    :src="getAssetUrl(teamStore.getTacticsInfo(tid).icon)"
                    alt=""
                    class="h-7 w-7 object-contain"
                  />
                </div>
                <span class="break-words text-[11px] font-semibold leading-tight text-zinc-200">
                  {{ getLocalizedName(teamStore.getTacticsInfo(tid).names, lang) }}
                </span>
              </template>
            </div>

            <div
              v-for="(slot, sIdx) in teamStore.ensureTeam(tid).slots"
              :key="sIdx"
              class="flex justify-center"
            >
              <div v-if="slot.styleId && getStyle(slot.styleId)" class="relative h-20 w-20">
                <img
                  :src="getAssetUrl(getStyle(slot.styleId).imgPath)"
                  alt=""
                  class="h-full w-full rounded-lg object-contain"
                />
                <span
                  v-if="tagSet.has('rank')"
                  class="absolute -bottom-1 left-0 rounded bg-black/80 px-1.5 py-0.5 font-serif text-sm font-bold leading-none text-white shadow"
                >
                  {{ slot.rank ?? 0 }}
                </span>
                <img
                  v-if="tagSet.has('rank') && slot.flower"
                  :src="getAssetUrl('common/flower.webp')"
                  alt=""
                  class="absolute -left-2 -top-2 h-7 w-7 object-contain"
                />
                <span
                  v-if="tagSet.has('spiritual') && slot.spiritual !== null"
                  class="absolute -right-1 -top-1 rounded bg-black/80 px-1 text-xs font-bold text-cyan-300"
                >
                  +{{ slot.spiritual }}
                </span>
                <span
                  v-if="tagSet.has('reincarnation') && slot.reincarnation !== null"
                  class="absolute -bottom-1 right-0 rounded bg-black/80 px-1 text-xs font-bold text-amber-200"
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
            class="mt-3 grid grid-cols-[100px_repeat(6,1fr)] items-center gap-2 py-1"
          >
            <div class="text-center font-serif text-sm text-cyan-200">Resonance</div>
            <div
              v-for="(slot, sIdx) in teamStore.ensureTeam(tid).slots"
              :key="sIdx"
              class="flex justify-center"
            >
              <div v-if="slot.support?.styleId && getStyle(slot.support.styleId)" class="relative h-14 w-14">
                <img
                  :src="getAssetUrl(getStyle(slot.support.styleId).imgPath)"
                  alt=""
                  class="h-full w-full rounded-full object-cover"
                  :class="
                    slot.support.crucial
                      ? 'ring-2 ring-pink-400 shadow-[0_0_12px_rgba(222,64,150,0.85)]'
                      : 'ring-1 ring-cyan-300/50'
                  "
                />
                <span
                  v-if="tagSet.has('rank')"
                  class="absolute -bottom-1 left-0 rounded bg-black/85 px-1 font-serif text-xs font-bold text-white"
                >
                  {{ slot.support.rank ?? 0 }}
                </span>
              </div>
              <span v-else-if="slot.styleId" class="text-sm text-zinc-600">—</span>
            </div>
          </div>

          <!-- Passive Skill -->
          <div
            v-if="teamHasPassives(tid)"
            class="mt-3 grid grid-cols-[100px_repeat(6,1fr)] items-center gap-2 py-1"
          >
            <div class="text-center font-serif text-sm leading-tight text-[#ddb0b0]">Passive<br />Skill</div>
            <div
              v-for="(slot, sIdx) in teamStore.ensureTeam(tid).slots"
              :key="sIdx"
              class="flex flex-col items-center gap-1 text-center text-xs text-sky-200"
            >
              <span v-for="pid in slot.passives" :key="pid" class="break-words leading-snug">
                {{ getLocalizedName(getPassive(pid)?.names, lang) }}
              </span>
            </div>
          </div>

          <!-- Used Skills -->
          <div
            v-if="tagSet.has('skill')"
            class="mt-3 grid grid-cols-[100px_repeat(6,1fr)] items-center gap-2 rounded-lg bg-white/[0.04] py-2"
          >
            <div class="text-center font-serif text-sm text-[#ddb0b0]">Skill</div>
            <div
              v-for="(slot, sIdx) in teamStore.ensureTeam(tid).slots"
              :key="sIdx"
              class="flex flex-col items-center gap-1 text-center text-xs text-zinc-100"
            >
              <template v-if="slot.styleId">
                <span
                  v-for="used in getSortedUsedSkills(tid, slot.styleId)"
                  :key="used.skillId"
                  class="break-words leading-snug"
                >
                  {{ used.name }}<template v-if="used.count > 1"> [{{ used.count }}]</template>
                </span>
              </template>
            </div>
          </div>
        </div>

        <!-- Axle Table -->
        <div v-if="tagSet.has('axle')">
          <div v-if="visibleTeams.length" class="my-4 border-t-4 border-[#d64040]" />

          <div class="flex flex-col divide-y divide-white/10">
            <template v-for="(entry, tIdx) in axleStore.items" :key="entry.id">
              <div v-if="entry.kind === 'switch'" class="flex items-center justify-center bg-[#18181b] py-2">
                <span class="font-xiaolai text-3xl font-bold italic text-amber-300">Switch</span>
              </div>

              <div v-else class="grid grid-cols-[96px_1fr]">
                <!-- Merged Left Turn Cell spanning ALL phases & synchro sub-rows -->
                <div
                  class="flex flex-col items-center justify-center border-r border-white/10 bg-white/[0.03] px-2 py-2 text-center"
                >
                  <span class="font-serif text-xl font-bold text-[#ddb0b0]">
                    T{{ axleStore.turnNumberMap.get(entry.id) }}
                  </span>
                </div>

                <!-- Right Stacked Phases -->
                <div class="flex flex-col divide-y divide-white/8">
                  <div
                    v-for="(phase, pIdx) in entry.phases"
                    :key="phase.id"
                    class="flex flex-col gap-2 px-3 py-2.5"
                    :style="{ backgroundColor: getPhaseBg(phase, pIdx, tIdx) }"
                  >
                    <div
                      v-if="phase.od || phase.type === 'extra' || getOffSlotStates(phase).length"
                      class="flex flex-wrap items-center gap-2"
                    >
                      <span
                        v-if="phase.od"
                        class="rounded border border-white/25 bg-black/55 px-2 py-0.5 font-serif text-xs font-bold text-white"
                      >
                        {{ formatOdLabel(phase.od) }}
                      </span>
                      <span
                        v-if="phase.type === 'extra'"
                        class="rounded border border-fuchsia-300/50 bg-fuchsia-500/20 px-2 py-0.5 text-xs font-bold text-fuchsia-100"
                      >
                        {{ getLocalizedName(GAME_LABELS.extraTurn, lang) }}
                      </span>
                      <span
                        v-for="ev in getOffSlotStates(phase)"
                        :key="`${ev.teamId}:${ev.styleId}:${ev.stateId}`"
                        class="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-amber-500/20 py-0.5 pl-1 pr-2 text-xs font-semibold text-amber-100"
                      >
                        <img
                          :src="getAssetUrl(ev.style.imgPath)"
                          alt=""
                          class="h-5 w-5 rounded-full object-cover"
                        />
                        <span>{{ getLocalizedName(ev.state.names, lang) }}</span>
                      </span>
                    </div>

                    <!-- Front 3 -->
                    <div class="grid grid-cols-3 gap-2">
                      <AxlePreviewCell
                        v-for="(slot, sIdx) in phase.front"
                        :key="`f-${sIdx}`"
                        :slot="slot"
                        :phase-states="phase.states"
                        :lang="lang"
                      />
                    </div>

                    <!-- Synchro Back 3 -->
                    <div v-if="phase.synchro" class="mt-1 border-t border-dashed border-emerald-400/40 pt-2">
                      <div class="mb-1 flex items-center gap-1.5">
                        <span
                          class="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold leading-none text-emerald-300"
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
            </template>
          </div>
        </div>
      </div>
    </div>
  </BaseModal>
</template>
