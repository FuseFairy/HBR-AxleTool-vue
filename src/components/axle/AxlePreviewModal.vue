<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import LoadingOverlay from '@/components/ui/LoadingOverlay.vue'
import AxlePreviewCell from '@/components/axle/AxlePreviewCell.vue'
import {
  EARRING_MAP,
  GAME_LABELS,
  OD_STYLES,
  SHOW_TAGS,
  TACTICS_RING_STYLES,
  getLocalizedName,
} from '@/data/constants'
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

function getTacticsRingClass(info) {
  if (!info) return ''
  if (info.type === 'synchro') return TACTICS_RING_STYLES.synchro
  return TACTICS_RING_STYLES[info.element] || 'border-purple-400/70'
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

function getRowBgStyle(phase, pIdx) {
  const base = pIdx % 2 === 1 ? '#1f222c' : '#191b23'
  const meta = parseOdMeta(phase.od)
  if (!meta?.style) return { backgroundColor: base }
  return {
    backgroundColor: base,
    backgroundImage: `linear-gradient(90deg, ${meta.style.rowTint} 0%, transparent 52%)`,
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

const soulBgStyle = { backgroundImage: `url(${getAssetUrl('common/soul.webp')})` }
const bellBgStyle = { backgroundImage: `url(${getAssetUrl('common/bell.webp')})` }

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
      <div class="flex items-center gap-2.5">
        <div ref="filterEl" class="relative">
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#252834] px-3.5 py-2 text-sm font-medium text-[#e6e7eb] transition-colors cursor-pointer hover:bg-[#2f3342]"
            @click="showFilter = !showFilter"
          >
            <span class="i-lucide-sliders-horizontal text-base" />
            <span>Filter</span>
          </button>

          <div
            v-if="showFilter"
            class="absolute left-0 top-11 z-50 w-[min(23rem,calc(100vw-2rem))] rounded-2xl border border-white/12 bg-[#1c1f29] p-4 shadow-2xl"
          >
            <div v-if="availableTeams.length" class="mb-4">
              <div class="mb-2 text-xs font-semibold uppercase tracking-wider text-[#9aa0b0]">Teams</div>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="tid in availableTeams"
                  :key="tid"
                  type="button"
                  class="rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
                  :class="
                    uiStore.showTeams.includes(tid)
                      ? 'border-[#68a8f2]/70 bg-[#68a8f2]/20 text-[#b4d5fc]'
                      : 'border-white/8 bg-[#252834] text-[#9aa0b0] hover:text-white'
                  "
                  @click="uiStore.toggleShowTeam(tid)"
                >
                  Team {{ tid }}
                </button>
              </div>
            </div>

            <div>
              <div class="mb-2 text-xs font-semibold uppercase tracking-wider text-[#9aa0b0]">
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
                      ? 'border-[#68a8f2]/70 bg-[#68a8f2]/20 text-[#b4d5fc]'
                      : 'border-white/8 bg-[#252834] text-[#9aa0b0] hover:text-white'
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
          class="inline-flex items-center gap-2 rounded-xl bg-[#68a8f2] px-4 py-2 text-sm font-semibold text-[#101218] transition-colors cursor-pointer hover:bg-[#84baf7] disabled:(opacity-35 cursor-not-allowed)"
          :disabled="!axleStore.hasItems || isDownloading"
          @click="handleDownload"
        >
          <span class="i-lucide-download text-base" />
          <span>Download JPG</span>
        </button>
      </div>
    </template>

    <div class="overflow-x-auto bg-[#121319] p-4 sm:p-6">
      <div v-if="!axleStore.hasItems" class="flex flex-col items-center justify-center gap-3 py-16">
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
              <div
                v-if="slot.styleId && getStyle(slot.styleId)"
                class="portrait-wrap relative h-[88px] w-[88px]"
              >
                <img
                  :src="getAssetUrl(getStyle(slot.styleId).imgPath)"
                  alt=""
                  class="h-full w-full rounded-full object-cover"
                />

                <!-- Rank (Top-Right glowing ice-blue Xiaolai orb) -->
                <div v-if="tagSet.has('rank')" class="rank-orb">
                  {{ slot.rank ?? 0 }}
                </div>

                <!-- Reincarnation (Top-Left glowing bell.webp) -->
                <div
                  v-if="tagSet.has('reincarnation') && slot.reincarnation !== null"
                  class="reincarnation-orb"
                >
                  <span class="reincarnation-bg" :style="bellBgStyle" />
                  <span class="relative z-1">{{ slot.reincarnation }}</span>
                </div>

                <!-- Earring (Bottom-Left glowing cyan halo) -->
                <img
                  v-if="tagSet.has('earring') && slot.earring && EARRING_MAP.get(slot.earring)"
                  :src="getAssetUrl(EARRING_MAP.get(slot.earring).icon)"
                  alt=""
                  class="earring-glow"
                />

                <!-- Spiritual Rupture (Bottom-Center glowing soul.webp) -->
                <div
                  v-if="tagSet.has('spiritual') && slot.spiritual !== null"
                  class="spiritual-orb"
                  :style="soulBgStyle"
                >
                  {{ slot.spiritual }}
                </div>

                <!-- Flower (Bottom-Right glowing pink halo) -->
                <img
                  v-if="tagSet.has('rank') && slot.flower"
                  :src="getAssetUrl('common/flower.webp')"
                  alt="flower"
                  class="flower-glow"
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
              <div
                v-if="slot.support?.styleId && getStyle(slot.support.styleId)"
                class="portrait-wrap relative h-16 w-16"
              >
                <img
                  :src="getAssetUrl(getStyle(slot.support.styleId).imgPath)"
                  alt=""
                  class="h-full w-full rounded-full object-cover"
                  :class="slot.support.crucial ? 'crucial-aura' : ''"
                />
                <div v-if="tagSet.has('rank')" class="rank-orb rank-orb--sm">
                  {{ slot.support.rank ?? 0 }}
                </div>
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
              <div class="flex items-center justify-between border-b border-white/8 bg-[#222530] px-4 py-2">
                <span class="font-serif text-lg font-bold tracking-wide text-[#f0d0d4]">
                  T{{ axleStore.turnNumberMap.get(entry.id) }}
                </span>
                <span class="text-xs font-medium text-[#9aa0b0]">
                  {{ entry.phases.length }} {{ entry.phases.length === 1 ? 'step' : 'steps' }}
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
                    <!-- Off-slot State Strip -->
                    <div v-if="getOffSlotStates(phase).length" class="flex flex-wrap items-center gap-2 px-2">
                      <span
                        v-for="ev in getOffSlotStates(phase)"
                        :key="`${ev.teamId}:${ev.styleId}:${ev.stateId}`"
                        class="inline-flex items-center gap-1.5 rounded-full border border-[#f5b762]/55 bg-[#f5b762]/16 py-0.5 pl-1 pr-3 text-[13px] font-semibold text-[#ffd394]"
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
                        <span class="synchro-badge text-xs font-bold">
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

<style scoped>
.portrait-wrap {
  isolation: isolate;
}

.rank-orb {
  position: absolute;
  top: -2px;
  right: -6px;
  width: 26px;
  height: 26px;
  border-radius: 9999px;
  background-color: rgba(45, 42, 48, 0.82);
  font-family: 'Xiaolai', 'Noto Sans TC', sans-serif;
  color: rgb(192, 229, 250);
  font-size: 19px;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  text-shadow:
    0 0 4px #000,
    0 0 8px #000,
    0 0 14px #000;
  z-index: 2;
}

.rank-orb::after {
  content: '';
  position: absolute;
  inset: -3px;
  border-radius: 9999px;
  background-color: rgba(215, 215, 225, 0.78);
  filter: blur(4px);
  z-index: -1;
}

.rank-orb--sm {
  width: 22px;
  height: 22px;
  font-size: 15px;
}

.reincarnation-orb {
  position: absolute;
  top: -2px;
  left: -10px;
  width: 30px;
  height: 30px;
  isolation: isolate;
  font-family: 'Xiaolai', 'Noto Sans TC', sans-serif;
  color: rgb(249, 228, 244);
  font-size: 18px;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  text-shadow:
    0 0 4px #000,
    0 0 8px #000,
    0 0 14px #000;
  z-index: 2;
}

.reincarnation-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
  background-position: center;
  background-size: contain;
  background-repeat: no-repeat;
  filter: drop-shadow(0 0 1.5px rgba(255, 255, 255, 0.95)) drop-shadow(0 0 4px rgb(226, 120, 234))
    drop-shadow(0 0 8px rgba(160, 200, 255, 0.85));
}

.spiritual-orb {
  position: absolute;
  bottom: -11px;
  left: 50%;
  transform: translateX(-50%);
  width: 30px;
  height: 30px;
  border-radius: 9999px;
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
  font-family: 'Xiaolai', 'Noto Sans TC', sans-serif;
  color: rgb(249, 228, 244);
  font-size: 18px;
  line-height: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  text-shadow:
    0 0 4px #000,
    0 0 8px #000,
    0 0 14px #000;
  filter: drop-shadow(0 0 10px rgb(234, 120, 124));
  z-index: 2;
}

.earring-glow {
  position: absolute;
  bottom: -2px;
  left: -12px;
  width: 34px;
  height: 34px;
  object-fit: contain;
  filter: drop-shadow(0 0 3px rgba(0, 0, 0, 0.95)) drop-shadow(0 0 10px rgb(190, 240, 255));
  z-index: 2;
}

.flower-glow {
  position: absolute;
  bottom: -2px;
  right: -10px;
  width: 30px;
  height: 30px;
  object-fit: contain;
  filter: drop-shadow(0 0 3px rgba(0, 0, 0, 0.9)) drop-shadow(0 0 10px rgb(255, 190, 218));
  z-index: 2;
}

.crucial-aura {
  filter: drop-shadow(0 0 3px rgba(255, 225, 242, 0.9)) drop-shadow(0 0 9px rgb(222, 64, 150))
    drop-shadow(0 0 18px rgba(190, 30, 110, 0.85));
}

.synchro-badge {
  background-image: linear-gradient(180deg, #eafff6 0%, #6ef2c8 45%, #1cb898 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  filter: drop-shadow(0 0 1px #0f5e52) drop-shadow(0 1px 2px rgba(15, 94, 82, 0.6));
}
</style>
