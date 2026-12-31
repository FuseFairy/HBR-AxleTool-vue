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
    <div class="flex flex-col gap-4 p-4 sm:p-5">
      <!-- Selected Character Summary -->
      <div
        v-if="styleInfo && charInfo"
        class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.1] bg-[#1c1c1e] p-3"
      >
        <div class="flex min-w-0 items-center gap-3">
          <img
            :src="getAssetUrl(styleInfo.imgPath)"
            :alt="getLocalizedName(styleInfo.names, lang)"
            class="h-14 w-14 shrink-0 rounded-2xl object-cover ring-1 ring-white/15"
          />
          <div class="min-w-0">
            <div class="text-xs text-[#a1a1a6]">
              {{ styleInfo.squad }} · {{ getLocalizedName(charInfo.names, lang) }}
            </div>
            <div class="truncate text-sm font-semibold text-[#f5f5f7] sm:text-base">
              {{ getLocalizedName(styleInfo.names, lang) }}
            </div>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="pill-btn border-white/[0.12] bg-[#2c2c2e] text-[#f5f5f7] hover:bg-[#3a3a3c]"
            @click="showMainPicker = !showMainPicker"
          >
            <span class="i-lucide-repeat-2 text-sm" />
            {{ showMainPicker ? 'Hide Picker' : 'Change' }}
          </button>
          <button
            type="button"
            class="pill-btn border-[#ff453a]/35 bg-[#ff453a]/12 text-[#ff6961] hover:bg-[#ff453a]/22"
            @click="handleClearMainSlot"
          >
            <span class="i-lucide-trash-2 text-sm" />
            Clear
          </button>
        </div>
      </div>

      <!-- Visual Quick Picker -->
      <div v-if="showMainPicker || !styleInfo">
        <StyleQuickPicker :model-value="slot.styleId" @select="handleSelectMainStyle" />
      </div>

      <!-- Character Settings (Apple Grouped Sections) -->
      <template v-if="styleInfo">
        <section class="rounded-2xl border border-white/[0.08] bg-[#1c1c1e] p-3.5">
          <div class="mb-2.5 flex items-center justify-between">
            <span class="text-xs font-semibold uppercase tracking-wider text-[#8e8e93]">
              Rank &amp; Flower
            </span>
            <button
              type="button"
              class="flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer"
              :class="
                slot.flower
                  ? 'border-[#ff6482]/60 bg-[#ff6482]/16 text-[#ff8da3]'
                  : 'border-white/[0.08] bg-[#2c2c2e] text-[#a1a1a6] hover:text-white'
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
              class="h-8 w-8 rounded-lg border text-xs font-semibold transition-all cursor-pointer"
              :class="
                slot.rank === r
                  ? 'border-[#0a84ff] bg-[#0a84ff] text-white'
                  : 'border-white/[0.08] bg-[#2c2c2e] text-[#d1d1d6] hover:bg-[#3a3a3c]'
              "
              @click="setRank(r)"
            >
              {{ r }}
            </button>
          </div>
        </section>

        <section class="rounded-2xl border border-white/[0.08] bg-[#1c1c1e] p-3.5">
          <div class="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#8e8e93]">Earring</div>
          <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <button
              v-for="ear in EARRINGS"
              :key="ear.id"
              type="button"
              class="flex items-center gap-2 rounded-xl border p-2 text-left text-xs transition-all cursor-pointer"
              :class="
                slot.earring === ear.id
                  ? 'border-[#ffd60a]/65 bg-[#ffd60a]/14 text-[#ffe24d]'
                  : 'border-white/[0.06] bg-[#2c2c2e]/75 text-[#d1d1d6] hover:bg-[#3a3a3c]'
              "
              @click="toggleEarring(ear.id)"
            >
              <img :src="getAssetUrl(ear.icon)" :alt="ear.id" class="h-6.5 w-6.5 shrink-0 object-contain" />
              <span class="truncate">{{ getLocalizedName(ear.names, lang) }}</span>
            </button>
          </div>
        </section>

        <section class="rounded-2xl border border-white/[0.08] bg-[#1c1c1e] p-3.5">
          <div class="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#8e8e93]">
            Passive Skill
          </div>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="p in styleInfo.passives"
              :key="p.id"
              type="button"
              class="rounded-full border px-3 py-1 text-xs font-medium transition-all cursor-pointer"
              :class="
                slot.passives.includes(p.id)
                  ? 'border-[#0a84ff]/70 bg-[#0a84ff]/20 text-[#5eaeff]'
                  : 'border-white/[0.08] bg-[#2c2c2e] text-[#d1d1d6] hover:bg-[#3a3a3c]'
              "
              @click="togglePassive(p.id)"
            >
              {{ getLocalizedName(p.names, lang) }}
            </button>
          </div>
        </section>

        <section class="grid gap-4 rounded-2xl border border-white/[0.08] bg-[#1c1c1e] p-3.5 sm:grid-cols-2">
          <div>
            <div class="mb-2 text-xs font-semibold uppercase tracking-wider text-[#8e8e93]">
              Spiritual Rupture
            </div>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="lv in SPIRITUAL_OPTIONS"
                :key="lv"
                type="button"
                class="h-8 rounded-lg border px-2.5 text-xs font-semibold transition-all cursor-pointer"
                :class="
                  slot.spiritual === lv
                    ? 'border-[#64d2ff]/70 bg-[#64d2ff]/20 text-[#64d2ff]'
                    : 'border-white/[0.08] bg-[#2c2c2e] text-[#d1d1d6] hover:bg-[#3a3a3c]'
                "
                @click="toggleSpiritual(lv)"
              >
                +{{ lv }}
              </button>
            </div>
          </div>

          <div>
            <div class="mb-2 flex items-center justify-between">
              <span class="text-xs font-semibold uppercase tracking-wider text-[#8e8e93]">
                Reincarnation · <strong class="text-[#f5f5f7]">{{ slot.reincarnation ?? '-' }}</strong>
              </span>
              <button
                v-if="slot.reincarnation"
                type="button"
                class="text-xs text-[#0a84ff] hover:underline cursor-pointer"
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
              class="w-full accent-[#0a84ff] cursor-pointer"
              @input="setReincarnation($event.target.value)"
            />
            <div class="mt-0.5 flex justify-between text-[10px] text-[#6e6e73]">
              <span>None</span>
              <span>10</span>
              <span>20</span>
            </div>
          </div>
        </section>

        <!-- Resonance -->
        <section class="rounded-2xl border border-[#64d2ff]/25 bg-[#1c1c1e] p-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <label class="flex items-center gap-2 text-sm font-semibold text-[#64d2ff] cursor-pointer">
              <input
                type="checkbox"
                :checked="hasResonance"
                class="h-4 w-4 accent-[#64d2ff] cursor-pointer"
                @change="toggleResonance"
              />
              <span>Resonance</span>
            </label>
            <label
              v-if="hasResonance"
              class="flex items-center gap-1.5 text-xs font-semibold text-[#ff6482] cursor-pointer"
            >
              <input
                type="checkbox"
                :checked="slot.support?.crucial"
                class="h-4 w-4 accent-[#ff6482] cursor-pointer"
                @change="toggleSupportCrucial"
              />
              <span>Crucial</span>
            </label>
          </div>

          <div v-if="hasResonance" class="mt-3 flex flex-col gap-3">
            <div
              v-if="supportInfo && supportChar"
              class="flex items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#2c2c2e]/70 p-2.5"
            >
              <div class="flex min-w-0 items-center gap-2.5">
                <img
                  :src="getAssetUrl(supportInfo.imgPath)"
                  :alt="getLocalizedName(supportInfo.names, lang)"
                  class="h-11 w-11 shrink-0 rounded-full object-cover"
                  :class="slot.support?.crucial ? 'ring-2 ring-[#ff6482]' : 'ring-1 ring-[#64d2ff]/50'"
                />
                <div class="min-w-0">
                  <div class="text-[11px] text-[#a1a1a6]">
                    {{ supportInfo.squad }} · {{ getLocalizedName(supportChar.names, lang) }}
                  </div>
                  <div class="truncate text-xs font-semibold text-[#f5f5f7]">
                    {{ getLocalizedName(supportInfo.names, lang) }}
                  </div>
                </div>
              </div>
              <button
                type="button"
                class="pill-btn border-white/[0.12] bg-[#3a3a3c] text-[#f5f5f7] hover:bg-[#48484a]"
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
              <div class="mb-1.5 text-xs text-[#a1a1a6]">Support Rank</div>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="r in RANK_OPTIONS"
                  :key="r"
                  type="button"
                  class="h-7 w-7 rounded-lg border text-xs font-semibold transition-all cursor-pointer"
                  :class="
                    slot.support?.rank === r
                      ? 'border-[#64d2ff] bg-[#64d2ff]/25 text-white'
                      : 'border-white/[0.08] bg-[#2c2c2e] text-[#d1d1d6] hover:bg-[#3a3a3c]'
                  "
                  @click="setSupportRank(r)"
                >
                  {{ r }}
                </button>
              </div>
            </div>
          </div>
        </section>
      </template>
    </div>
  </BaseModal>
</template>
