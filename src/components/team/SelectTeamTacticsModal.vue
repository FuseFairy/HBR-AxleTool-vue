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
      <section>
        <h3 class="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#a1a1a6]">
          {{ getLocalizedName(GAME_LABELS.transcendence, lang) }}
        </h3>
        <div class="grid grid-cols-3 gap-2 sm:grid-cols-5">
          <button
            v-for="item in TEAM_TACTICS.transcendence"
            :key="item.value"
            type="button"
            class="flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 text-center transition-all cursor-pointer"
            :class="
              currentTactics === item.value
                ? 'border-[#bf5af2] bg-[#bf5af2]/18'
                : 'border-white/[0.08] bg-[#1c1c1e] hover:(border-white/20 bg-[#2c2c2e])'
            "
            @click="selectTactics(item.value)"
          >
            <img :src="getAssetUrl(item.icon)" :alt="item.value" class="h-9 w-9 object-contain" />
            <span class="text-xs font-medium leading-tight text-[#f5f5f7]">
              {{ getLocalizedName(item.names, lang) }}
            </span>
          </button>
        </div>
      </section>

      <section>
        <h3 class="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#a1a1a6]">
          {{ getLocalizedName(GAME_LABELS.synchroTactics, lang) }}
        </h3>
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            v-for="item in TEAM_TACTICS.synchro"
            :key="item.value"
            type="button"
            class="flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 text-center transition-all cursor-pointer"
            :class="[
              currentTactics === item.value
                ? 'border-[#30d158] bg-[#30d158]/16'
                : 'border-white/[0.08] bg-[#1c1c1e] hover:(border-white/20 bg-[#2c2c2e])',
              item.implemented === false && currentTactics !== item.value
                ? 'opacity-60 hover:opacity-100'
                : '',
            ]"
            @click="selectTactics(item.value)"
          >
            <img :src="getAssetUrl(item.icon)" :alt="item.squad" class="h-10 w-10 object-contain" />
            <span class="text-xs font-semibold text-[#f5f5f7]">{{ item.squad }}</span>
            <span
              v-if="item.implemented === false"
              class="rounded-full bg-[#ffd60a]/15 px-2 py-0.5 text-[10px] leading-none text-[#ffd60a]"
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
          class="pill-btn border-[#ff453a]/35 bg-[#ff453a]/12 text-[#ff6961] hover:bg-[#ff453a]/22"
          @click="clearTactics"
        >
          Reset Tactics
        </button>
      </div>
    </template>
  </BaseModal>
</template>
