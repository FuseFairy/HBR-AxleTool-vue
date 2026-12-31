<script setup>
import { computed } from 'vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import { GAME_LABELS, TEAM_TACTICS, getLocalizedName } from '@/data/constants'
import { getAssetUrl } from '@/utils/assets'
import { useTeamStore } from '@/stores/team'
import { useSettingStore } from '@/stores/setting'

const props = defineProps({
  teamId: { type: Number, required: true },
})

const emit = defineEmits(['close'])

const teamStore = useTeamStore()
const settingStore = useSettingStore()

const lang = computed(() => settingStore.lang)
const currentTactics = computed(() => teamStore.teams[props.teamId]?.tactics || null)

function selectTactics(value) {
  teamStore.setTactics(props.teamId, currentTactics.value === value ? null : value)
  emit('close')
}

function clearTactics() {
  teamStore.setTactics(props.teamId, null)
  emit('close')
}
</script>

<template>
  <BaseModal title="Tactics" max-width="max-w-xl" @close="emit('close')">
    <div class="flex flex-col gap-5 p-4 sm:p-5">
      <!-- Transcendence -->
      <section>
        <h3
          class="mb-2.5 w-fit border-l-3 border-red-400 pl-2 text-sm font-black bg-gradient-to-r from-red-400 via-amber-300 via-sky-400 to-white bg-clip-text text-transparent"
        >
          {{ getLocalizedName(GAME_LABELS.transcendence, lang) }}
        </h3>
        <div class="grid grid-cols-3 gap-2 sm:grid-cols-5">
          <button
            v-for="item in TEAM_TACTICS.transcendence"
            :key="item.value"
            type="button"
            class="flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-center transition-all cursor-pointer"
            :class="
              currentTactics === item.value
                ? 'border-purple-400 bg-purple-500/25 shadow-[0_0_12px_rgba(180,90,255,0.45)]'
                : 'border-white/12 bg-white/4 hover:-translate-y-0.5 hover:border-purple-300/60 hover:bg-white/10'
            "
            @click="selectTactics(item.value)"
          >
            <img :src="getAssetUrl(item.icon)" :alt="item.value" class="h-9 w-9 object-contain" />
            <span class="text-xs font-semibold leading-tight text-zinc-100">
              {{ getLocalizedName(item.names, lang) }}
            </span>
          </button>
        </div>
      </section>

      <!-- Synchro -->
      <section>
        <h3
          class="mb-2.5 w-fit border-l-3 border-emerald-400 pl-2 text-sm font-bold bg-gradient-to-b from-emerald-100 via-teal-300 to-emerald-500 bg-clip-text text-transparent"
        >
          {{ getLocalizedName(GAME_LABELS.synchroTactics, lang) }}
        </h3>
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            v-for="item in TEAM_TACTICS.synchro"
            :key="item.value"
            type="button"
            class="flex flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-center transition-all cursor-pointer"
            :class="[
              currentTactics === item.value
                ? 'border-emerald-300 bg-emerald-500/25 shadow-[0_0_12px_rgba(92,232,196,0.45)]'
                : 'border-white/12 bg-white/4 hover:-translate-y-0.5 hover:border-emerald-300/60 hover:bg-white/10',
              item.implemented === false && currentTactics !== item.value
                ? 'opacity-65 hover:opacity-100'
                : '',
            ]"
            @click="selectTactics(item.value)"
          >
            <img :src="getAssetUrl(item.icon)" :alt="item.squad" class="h-10 w-10 object-contain" />
            <span class="text-xs font-semibold text-zinc-100">{{ item.squad }}</span>
            <span
              v-if="item.implemented === false"
              class="rounded-full border border-amber-300/45 bg-amber-400/15 px-1.5 py-0.5 text-[10px] leading-none text-amber-200"
            >
              {{ getLocalizedName(GAME_LABELS.unimplemented, lang) }}
            </span>
          </button>
        </div>
      </section>
    </div>

    <template v-if="currentTactics" #footer>
      <div class="flex justify-end">
        <button
          type="button"
          class="pill-btn border-rose-400/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/30"
          @click="clearTactics"
        >
          Reset Tactics
        </button>
      </div>
    </template>
  </BaseModal>
</template>
