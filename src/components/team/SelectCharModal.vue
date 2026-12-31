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

  // Keep rank/earring/spiritual/reincarnation/support if changing style of same character? Reset passives cleanly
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
      <!-- Selected character header -->
      <div
        v-if="styleInfo && charInfo"
        class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-purple-400/35 bg-purple-500/10 p-3"
      >
        <div class="flex min-w-0 items-center gap-3">
          <img
            :src="getAssetUrl(styleInfo.imgPath)"
            :alt="getLocalizedName(styleInfo.names, lang)"
            class="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-purple-400/60"
          />
          <div class="min-w-0">
            <div class="text-xs text-purple-200/80">
              {{ styleInfo.squad }} · {{ getLocalizedName(charInfo.names, lang) }}
            </div>
            <div class="truncate text-sm font-bold text-white sm:text-base">
              {{ getLocalizedName(styleInfo.names, lang) }}
            </div>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="pill-btn border-purple-400/50 bg-purple-500/20 text-purple-100 hover:bg-purple-500/35"
            @click="showMainPicker = !showMainPicker"
          >
            <span class="i-lucide-repeat-2 text-sm" />
            {{ showMainPicker ? 'Hide Picker' : 'Change Style' }}
          </button>
          <button
            type="button"
            class="pill-btn border-rose-400/45 bg-rose-500/15 text-rose-200 hover:bg-rose-500/30"
            @click="handleClearMainSlot"
          >
            <span class="i-lucide-trash-2 text-sm" />
            Clear
          </button>
        </div>
      </div>

      <!-- Visual quick picker -->
      <div v-if="showMainPicker || !styleInfo">
        <StyleQuickPicker :model-value="slot.styleId" @select="handleSelectMainStyle" />
      </div>

      <!-- Character configuration cards -->
      <template v-if="styleInfo">
        <!-- Rank & Flower -->
        <section class="rounded-xl border border-white/10 bg-white/3 p-3">
          <div class="mb-2 flex items-center justify-between">
            <span class="font-serif text-xs uppercase tracking-wider text-zinc-300">Rank & Flower</span>
            <button
              type="button"
              class="flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer"
              :class="
                slot.flower
                  ? 'border-pink-400/70 bg-pink-500/25 text-pink-100'
                  : 'border-white/12 bg-black/40 text-zinc-400 hover:text-white'
              "
              @click="toggleFlower"
            >
              <img :src="getAssetUrl('common/flower.webp')" alt="Flower" class="h-5 w-5 object-contain" />
              <span>Flower</span>
            </button>
          </div>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="r in RANK_OPTIONS"
              :key="r"
              type="button"
              class="h-8 w-8 rounded-lg border text-xs font-bold transition-all cursor-pointer"
              :class="
                slot.rank === r
                  ? 'border-purple-400 bg-purple-500/35 text-white'
                  : 'border-white/10 bg-black/40 text-zinc-300 hover:border-white/30'
              "
              @click="setRank(r)"
            >
              {{ r }}
            </button>
          </div>
        </section>

        <!-- Earring -->
        <section class="rounded-xl border border-white/10 bg-white/3 p-3">
          <div class="mb-2 font-serif text-xs uppercase tracking-wider text-zinc-300">Earring</div>
          <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <button
              v-for="ear in EARRINGS"
              :key="ear.id"
              type="button"
              class="flex items-center gap-2 rounded-xl border p-2 text-left text-xs transition-all cursor-pointer"
              :class="
                slot.earring === ear.id
                  ? 'border-amber-300/70 bg-amber-400/20 text-amber-100'
                  : 'border-white/10 bg-black/40 text-zinc-300 hover:border-white/25'
              "
              @click="toggleEarring(ear.id)"
            >
              <img :src="getAssetUrl(ear.icon)" :alt="ear.id" class="h-7 w-7 shrink-0 object-contain" />
              <span class="truncate">{{ getLocalizedName(ear.names, lang) }}</span>
            </button>
          </div>
        </section>

        <!-- Passive Skills -->
        <section class="rounded-xl border border-white/10 bg-white/3 p-3">
          <div class="mb-2 font-serif text-xs uppercase tracking-wider text-zinc-300">Passive Skill</div>
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="p in styleInfo.passives"
              :key="p.id"
              type="button"
              class="rounded-full border px-3 py-1 text-xs transition-all cursor-pointer"
              :class="
                slot.passives.includes(p.id)
                  ? 'border-sky-400/75 bg-sky-500/25 text-sky-100'
                  : 'border-white/10 bg-black/40 text-zinc-300 hover:border-white/25'
              "
              @click="togglePassive(p.id)"
            >
              {{ getLocalizedName(p.names, lang) }}
            </button>
          </div>
        </section>

        <!-- Spiritual Rupture & Reincarnation -->
        <section class="grid gap-3 rounded-xl border border-white/10 bg-white/3 p-3 sm:grid-cols-2">
          <div>
            <div class="mb-2 font-serif text-xs uppercase tracking-wider text-zinc-300">
              Spiritual Rupture
            </div>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="lv in SPIRITUAL_OPTIONS"
                :key="lv"
                type="button"
                class="h-8 rounded-lg border px-2.5 text-xs font-bold transition-all cursor-pointer"
                :class="
                  slot.spiritual === lv
                    ? 'border-cyan-300/75 bg-cyan-500/25 text-cyan-100'
                    : 'border-white/10 bg-black/40 text-zinc-300 hover:border-white/25'
                "
                @click="toggleSpiritual(lv)"
              >
                +{{ lv }}
              </button>
            </div>
          </div>

          <div>
            <div class="mb-2 flex items-center justify-between">
              <span class="font-serif text-xs uppercase tracking-wider text-zinc-300">
                Reincarnation: <strong class="text-white">{{ slot.reincarnation ?? '-' }}</strong>
              </span>
              <button
                v-if="slot.reincarnation"
                type="button"
                class="text-xs text-zinc-400 hover:text-white cursor-pointer"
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
              class="w-full accent-purple-400 cursor-pointer"
              @input="setReincarnation($event.target.value)"
            />
            <div class="mt-0.5 flex justify-between text-[10px] text-zinc-400">
              <span>None</span>
              <span>10</span>
              <span>20</span>
            </div>
          </div>
        </section>

        <!-- Resonance (Support) -->
        <section class="rounded-xl border border-cyan-300/25 bg-cyan-950/15 p-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <label class="flex items-center gap-2 font-serif text-sm text-cyan-200 cursor-pointer">
              <input
                type="checkbox"
                :checked="hasResonance"
                class="h-4 w-4 accent-cyan-300 cursor-pointer"
                @change="toggleResonance"
              />
              <span>Resonance</span>
            </label>
            <label
              v-if="hasResonance"
              class="flex items-center gap-1.5 text-xs font-semibold text-pink-300 cursor-pointer"
            >
              <input
                type="checkbox"
                :checked="slot.support?.crucial"
                class="h-4 w-4 accent-pink-500 cursor-pointer"
                @change="toggleSupportCrucial"
              />
              <span>Crucial</span>
            </label>
          </div>

          <div v-if="hasResonance" class="mt-3 flex flex-col gap-3">
            <div
              v-if="supportInfo && supportChar"
              class="flex items-center justify-between gap-2 rounded-xl border border-cyan-300/30 bg-black/40 p-2.5"
            >
              <div class="flex min-w-0 items-center gap-2.5">
                <img
                  :src="getAssetUrl(supportInfo.imgPath)"
                  :alt="getLocalizedName(supportInfo.names, lang)"
                  class="h-11 w-11 shrink-0 rounded-full object-cover"
                  :class="slot.support?.crucial ? 'ring-2 ring-pink-400' : 'ring-1 ring-cyan-300/50'"
                />
                <div class="min-w-0">
                  <div class="text-[11px] text-cyan-200/80">
                    {{ supportInfo.squad }} · {{ getLocalizedName(supportChar.names, lang) }}
                  </div>
                  <div class="truncate text-xs font-semibold text-white">
                    {{ getLocalizedName(supportInfo.names, lang) }}
                  </div>
                </div>
              </div>
              <button
                type="button"
                class="pill-btn border-cyan-300/45 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25"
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
              <div class="mb-1.5 text-xs text-cyan-100/80">Support Rank</div>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="r in RANK_OPTIONS"
                  :key="r"
                  type="button"
                  class="h-7 w-7 rounded-lg border text-xs font-bold transition-all cursor-pointer"
                  :class="
                    slot.support?.rank === r
                      ? 'border-cyan-300 bg-cyan-500/30 text-white'
                      : 'border-white/10 bg-black/40 text-zinc-300 hover:border-white/30'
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
