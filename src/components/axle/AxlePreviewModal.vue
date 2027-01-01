<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import FloatingPopover from '@/components/ui/FloatingPopover.vue'
import LoadingOverlay from '@/components/ui/LoadingOverlay.vue'
import CharPortrait from '@/components/team/CharPortrait.vue'
import AxlePreviewCell from '@/components/axle/AxlePreviewCell.vue'
import { GAME_LABELS, OD_STYLES, SHOW_TAGS, TACTICS_RING_STYLES, getLocalizedName } from '@/data/constants'
import { getPassive, getSkill, getState, getStyle } from '@/data/registry'
import { getAssetUrl } from '@/utils/assets'
import { clearExporterWarmup, exportElementToJpg, warmUpExporter } from '@/utils/exportImage'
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
const filterBtnEl = ref(null)
const captureEl = ref(null)

const availableTeams = computed(() => axleStore.usedTeams)
const filterCacheKey = computed(
  () => `${uiStore.showTeams.join(',')}|${uiStore.showTags.join(',')}|${lang.value}`,
)
let warmupTimer = null

function scheduleWarmup() {
  if (warmupTimer) clearTimeout(warmupTimer)
  warmupTimer = setTimeout(() => {
    if (captureEl.value) warmUpExporter(captureEl.value, filterCacheKey.value)
  }, 60)
}

onMounted(async () => {
  uiStore.showTeams = [...availableTeams.value]
  await nextTick()
  scheduleWarmup()
})

watch(filterCacheKey, async () => {
  await nextTick()
  scheduleWarmup()
})

onBeforeUnmount(() => {
  if (warmupTimer) clearTimeout(warmupTimer)
  clearExporterWarmup()
})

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

function getTacticsRingClass(info) {
  if (!info) return ''
  if (info.type === 'synchro') return TACTICS_RING_STYLES.synchro
  return TACTICS_RING_STYLES[info.element] || 'border-purple-400/70'
}

const odMetaCache = new Map()

function parseOdMeta(od) {
  if (!od) return null
  const cached = odMetaCache.get(od)
  if (cached !== undefined) return cached
  const prefix = od.slice(0, 3)
  const style = OD_STYLES[prefix] || null
  const bonusMatch = od.match(/^OD\d+\/Bonus(\d+)$/)
  const meta = {
    level: prefix,
    bonus: bonusMatch ? `Bonus ${bonusMatch[1]}` : null,
    style,
  }
  odMetaCache.set(od, meta)
  return meta
}

function getRowBgStyle(phase, pIdx) {
  const base = pIdx % 2 === 1 ? '#1f222c' : '#191b23'
  const meta = parseOdMeta(phase.od)
  if (!meta?.style) return { backgroundColor: base }
  return {
    backgroundColor: base,
    backgroundImage: `linear-gradient(90deg, ${meta.style.rowTint} 0%, transparent 52%)`,
  }
}

const bannerStatesMap = computed(() => {
  const map = new Map()
  for (const entry of axleStore.items) {
    if (entry.kind !== 'turn') continue
    for (const phase of entry.phases) {
      if (!phase.states?.length) continue
      let acting = null
      const list = []
      for (const ev of phase.states) {
        const style = getStyle(ev.styleId)
        const state = getState(ev.stateId)
        if (!style || !state) continue
        if (!state.global) {
          if (!acting) {
            acting = new Set()
            for (const a of phase.front) {
              if (a.teamId && a.styleId) acting.add(`${a.teamId}:${a.styleId}`)
            }
            if (phase.synchro) {
              for (const a of phase.back) {
                if (a.teamId && a.styleId) acting.add(`${a.teamId}:${a.styleId}`)
              }
            }
          }
          if (acting.has(`${ev.teamId}:${ev.styleId}`)) continue
        }
        list.push({ ...ev, style, state })
      }
      if (list.length) map.set(phase.id, list)
    }
  }
  return map
})

