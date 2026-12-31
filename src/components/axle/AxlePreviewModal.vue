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
    bonus: bonusMatch ? `B${bonusMatch[1]}` : null,
    style,
  }
}

function getRowBgStyle(phase, pIdx) {
  const base = pIdx % 2 === 1 ? '#20232b' : '#1b1d24'
  const meta = parseOdMeta(phase.od)
  if (!meta?.style) return { backgroundColor: base }
  return {
    backgroundColor: base,
    backgroundImage: `linear-gradient(90deg, ${meta.style.rowTint} 0%, transparent 48%)`,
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
            class="ghost-pill bg-[#252832] text-[#d5d7de] hover:bg-[#2d313d]"
            @click="showFilter = !showFilter"
          >
            <span class="i-lucide-sliders-horizontal text-sm" />
            <span>Filter</span>
          </button>

          <div
            v-if="showFilter"
            class="absolute left-0 top-10 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-white/[0.08] bg-[#1e2028] p-4 shadow-2xl"
          >
            <div v-if="availableTeams.length" class="mb-3.5">
              <div class="mb-2 text-[11px] font-medium uppercase tracking-wider text-[#878b96]">Teams</div>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="tid in availableTeams"
                  :key="tid"
                  type="button"
                  class="rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer"
                  :class="
                    uiStore.showTeams.includes(tid)
                      ? 'bg-[#7aa2f7]/20 text-[#9bb9fa]'
                      : 'bg-[#262933] text-[#878b96] hover:text-[#e6e7eb]'
                  "
                  @click="uiStore.toggleShowTeam(tid)"
                >
                  Team {{ tid }}
                </button>
              </div>
            </div>

            <div>
              <div class="mb-2 text-[11px] font-medium uppercase tracking-wider text-[#878b96]">
                Display Sections
              </div>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="tag in SHOW_TAGS"
                  :key="tag.id"
                  type="button"
                  class="rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer"
                  :class="
                    tagSet.has(tag.id)
                      ? 'bg-[#7aa2f7]/20 text-[#9bb9fa]'
                      : 'bg-[#262933] text-[#878b96] hover:text-[#e6e7eb]'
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
          class="inline-flex items-center gap-1.5 rounded-lg bg-[#7aa2f7] px-3 py-1.5 text-xs font-semibold text-[#121317] transition-colors cursor-pointer hover:bg-[#93b4f9] disabled:(opacity-35 cursor-not-allowed)"
          :disabled="!axleStore.hasItems || isDownloading"
          @click="handleDownload"
        >
          <span class="i-lucide-download text-sm" />
          <span>Download JPG</span>
        </button>
      </div>
    </template>

    <div class="overflow-x-auto bg-[#14151a] p-4 sm:p-6">
      <div v-if="!axleStore.hasItems" class="flex flex-col items-center justify-center gap-3 py-16">
        <img :src="getAssetUrl('common/sleeping.webp')" alt="Empty" class="max-w-52 opacity-80" />
        <p class="text-sm text-[#878b96]">No turns yet.</p>
      </div>

      <!-- Export Root: Calm Charcoal Surface, Flat Horizontal Rows, Zero Box Soup -->
      <div
        v-else
        id="show-axle"
        ref="captureEl"
        class="mx-auto flex min-w-[760px] max-w-[920px] flex-col gap-6 bg-[#14151a] px-5 py-6 text-[#e6e7eb]"
      >
        <div
          v-if="axleStore.axleName.trim()"
          class="text-center font-xiaolai text-3xl tracking-wide text-[#eceef2]"
        >
          {{ axleStore.axleName.trim() }}
        </div>

        <!-- Team Blocks -->
        <div
          v-for="tid in visibleTeams"
          :key="tid"
          class="overflow-hidden rounded-xl bg-[#1b1d24] divide-y divide-white/[0.05]"
        >
          <div class="grid grid-cols-[96px_repeat(6,1fr)] items-center gap-2 px-3 py-3.5">
            <div class="flex flex-col items-center justify-center gap-1.5 text-center">
              <template v-if="teamStore.getTacticsInfo(tid)">
                <img
                  :src="getAssetUrl(teamStore.getTacticsInfo(tid).icon)"
                  alt=""
                  class="h-8 w-8 object-contain"
                />
                <span class="break-words text-[11px] leading-tight text-[#9a9da8]">
                  {{ getLocalizedName(teamStore.getTacticsInfo(tid).names, lang) }}
                </span>
              </template>
              <span v-else class="text-xs font-medium text-[#686c78]">Team {{ tid }}</span>
            </div>

            <div
              v-for="(slot, sIdx) in teamStore.ensureTeam(tid).slots"
              :key="sIdx"
              class="flex justify-center"
            >
              <div v-if="slot.styleId && getStyle(slot.styleId)" class="relative h-18 w-18">
                <img
                  :src="getAssetUrl(getStyle(slot.styleId).imgPath)"
                  alt=""
                  class="h-full w-full rounded-full object-cover"
                />
                <span
                  v-if="tagSet.has('rank')"
                  class="absolute -bottom-0.5 left-0 rounded bg-[#14151a]/90 px-1.5 py-0.5 text-[11px] font-bold leading-none text-[#e6e7eb]"
                >
                  {{ slot.rank ?? 0 }}
                </span>
                <img
                  v-if="tagSet.has('rank') && slot.flower"
                  :src="getAssetUrl('common/flower.webp')"
                  alt=""
                  class="absolute -left-1.5 -top-1.5 h-6 w-6 object-contain"
                />
                <span
                  v-if="tagSet.has('spiritual') && slot.spiritual !== null"
                  class="absolute -right-0.5 -top-0.5 rounded bg-[#14151a]/90 px-1 py-0.5 text-[10px] font-semibold leading-none text-[#7cc5c9]"
                >
                  +{{ slot.spiritual }}
                </span>
                <span
                  v-if="tagSet.has('reincarnation') && slot.reincarnation !== null"
                  class="absolute -bottom-0.5 right-0 rounded bg-[#14151a]/90 px-1 py-0.5 text-[10px] font-semibold leading-none text-[#dcc477]"
                >
                  {{ slot.reincarnation }}
                </span>
                <img
                  v-if="tagSet.has('earring') && slot.earring && EARRING_MAP.get(slot.earring)"
                  :src="getAssetUrl(EARRING_MAP.get(slot.earring).icon)"
                  alt=""
                  class="absolute -right-1.5 top-1/2 h-5.5 w-5.5 -translate-y-1/2 object-contain"
                />
              </div>
            </div>
          </div>

          <div
            v-if="teamHasResonance(tid)"
            class="grid grid-cols-[96px_repeat(6,1fr)] items-center gap-2 px-3 py-2.5"
          >
            <div class="text-center text-xs font-medium text-[#7cc5c9]">Resonance</div>
            <div
              v-for="(slot, sIdx) in teamStore.ensureTeam(tid).slots"
              :key="sIdx"
              class="flex justify-center"
            >
              <div v-if="slot.support?.styleId && getStyle(slot.support.styleId)" class="relative h-12 w-12">
                <img
                  :src="getAssetUrl(getStyle(slot.support.styleId).imgPath)"
                  alt=""
                  class="h-full w-full rounded-full object-cover"
                  :class="slot.support.crucial ? 'ring-2 ring-[#d88ca4]' : ''"
                />
                <span
                  v-if="tagSet.has('rank')"
                  class="absolute -bottom-0.5 left-0 rounded bg-[#14151a]/90 px-1 text-[10px] font-bold text-[#e6e7eb]"
                >
                  {{ slot.support.rank ?? 0 }}
                </span>
              </div>
              <span v-else-if="slot.styleId" class="text-xs text-[#686c78]">—</span>
            </div>
          </div>

          <div
            v-if="teamHasPassives(tid)"
            class="grid grid-cols-[96px_repeat(6,1fr)] items-center gap-2 px-3 py-2.5"
          >
            <div class="text-center text-xs text-[#878b96]">Passive</div>
            <div
              v-for="(slot, sIdx) in teamStore.ensureTeam(tid).slots"
              :key="sIdx"
              class="flex flex-col items-center gap-0.5 text-center text-[11px] text-[#9bc0ea]"
            >
              <span v-for="pid in slot.passives" :key="pid" class="break-words leading-snug">
                {{ getLocalizedName(getPassive(pid)?.names, lang) }}
              </span>
            </div>
          </div>

          <div
            v-if="tagSet.has('skill')"
            class="grid grid-cols-[96px_repeat(6,1fr)] items-start gap-2 bg-[#1e2028] px-3 py-3"
          >
            <div class="pt-0.5 text-center text-xs text-[#878b96]">Skills</div>
            <div
              v-for="(slot, sIdx) in teamStore.ensureTeam(tid).slots"
              :key="sIdx"
              class="flex flex-col items-center gap-0.5 text-center text-[11.5px] text-[#c8cbd4]"
            >
              <template v-if="slot.styleId">
                <span
                  v-for="used in getSortedUsedSkills(tid, slot.styleId)"
                  :key="used.skillId"
                  class="break-words leading-snug"
                >
                  {{ used.name
                  }}<span v-if="used.count > 1" class="ml-0.5 text-[#878b96]">[{{ used.count }}]</span>
                </span>
              </template>
            </div>
          </div>
        </div>

        <!-- Axle Timeline: Quiet Turn Headers + Flat Subtle-Zebra Rows (NO nested boxes, NO vertical grid lines) -->
        <div v-if="tagSet.has('axle')" class="flex flex-col gap-5">
          <template v-for="entry in axleStore.items" :key="entry.id">
            <!-- Switch Divider -->
            <div v-if="entry.kind === 'switch'" class="flex items-center gap-3 py-0.5">
              <div class="h-px flex-1 bg-[#d9c177]/25" />
              <span class="font-xiaolai text-lg font-bold italic text-[#e5d296]">Switch</span>
              <div class="h-px flex-1 bg-[#d9c177]/25" />
            </div>

            <!-- Turn Group -->
            <section v-else class="flex flex-col gap-1.5">
              <!-- Clean Floating Turn Header (Apple/Linear list section header) -->
              <div class="flex items-baseline justify-between px-1">
                <span class="font-serif text-sm font-bold tracking-wider text-[#c8cbd4]">
                  T{{ axleStore.turnNumberMap.get(entry.id) }}
                </span>
                <span class="text-[11px] text-[#686c78]">
                  {{ entry.phases.length }} {{ entry.phases.length === 1 ? 'step' : 'steps' }}
                </span>
              </div>

              <!-- Unified Flat Table Surface for this Turn -->
              <div class="overflow-hidden rounded-xl divide-y divide-white/[0.05]">
                <div
                  v-for="(phase, pIdx) in entry.phases"
                  :key="phase.id"
                  class="relative flex items-stretch py-2.5 pl-3 pr-3"
                  :style="getRowBgStyle(phase, pIdx)"
                >
                  <!-- Slender 3px Left Accent Rail (only shown when OD active, calm desaturated pastel) -->
                  <span
                    v-if="parseOdMeta(phase.od)?.style"
                    class="absolute bottom-1.5 left-1 top-1.5 w-[3px] rounded-full"
                    :class="parseOdMeta(phase.od).style.bar"
                  />

                  <!-- Left Context Label (borderless, quiet typography) -->
                  <div
                    class="flex w-[92px] shrink-0 flex-col items-start justify-center gap-0.5 pl-2 pr-2"
                    :class="phase.type === 'extra' ? 'pl-4' : ''"
                  >
                    <div v-if="parseOdMeta(phase.od)" class="flex items-baseline gap-1">
                      <span
                        class="text-xs font-semibold leading-none"
                        :class="parseOdMeta(phase.od).style?.text"
                      >
                        {{ parseOdMeta(phase.od).level }}
                      </span>
                      <span
                        v-if="parseOdMeta(phase.od).bonus"
                        class="text-[11px] font-medium leading-none text-[#c8cbd4]"
                      >
                        {{ parseOdMeta(phase.od).bonus }}
                      </span>
                    </div>

                    <span v-if="phase.type === 'extra'" class="text-[11px] leading-tight text-[#999be6]">
                      ↳ {{ getLocalizedName(GAME_LABELS.extraTurn, lang) }}
                    </span>

                    <span
                      v-if="!phase.od && phase.type !== 'extra'"
                      class="text-xs font-medium text-[#878b96]"
                    >
                      T{{ axleStore.turnNumberMap.get(entry.id) }}
                    </span>
                  </div>

                  <!-- Right Actions Area (Front 3 + Optional Synchro Back 3 in same row block) -->
                  <div class="flex min-w-0 flex-1 flex-col justify-center gap-2">
                    <div v-if="getOffSlotStates(phase).length" class="flex flex-wrap items-center gap-2">
                      <span
                        v-for="ev in getOffSlotStates(phase)"
                        :key="`${ev.teamId}:${ev.styleId}:${ev.stateId}`"
                        class="inline-flex items-center gap-1.5 rounded-full bg-[#e2ab68]/14 py-0.5 pl-1 pr-2.5 text-[11px] font-medium text-[#e7bd86]"
                      >
                        <img
                          :src="getAssetUrl(ev.style.imgPath)"
                          alt=""
                          class="h-4.5 w-4.5 rounded-full object-cover"
                        />
                        <span>{{ getLocalizedName(ev.state.names, lang) }}</span>
                      </span>
                    </div>

                    <div class="grid grid-cols-3 gap-2">
                      <AxlePreviewCell
                        v-for="(slot, sIdx) in phase.front"
                        :key="`f-${sIdx}`"
                        :slot="slot"
                        :phase-states="phase.states"
                        :lang="lang"
                      />
                    </div>

                    <div v-if="phase.synchro" class="border-t border-white/[0.05] pt-2">
                      <div class="mb-1 text-[10px] font-medium text-[#7cc5c9]">
                        {{ getLocalizedName(GAME_LABELS.synchroBack, lang) }}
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
            </section>
          </template>
        </div>
      </div>
    </div>
  </BaseModal>
</template>
