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

const filteredCharacters = computed(() => {
  return searchCharacters(searchQuery.value, isSearching.value ? null : activeSquad.value)
})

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
    <!-- Search bar -->
    <div class="relative">
      <span
        class="i-lucide-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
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
        class="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-zinc-400 hover:text-white"
        aria-label="Clear search"
        @click="searchQuery = ''"
      >
        <span class="i-lucide-x text-sm" />
      </button>
    </div>

    <!-- Squad selector strip -->
    <div class="flex gap-1.5 overflow-x-auto pb-1">
      <button
        v-for="sq in SQUADS"
        :key="sq.id"
        type="button"
        class="flex shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer"
        :class="
          !isSearching && activeSquad === sq.id
            ? 'border-purple-400/80 bg-purple-500/25 text-white shadow-[0_0_10px_rgba(180,107,224,0.3)]'
            : 'border-white/10 bg-white/4 text-zinc-300 hover:bg-white/10 hover:text-white'
        "
        @click="pickSquad(sq.id)"
      >
        <img :src="getAssetUrl(sq.icon)" :alt="sq.name" class="h-5 w-5 object-contain" />
        <span>{{ sq.id }}</span>
      </button>
    </div>

    <!-- Character portrait grid -->
    <div
      v-if="filteredCharacters.length"
      class="grid gap-1.5"
      :class="compact ? 'grid-cols-4 sm:grid-cols-6' : 'grid-cols-3 sm:grid-cols-6'"
    >
      <button
        v-for="ch in filteredCharacters"
        :key="ch.id"
        type="button"
        class="flex flex-col items-center gap-1 rounded-xl border p-1.5 text-center transition-all cursor-pointer"
        :class="
          activeCharacter?.id === ch.id
            ? 'border-purple-400/80 bg-purple-500/20 text-white'
            : 'border-white/8 bg-white/3 text-zinc-300 hover:border-white/25 hover:bg-white/8'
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
    <p v-else class="py-4 text-center text-sm text-zinc-400">No matching characters.</p>

    <!-- Styles of selected character -->
    <div v-if="activeCharacter" class="rounded-xl border border-white/10 bg-black/35 p-2.5">
      <div class="mb-2 flex items-center justify-between text-xs text-zinc-300">
        <span class="font-semibold text-purple-200">
          {{ getLocalizedName(activeCharacter.names, lang) }} · Styles
        </span>
        <span class="text-zinc-400">{{ activeCharacter.styles.length }}</span>
      </div>
      <div class="grid gap-2" :class="compact ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-4'">
        <button
          v-for="st in activeCharacter.styles"
          :key="st.id"
          type="button"
          class="group flex items-center gap-2 rounded-xl border p-1.5 text-left transition-all cursor-pointer"
          :class="
            modelValue === st.id
              ? 'border-purple-400 bg-purple-500/28 text-white shadow-[0_0_12px_rgba(180,107,224,0.35)]'
              : 'border-white/8 bg-white/4 text-zinc-200 hover:border-purple-300/50 hover:bg-white/10'
          "
          @click="pickStyle(st.id)"
        >
          <img
            :src="getAssetUrl(st.imgPath)"
            :alt="getLocalizedName(st.names, lang)"
            class="h-11 w-11 shrink-0 rounded-full object-cover transition-transform group-hover:scale-105"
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