async function handleDownload() {
  if (isDownloading.value || !axleStore.hasItems) return
  isDownloading.value = true
  try {
    await exportElementToJpg(captureEl.value, { teamStore, axleStore, settingStore }, filterCacheKey.value)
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
      <div class="flex items-center gap-2.5">
        <div>
          <button ref="filterBtnEl" type="button" class="btn-pill px-3.5" @click="showFilter = !showFilter">
            <span class="i-lucide-sliders-horizontal shrink-0 text-sm" />
            <span>Filter</span>
          </button>

          <FloatingPopover
            :open="showFilter"
            :anchor-el="filterBtnEl"
            :width="352"
            @close="showFilter = false"
          >
            <div class="p-4">
              <div v-if="availableTeams.length" class="mb-4">
                <div class="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">Teams</div>
                <div class="flex flex-wrap gap-2">
                  <button
                    v-for="tid in availableTeams"
                    :key="tid"
                    type="button"
                    class="rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                    :class="
                      uiStore.showTeams.includes(tid)
                        ? 'border-rose-400/60 bg-rose-500/20 text-rose-200'
                        : 'border-white/8 bg-[#222533] text-zinc-400 hover:text-white'
                    "
                    @click="uiStore.toggleShowTeam(tid)"
                  >
                    Team {{ tid }}
                  </button>
                </div>
              </div>

              <div>
                <div class="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Display Sections
                </div>
                <div class="flex flex-wrap gap-2">
                  <button
                    v-for="tag in SHOW_TAGS"
                    :key="tag.id"
                    type="button"
                    class="rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                    :class="
                      tagSet.has(tag.id)
                        ? 'border-rose-400/60 bg-rose-500/20 text-rose-200'
                        : 'border-white/8 bg-[#222533] text-zinc-400 hover:text-white'
                    "
                    @click="uiStore.toggleShowTag(tag.id)"
                  >
                    {{ tag.label }}
                  </button>
                </div>
              </div>
            </div>
          </FloatingPopover>
        </div>

        <button
          type="button"
          class="btn-primary"
          :disabled="!axleStore.hasItems || isDownloading"
          @click="handleDownload"
        >
          <span class="i-lucide-download shrink-0 text-sm" />
          <span>Download JPG</span>
        </button>
      </div>
    </template>

    <div class="flex min-h-full flex-col overflow-x-auto bg-[#121319] p-4 sm:p-6">
      <div v-if="!axleStore.hasItems" class="flex flex-1 flex-col items-center justify-center gap-3">
        <img :src="getAssetUrl('common/sleeping.webp')" alt="Empty" class="max-w-56 opacity-85" />
        <p class="text-sm text-[#9aa0b0]">No turns yet.</p>
      </div>

      <!-- Export Capture Root -->
      <div
        v-else
        id="show-axle"
        ref="captureEl"
        class="mx-auto flex min-w-[820px] max-w-[960px] flex-col gap-5 bg-[#121319] px-5 py-6 text-[#f0f1f5]"
      >
        <div
          v-if="axleStore.axleName.trim()"
          class="mx-auto max-w-[96%] break-words border-b-2 border-white/15 px-8 pb-2 text-center font-xiaolai text-3xl text-[#f2f3f7]"
        >
          {{ axleStore.axleName.trim() }}
        </div>

        <!-- Team Summary Cards -->
        <div
          v-for="tid in visibleTeams"
          :key="tid"
          class="overflow-hidden rounded-2xl border border-white/8 bg-[#191b23] divide-y divide-white/7"
        >
          <!-- Portraits + Tactics with Original Iconic Glowing Overlays -->
          <div class="grid grid-cols-[112px_repeat(6,1fr)] items-center gap-2 px-4 py-5">
            <div class="flex flex-col items-center justify-center gap-1.5 text-center">
              <template v-if="teamStore.getTacticsInfo(tid)">
                <div
                  class="flex h-12 w-12 items-center justify-center rounded-full border-1.5 bg-white/7"
                  :class="getTacticsRingClass(teamStore.getTacticsInfo(tid))"
                >
                  <img
                    :src="getAssetUrl(teamStore.getTacticsInfo(tid).icon)"
                    alt=""
                    class="h-8.5 w-8.5 object-contain"
                  />
                </div>
                <span class="break-words text-xs font-semibold leading-snug text-[#e2dff0]">
                  {{ getLocalizedName(teamStore.getTacticsInfo(tid).names, lang) }}
                </span>
              </template>
              <span v-else class="font-serif text-sm text-[#8a8f9e]">Team {{ tid }}</span>
            </div>

            <div
              v-for="(slot, sIdx) in teamStore.ensureTeam(tid).slots"
              :key="sIdx"
              class="flex justify-center"
            >
              <div v-if="slot.styleId && getStyle(slot.styleId)" class="h-[88px] w-[88px]">
                <CharPortrait
                  :slot="slot"
                  :lang="lang"
                  :show-rank="tagSet.has('rank')"
                  :show-reincarnation="tagSet.has('reincarnation')"
                  :show-earring="tagSet.has('earring')"
                  :show-spiritual="tagSet.has('spiritual')"
                  :show-flower="tagSet.has('rank')"
                />
              </div>
            </div>
          </div>

          <!-- Resonance Row -->
          <div
            v-if="teamHasResonance(tid)"
            class="grid grid-cols-[112px_repeat(6,1fr)] items-center gap-2 bg-[#466e78]/14 px-4 py-3"
          >
            <div class="text-center font-serif text-sm font-semibold text-[#8ee3eb]">Resonance</div>
            <div
              v-for="(slot, sIdx) in teamStore.ensureTeam(tid).slots"
              :key="sIdx"
              class="flex justify-center"
            >
              <div v-if="slot.support?.styleId && getStyle(slot.support.styleId)" class="relative h-16 w-16">
                <img
                  :src="getAssetUrl(getStyle(slot.support.styleId).imgPath)"
                  alt=""
                  class="h-full w-full rounded-full object-cover"
                  :class="
                    slot.support.crucial
                      ? 'ring-2 ring-pink-400/90 shadow-[0_0_12px_rgba(236,72,153,0.7)]'
                      : 'ring-1 ring-white/15'
                  "
                />
                <span
                  v-if="tagSet.has('rank')"
                  class="pointer-events-none absolute -right-1 -top-1 z-2 flex h-5.5 w-5.5 items-center justify-center rounded-full border border-sky-200/35 bg-[#1b1f2e]/92 font-xiaolai text-sm leading-none text-[#d2efff] shadow-[0_0_6px_rgba(165,220,255,0.45)]"
                >
                  {{ slot.support.rank ?? 0 }}
                </span>
              </div>
              <span v-else-if="slot.styleId" class="text-sm text-[#6b7080]">—</span>
            </div>
          </div>

          <!-- Passive Skill Row -->
          <div
            v-if="teamHasPassives(tid)"
            class="grid grid-cols-[112px_repeat(6,1fr)] items-center gap-2 px-4 py-3"
          >
            <div class="text-center font-serif text-sm leading-tight text-[#ddb0b0]">Passive<br />Skill</div>
            <div
              v-for="(slot, sIdx) in teamStore.ensureTeam(tid).slots"
              :key="sIdx"
              class="flex flex-wrap justify-center gap-1.5"
            >
              <span
                v-for="pid in slot.passives"
                :key="pid"
                class="rounded-md border border-[#465b94] bg-[#2a3652] px-2 py-0.5 text-[13.5px] leading-snug text-[#edf2ff]"
              >
                {{ getLocalizedName(getPassive(pid)?.names, lang) }}
              </span>
            </div>
          </div>

          <!-- Used Skills Row -->
          <div
            v-if="tagSet.has('skill')"
            class="grid grid-cols-[112px_repeat(6,1fr)] items-start gap-2 bg-[#222430]/75 px-4 py-3.5"
          >
            <div class="pt-1 text-center font-serif text-sm text-[#ddb0b0]">Skill</div>
            <div
              v-for="(slot, sIdx) in teamStore.ensureTeam(tid).slots"
              :key="sIdx"
              class="flex flex-wrap justify-center gap-1.5"
            >
              <template v-if="slot.styleId">
                <span
                  v-for="used in getSortedUsedSkills(tid, slot.styleId)"
                  :key="used.skillId"
                  class="rounded-md border border-[#5a474c] bg-[#30272a] px-2 py-0.5 text-[13.5px] leading-snug text-[#f2f3f7]"
                >
                  {{ used.name
                  }}<span v-if="used.count > 1" class="ml-0.5 text-[#c9b4ba]">[{{ used.count }}]</span>
                </span>
              </template>
            </div>
          </div>
        </div>

        <!-- Axle Turn Sections -->
        <div v-if="tagSet.has('axle')" class="flex flex-col gap-5">
          <template v-for="entry in axleStore.items" :key="entry.id">
            <!-- Switch Divider -->
            <div v-if="entry.kind === 'switch'" class="flex items-center gap-4 py-1">
              <div class="h-[2px] flex-1 bg-[#ebd06b]/35" />
              <span class="font-xiaolai text-2xl font-bold italic text-[#f6de7e]">Switch</span>
              <div class="h-[2px] flex-1 bg-[#ebd06b]/35" />
            </div>

            <!-- Turn Grouped Container -->
            <section v-else class="overflow-hidden rounded-2xl border border-white/9 bg-[#191b23]">
              <!-- Clear Turn Header -->
              <div class="flex items-center justify-between border-b border-white/8 bg-[#222530] px-4 py-2.5">
                <span class="font-serif text-xl font-bold tracking-wide text-[#f0d0d4]">
                  T{{ axleStore.turnNumberMap.get(entry.id) }}
                </span>
                <span v-if="entry.phases.length > 1" class="text-xs font-medium text-[#9aa0b0]">
                  {{ entry.phases.length }} steps
                </span>
              </div>

              <!-- Separated Horizontal Phase Rows -->
              <div class="divide-y divide-white/7">
                <div
                  v-for="(phase, pIdx) in entry.phases"
                  :key="phase.id"
                  class="relative flex items-stretch py-3 pl-3.5 pr-3"
                  :style="getRowBgStyle(phase, pIdx)"
                >
                  <!-- Crisp 4px Left OD Indicator Bar -->
                  <span
                    v-if="parseOdMeta(phase.od)?.style"
                    class="absolute bottom-1.5 left-1 top-1.5 w-1 rounded-full"
                    :class="parseOdMeta(phase.od).style.bar"
                  />

                  <!-- Left Phase Context Label -->
                  <div
                    class="flex w-[116px] shrink-0 flex-col items-center justify-center gap-1 px-2 text-center"
                    :class="phase.type === 'extra' ? 'pl-4' : ''"
                  >
                    <template v-if="parseOdMeta(phase.od)">
                      <span
                        class="rounded-md border px-2 py-0.5 text-xs font-bold leading-none"
                        :class="parseOdMeta(phase.od).style?.badge"
                      >
                        {{ parseOdMeta(phase.od).level }}
                      </span>
                      <span
                        v-if="parseOdMeta(phase.od).bonus"
                        class="text-sm font-semibold leading-tight text-[#f0f1f5]"
                      >
                        {{ parseOdMeta(phase.od).bonus }}
                      </span>
                    </template>

                    <span
                      v-if="phase.type === 'extra'"
                      class="text-[13.5px] font-semibold leading-tight text-[#b3b6f5]"
                    >
                      ↳ {{ getLocalizedName(GAME_LABELS.extraTurn, lang) }}
                    </span>

                    <span
                      v-if="!phase.od && phase.type !== 'extra'"
                      class="font-serif text-base font-bold text-[#c9cedb]"
                    >
                      T{{ axleStore.turnNumberMap.get(entry.id) }}
                    </span>
                  </div>

                  <!-- Right Actions Area -->
                  <div class="flex min-w-0 flex-1 flex-col justify-center gap-2.5">
                    <!-- Global & Off-slot State Strip -->
                    <div v-if="bannerStatesMap.get(phase.id)" class="flex flex-wrap items-center gap-2 px-2">
                      <span
                        v-for="ev in bannerStatesMap.get(phase.id)"
                        :key="`${ev.teamId}:${ev.styleId}:${ev.stateId}`"
                        class="inline-flex items-center gap-1.5 rounded-full border py-0.5 pl-1 pr-3 text-[13px] font-semibold"
                        :class="
                          ev.state.global
                            ? 'border-purple-400/55 bg-purple-500/18 text-purple-200'
                            : 'border-[#f5b762]/55 bg-[#f5b762]/16 text-[#ffd394]'
                        "
                      >
                        <img
                          :src="getAssetUrl(ev.style.imgPath)"
                          alt=""
                          class="h-6 w-6 rounded-full object-cover"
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

                    <!-- Synchro Back 3 Actions -->
                    <div v-if="phase.synchro" class="border-t border-[#5ce1c6]/22 pt-2.5">
                      <div class="mb-1.5 px-2">
                        <span
                          class="bg-gradient-to-b from-[#eafff6] via-[#6ef2c8] to-[#1cb898] bg-clip-text text-xs font-bold text-transparent"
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
            </section>
          </template>
        </div>
      </div>
    </div>
  </BaseModal>
</template>
