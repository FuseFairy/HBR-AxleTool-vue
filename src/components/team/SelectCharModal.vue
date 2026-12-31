<script setup>
import { computed, ref } from 'vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import StyleQuickPicker from '@/components/team/StyleQuickPicker.vue'
import { EARRINGS, RANK_OPTIONS, SPIRITUAL_OPTIONS, getLocalizedName } from '@/data/constants'
import { getCharacter, getStyle } from '@/data/registry'
import { getAssetUrl } from '@/utils/assets'
import { useTeamStore } from '@/stores/team'
import { useAxleStore } from '@/stores/axle'
import { useSettingStore } from '@/stores/setting'

const props = defineProps({
  teamId: { type: Number, required: true },
  slotIdx: { type: Number, required: true },
})

const emit = defineEmits(['close'])

const teamStore = useTeamStore()
const axleStore = useAxleStore()
const settingStore = useSettingStore()

const lang = computed(() => settingStore.lang)
const slot = computed(() => teamStore.getSlot(props.teamId, props.slotIdx))
const styleInfo = computed(() => (slot.value.styleId ? getStyle(slot.value.styleId) : null))
const charInfo = computed(() => (styleInfo.value ? getCharacter(styleInfo.value.charId) : null))

const showMainPicker = ref(!slot.value.styleId)
const showSupportPicker = ref(false)

const supportInfo = computed(() =>
  slot.value.support?.styleId ? getStyle(slot.value.support.styleId) : null,
)
const supportChar = computed(() => (supportInfo.value ? getCharacter(supportInfo.value.charId) : null))
const hasResonance = computed(() => slot.value.support !== null)

function syncPurgeIfRemoved(oldStyleId) {
  if (!oldStyleId) return
  const validCharIds = new Set(teamStore.getTeamCharIds(props.teamId))
  axleStore.purgeRemovedStyle(props.teamId, oldStyleId, validCharIds)
}

function handleSelectMainStyle(newStyleId) {
  const oldStyleId = slot.value.styleId
  if (oldStyleId === newStyleId) {
    showMainPicker.value = false
    return
  }

  const newStyle = getStyle(newStyleId)
  const validPassiveSet = new Set((newStyle?.passives || []).map((p) => p.id))
  const keptPassives = slot.value.passives.filter((id) => validPassiveSet.has(id))

  teamStore.setSlot(props.teamId, props.slotIdx, {
    styleId: newStyleId,
    passives: keptPassives,
  })
  showMainPicker.value = false

  if (oldStyleId) syncPurgeIfRemoved(oldStyleId)
}

function handleClearMainSlot() {
  const oldStyleId = slot.value.styleId
  teamStore.clearSlot(props.teamId, props.slotIdx)
  showMainPicker.value = true
  showSupportPicker.value = false
  if (oldStyleId) syncPurgeIfRemoved(oldStyleId)
}

function setRank(val) {
  teamStore.setSlot(props.teamId, props.slotIdx, {
    rank: slot.value.rank === val ? null : val,
  })
}

function toggleFlower() {
  teamStore.setSlot(props.teamId, props.slotIdx, { flower: !slot.value.flower })
}

function toggleEarring(earringId) {
  teamStore.setSlot(props.teamId, props.slotIdx, {
    earring: slot.value.earring === earringId ? null : earringId,
  })
}

function togglePassive(passiveId) {
  const cur = slot.value.passives
  const next = cur.includes(passiveId) ? cur.filter((id) => id !== passiveId) : [...cur, passiveId]
  teamStore.setSlot(props.teamId, props.slotIdx, { passives: next })
}

function toggleSpiritual(level) {
  teamStore.setSlot(props.teamId, props.slotIdx, {
    spiritual: slot.value.spiritual === level ? null : level,
  })
}

function setReincarnation(val) {
  const num = Number(val)
  teamStore.setSlot(props.teamId, props.slotIdx, { reincarnation: num > 0 ? num : null })
}

function toggleResonance() {
  if (slot.value.support) {
    teamStore.setSlot(props.teamId, props.slotIdx, { support: null })
    showSupportPicker.value = false
  } else {
    teamStore.setSlot(props.teamId, props.slotIdx, {
      support: { styleId: null, rank: null, crucial: false },
    })
    showSupportPicker.value = true
  }
}

function handleSelectSupportStyle(styleId) {
  teamStore.setSlot(props.teamId, props.slotIdx, {
    support: {
      ...(slot.value.support || { rank: null, crucial: false }),
      styleId,
    },
  })
  showSupportPicker.value = false
}

function setSupportRank(rank) {
  if (!slot.value.support) return
  teamStore.setSlot(props.teamId, props.slotIdx, {
    support: {
      ...slot.value.support,
      rank: slot.value.support.rank === rank ? null : rank,
    },
  })
}

