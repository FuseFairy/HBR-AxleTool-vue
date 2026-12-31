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
        <h3 class="mb-2.5 text-xs font-medium uppercase tracking-wider text-[#878b96]">
          {{ getLocalizedName(GAME_LABELS.transcendence, lang) }}
        </h3>
        <div class="grid grid-cols-3 gap-2 sm:grid-cols-5">
          <button
            v-for="item in TEAM_TACTICS.transcendence"
            :key="item.value"
            type="button"
            class="flex flex-col items-center justify-center gap-1.5 rounded-xl px-2 py-3 text-center transition-colors cursor-pointer"
            :class="
              currentTactics === item.value
                ? 'bg-[#b392d6]/18 text-[#e6e7eb] ring-1 ring-[#b392d6]/60'
                : 'bg-[#21242c] text-[#c8cbd4] hover:bg-[#282c36]'
            "
            @click="selectTactics(item.value)"
          >
            <img :src="getAssetUrl(item.icon)" :alt="item.value" class="h-8.5 w-8.5 object-contain" />
            <span class="text-xs leading-tight">
              {{ getLocalizedName(item.names, lang) }}
            </span>
          </button>
        </div>
      </section>

      <section>
        <h3 class="mb-2.5 text-xs font-medium uppercase tracking-wider text-[#878b96]">
          {{ getLocalizedName(GAME_LABELS.synchroTactics, lang) }}
        </h3>
        <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            v-for="item in TEAM_TACTICS.synchro"
            :key="item.value"
            type="button"
            class="flex flex-col items-center justify-center gap-1.5 rounded-xl px-2 py-3 text-center transition-colors cursor-pointer"
            :class="[
              currentTactics === item.value
                ? 'bg-[#7bc49e]/18 text-[#e6e7eb] ring-1 ring-[#7bc49e]/60'
                : 'bg-[#21242c] text-[#c8cbd4] hover:bg-[#282c36]',
              item.implemented === false && currentTactics !== item.value
                ? 'opacity-60 hover:opacity-100'
                : '',
            ]"
            @click="selectTactics(item.value)"
          >
            <img :src="getAssetUrl(item.icon)" :alt="item.squad" class="h-9.5 w-9.5 object-contain" />
            <span class="text-xs font-medium">{{ item.squad }}</span>
            <span
              v-if="item.implemented === false"
              class="rounded bg-[#dcc477]/14 px-1.5 py-0.5 text-[10px] leading-none text-[#e5d296]"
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
          class="inline-flex h-8.5 w-8.5 items-center justify-center rounded-full border border-rose-400/25 bg-rose-500/12 text-rose-400 transition-colors cursor-pointer hover:border-rose-400/45 hover:bg-rose-500/22 hover:text-rose-300"
          title="Clear Tactics"
          aria-label="Clear Tactics"
          @click="clearTactics"
        >
          <span class="i-lucide-trash-2 text-sm" />
        </button>
      </div>
    </template>
  </BaseModal>
</template>
