<script setup>
import { computed, ref, watch } from 'vue'
import { SQUADS, getLocalizedName } from '@/data/constants'
import { getCharacter, getStyle, searchCharacters } from '@/data/registry'
import { getAssetUrl } from '@/utils/assets'
import { useSettingStore } from '@/stores/setting'

const props = defineProps({
  modelValue: { type: String, default: null },
  compact: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'select'])

const settingStore = useSettingStore()
const lang = computed(() => settingStore.lang)

const initialStyle = props.modelValue ? getStyle(props.modelValue) : null
const activeSquad = ref(initialStyle?.squad || '31A')
const selectedCharId = ref(initialStyle?.charId || null)
const searchQuery = ref('')

watch(
  () => props.modelValue,
  (newId) => {
    const st = newId ? getStyle(newId) : null
    if (st) {
      activeSquad.value = st.squad
      selectedCharId.value = st.charId
    }
  },
)

const isSearching = computed(() => searchQuery.value.trim().length > 0)

const filteredCharacters = computed(() =>
  searchCharacters(searchQuery.value, isSearching.value ? null : activeSquad.value),
)

const activeCharacter = computed(() => {
  if (selectedCharId.value) {
    const ch = getCharacter(selectedCharId.value)
    if (ch && (!isSearching.value || filteredCharacters.value.some((c) => c.id === ch.id))) {
      return ch
    }
  }
  return filteredCharacters.value[0] || null
})

function pickSquad(squadId) {
  searchQuery.value = ''
  activeSquad.value = squadId
  const chars = searchCharacters('', squadId)
  selectedCharId.value = chars[0]?.id || null
}

function pickCharacter(charId) {
  selectedCharId.value = charId
}

function pickStyle(styleId) {
  emit('update:modelValue', styleId)
  emit('select', styleId)
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <div class="relative">
      <span
        class="i-lucide-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#686c78]"
      />
      <input
        v-model="searchQuery"
        type="text"
        placeholder="Search character or style..."
        class="input-dark pl-9 pr-9"
      />
      <button
        v-if="searchQuery"
        type="button"
        class="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#878b96] hover:text-white cursor-pointer"
        aria-label="Clear search"
        @click="searchQuery = ''"
      >
        <span class="i-lucide-x text-xs" />
      </button>
    </div>

    <!-- Squad strip -->
    <div class="flex gap-1 overflow-x-auto pb-1">
      <button
        v-for="sq in SQUADS"
        :key="sq.id"
        type="button"
        class="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer"
        :class="
          !isSearching && activeSquad === sq.id
            ? 'bg-rose-500/20 text-rose-200'
            : 'text-zinc-400 hover:bg-white/6 hover:text-zinc-200'
        "
        @click="pickSquad(sq.id)"
      >
        <img :src="getAssetUrl(sq.icon)" :alt="sq.name" class="h-4.5 w-4.5 object-contain" />
        <span>{{ sq.id }}</span>
      </button>
    </div>

    <!-- Character avatars -->
    <div
      v-if="filteredCharacters.length"
      class="grid gap-1.5"
      :class="compact ? 'grid-cols-4 sm:grid-cols-6' : 'grid-cols-3 sm:grid-cols-6'"
    >
      <button
        v-for="ch in filteredCharacters"
        :key="ch.id"
        type="button"
        class="flex flex-col items-center gap-1 rounded-xl p-1.5 text-center transition-colors cursor-pointer"
        :class="
          activeCharacter?.id === ch.id
            ? 'bg-rose-500/18 text-white ring-1 ring-rose-400/50'
            : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
        "
        @click="pickCharacter(ch.id)"
      >
        <img
          :src="getAssetUrl(ch.iconPath)"
          :alt="getLocalizedName(ch.names, lang)"
          class="h-11 w-11 rounded-full object-cover"
          loading="lazy"
        />
        <span class="w-full truncate text-[11px] leading-tight">
          {{ getLocalizedName(ch.names, lang) }}
        </span>
      </button>
    </div>
    <p v-else class="py-4 text-center text-sm text-[#686c78]">No matching characters.</p>

    <!-- Styles of selected character -->
    <div v-if="activeCharacter" class="rounded-xl bg-[#21242c] p-3">
      <div class="mb-2 flex items-center justify-between text-xs">
        <span class="font-medium text-[#e6e7eb]">
          {{ getLocalizedName(activeCharacter.names, lang) }}
        </span>
        <span class="text-[#686c78]">{{ activeCharacter.styles.length }} Styles</span>
      </div>
      <div
        class="grid gap-1.5"
        :class="compact ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-4'"
      >
        <button
          v-for="st in activeCharacter.styles"
          :key="st.id"
          type="button"
          class="flex items-center gap-2 rounded-lg p-1.5 text-left transition-colors cursor-pointer"
          :class="
            modelValue === st.id
              ? 'bg-rose-500/22 text-white ring-1 ring-rose-400/60'
              : 'text-zinc-300 hover:bg-white/6'
          "
          @click="pickStyle(st.id)"
        >
          <img
            :src="getAssetUrl(st.imgPath)"
            :alt="getLocalizedName(st.names, lang)"
            class="h-10 w-10 shrink-0 rounded-full object-cover"
            loading="lazy"
          />
          <span class="line-clamp-2 text-xs leading-snug">
            {{ getLocalizedName(st.names, lang) }}
          </span>
        </button>
      </div>
    </div>
  </div>
</template>