function toggleSupportCrucial() {
  if (!slot.value.support) return
  teamStore.setSlot(props.teamId, props.slotIdx, {
    support: {
      ...slot.value.support,
      crucial: !slot.value.support.crucial,
    },
  })
}
</script>

<template>
  <BaseModal :title="`Team ${teamId} · Slot ${slotIdx + 1}`" max-width="max-w-3xl" @close="emit('close')">
    <div class="flex flex-col gap-5 p-4 sm:p-5">
      <!-- Selected Character Summary -->
      <div
        v-if="styleInfo && charInfo"
        class="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#21242c] p-3"
      >
        <div class="flex min-w-0 items-center gap-3">
          <img
            :src="getAssetUrl(styleInfo.imgPath)"
            :alt="getLocalizedName(styleInfo.names, lang)"
            class="h-13 w-13 shrink-0 rounded-full object-cover"
          />
          <div class="min-w-0">
            <div class="text-xs text-[#878b96]">
              {{ styleInfo.squad }} · {{ getLocalizedName(charInfo.names, lang) }}
            </div>
            <div class="truncate text-sm font-semibold text-[#e6e7eb] sm:text-base">
              {{ getLocalizedName(styleInfo.names, lang) }}
            </div>
          </div>
        </div>
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            class="inline-flex h-8.5 items-center justify-center gap-1.5 rounded-full border border-white/12 bg-[#2a2e39] px-3.5 text-xs font-medium leading-none text-zinc-100 transition-colors cursor-pointer hover:border-white/22 hover:bg-[#343948]"
            @click="showMainPicker = !showMainPicker"
          >
            <span class="i-lucide-repeat-2 shrink-0 text-sm" />
            <span>{{ showMainPicker ? 'Hide Picker' : 'Change' }}</span>
          </button>
          <button
            type="button"
            class="inline-flex h-8.5 w-8.5 items-center justify-center rounded-full border border-rose-400/25 bg-rose-500/12 text-rose-400 transition-colors cursor-pointer hover:border-rose-400/45 hover:bg-rose-500/22 hover:text-rose-300"
            title="Clear"
            aria-label="Clear"
            @click="handleClearMainSlot"
          >
            <span class="i-lucide-trash-2 text-sm" />
          </button>
        </div>
      </div>

      <div v-if="showMainPicker || !styleInfo">
        <StyleQuickPicker :model-value="slot.styleId" @select="handleSelectMainStyle" />
      </div>

      <!-- Flat Hairline-Separated Attribute Sections (zero heavy nested boxes) -->
      <div v-if="styleInfo" class="flex flex-col divide-y divide-white/6">
        <section class="pb-4">
          <div class="mb-2.5 flex items-center justify-between">
            <span class="text-xs font-medium uppercase tracking-wider text-[#878b96]">
              Rank &amp; Flower
            </span>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer"
              :class="
                slot.flower
                  ? 'bg-[#d88ca4]/18 text-[#e8b4c4]'
                  : 'bg-[#23262f] text-[#878b96] hover:text-[#e6e7eb]'
              "
              @click="toggleFlower"
            >
              <img :src="getAssetUrl('common/flower.webp')" alt="Flower" class="h-4.5 w-4.5 object-contain" />
              <span>Flower</span>
            </button>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="r in RANK_OPTIONS"
              :key="r"
              type="button"
              class="h-8 w-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
              :class="
                slot.rank === r
                  ? 'bg-gradient-to-r from-[#e14b80] to-[#9b5de5] text-white'
                  : 'bg-[#1e212e] text-zinc-300 hover:bg-[#272b3b]'
              "
              @click="setRank(r)"
            >
              {{ r }}
            </button>
          </div>
        </section>

        <section class="py-4">
          <div class="mb-2.5 text-xs font-medium uppercase tracking-wider text-[#878b96]">Earring</div>
          <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <button
              v-for="ear in EARRINGS"
              :key="ear.id"
              type="button"
              class="flex items-center gap-2 rounded-lg p-2 text-left text-xs transition-colors cursor-pointer"
              :class="
                slot.earring === ear.id
                  ? 'bg-[#dcc477]/16 text-[#ebdca8]'
                  : 'bg-[#23262f] text-[#c8cbd4] hover:bg-[#2c303b]'
              "
              @click="toggleEarring(ear.id)"
            >
              <img :src="getAssetUrl(ear.icon)" :alt="ear.id" class="h-6 w-6 shrink-0 object-contain" />
              <span class="truncate">{{ getLocalizedName(ear.names, lang) }}</span>
            </button>
          </div>
        </section>

        <section class="py-4">
          <div class="mb-2.5 text-xs font-medium uppercase tracking-wider text-[#878b96]">Passive Skill</div>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="p in styleInfo.passives"
              :key="p.id"
              type="button"
              class="rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer"
              :class="
                slot.passives.includes(p.id)
                  ? 'bg-rose-500/20 text-rose-200 ring-1 ring-rose-400/45'
                  : 'bg-[#1e212e] text-zinc-300 hover:bg-[#272b3b]'
              "
              @click="togglePassive(p.id)"
            >
              {{ getLocalizedName(p.names, lang) }}
            </button>
          </div>
        </section>

        <section class="grid gap-4 py-4 sm:grid-cols-2">
          <div>
            <div class="mb-2 text-xs font-medium uppercase tracking-wider text-[#878b96]">
              Spiritual Rupture
            </div>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="lv in SPIRITUAL_OPTIONS"
                :key="lv"
                type="button"
                class="h-8 rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer"
                :class="
                  slot.spiritual === lv
                    ? 'bg-[#7cc5c9]/22 text-[#98d4d8]'
                    : 'bg-[#23262f] text-[#c8cbd4] hover:bg-[#2c303b]'
                "
                @click="toggleSpiritual(lv)"
              >
                +{{ lv }}
              </button>
            </div>
          </div>

          <div>
            <div class="mb-2 flex items-center justify-between">
              <span class="text-xs font-medium uppercase tracking-wider text-[#878b96]">
                Reincarnation · <strong class="text-[#e6e7eb]">{{ slot.reincarnation ?? '-' }}</strong>
              </span>
              <button
                v-if="slot.reincarnation"
                type="button"
                class="text-xs text-[#7aa2f7] hover:underline cursor-pointer"
                @click="setReincarnation(0)"
              >
                Clear
              </button>
            </div>
            <input
              type="range"
              min="0"
              max="20"
              step="1"
              :value="slot.reincarnation ?? 0"
              class="w-full accent-rose-400 cursor-pointer"
              @input="setReincarnation($event.target.value)"
            />
            <div class="mt-0.5 flex justify-between text-[10px] text-[#686c78]">
              <span>None</span>
              <span>10</span>
              <span>20</span>
            </div>
          </div>
        </section>

        <!-- Resonance -->
        <section class="pt-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <label class="flex items-center gap-2 text-sm font-medium text-[#7cc5c9] cursor-pointer">
              <input
                type="checkbox"
                :checked="hasResonance"
                class="h-4 w-4 accent-[#7cc5c9] cursor-pointer"
                @change="toggleResonance"
              />
              <span>Resonance</span>
            </label>
            <label
              v-if="hasResonance"
              class="flex items-center gap-1.5 text-xs font-medium text-[#e4a6b9] cursor-pointer"
            >
              <input
                type="checkbox"
                :checked="slot.support?.crucial"
                class="h-4 w-4 accent-[#d88ca4] cursor-pointer"
                @change="toggleSupportCrucial"
              />
              <span>Crucial</span>
            </label>
          </div>

          <div v-if="hasResonance" class="mt-3 flex flex-col gap-3">
            <div
              v-if="supportInfo && supportChar"
              class="flex items-center justify-between gap-2 rounded-xl bg-[#21242c] p-2.5"
            >
              <div class="flex min-w-0 items-center gap-2.5">
                <img
                  :src="getAssetUrl(supportInfo.imgPath)"
                  :alt="getLocalizedName(supportInfo.names, lang)"
                  class="h-10.5 w-10.5 shrink-0 rounded-full object-cover"
                  :class="slot.support?.crucial ? 'ring-2 ring-[#d88ca4]' : ''"
                />
                <div class="min-w-0">
                  <div class="text-[11px] text-[#878b96]">
                    {{ supportInfo.squad }} · {{ getLocalizedName(supportChar.names, lang) }}
                  </div>
                  <div class="truncate text-xs font-medium text-[#e6e7eb]">
                    {{ getLocalizedName(supportInfo.names, lang) }}
                  </div>
                </div>
              </div>
              <button
                type="button"
                class="inline-flex h-8 items-center justify-center rounded-full border border-white/12 bg-[#2a2e39] px-3 text-xs font-medium leading-none text-zinc-100 transition-colors cursor-pointer hover:border-white/22 hover:bg-[#343948]"
                @click="showSupportPicker = !showSupportPicker"
              >
                {{ showSupportPicker ? 'Hide' : 'Change' }}
              </button>
            </div>

            <StyleQuickPicker
              v-if="showSupportPicker || !supportInfo"
              :model-value="slot.support?.styleId || null"
              compact
              @select="handleSelectSupportStyle"
            />

            <div v-if="supportInfo">
              <div class="mb-1.5 text-xs text-[#878b96]">Support Rank</div>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="r in RANK_OPTIONS"
                  :key="r"
                  type="button"
                  class="h-7 w-7 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                  :class="
                    slot.support?.rank === r
                      ? 'bg-[#7cc5c9] text-[#121317]'
                      : 'bg-[#23262f] text-[#c8cbd4] hover:bg-[#2c303b]'
                  "
                  @click="setSupportRank(r)"
                >
                  {{ r }}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  </BaseModal>
</template>
