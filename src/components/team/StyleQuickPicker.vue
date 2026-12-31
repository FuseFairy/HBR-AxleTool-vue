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
    <!-- Search bar -->
    <div class="relative">
      <span
        class="i-lucide-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#6e6e73]"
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
        class="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#8e8e93] hover:text-white cursor-pointer"
        aria-label="Clear search"
        @click="searchQuery = ''"
      >
        <span class="i-lucide-x text-xs" />
      </button>
    </div>

    <!-- Squad selector strip -->
    <div class="flex gap-1.5 overflow-x-auto pb-1">
      <button
        v-for="sq in SQUADS"
        :key="sq.id"
        type="button"
        class="flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer"
        :class="
          !isSearching && activeSquad === sq.id
            ? 'border-[#0a84ff]/70 bg-[#0a84ff]/18 text-white'
            : 'border-white/[0.08] bg-[#1c1c1e] text-[#a1a1a6] hover:(bg-[#2c2c2e] text-white)'
        "
        @click="pickSquad(sq.id)"
      >
        <img :src="getAssetUrl(sq.icon)" :alt="sq.name" class="h-4.5 w-4.5 object-contain" />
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
            ? 'border-[#0a84ff]/70 bg-[#0a84ff]/14 text-white'
            : 'border-white/[0.06] bg-[#1c1c1e]/75 text-[#a1a1a6] hover:(border-white/18 bg-[#2c2c2e] text-white)'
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
    <p v-else class="py-4 text-center text-sm text-[#6e6e73]">No matching characters.</p>

    <!-- Styles of selected character -->
    <div v-if="activeCharacter" class="rounded-2xl border border-white/[0.08] bg-[#1c1c1e] p-3">
      <div class="mb-2.5 flex items-center justify-between text-xs">
        <span class="font-semibold text-[#f5f5f7]">
          {{ getLocalizedName(activeCharacter.names, lang) }}
        </span>
        <span class="text-[#8e8e93]">{{ activeCharacter.styles.length }} Styles</span>
      </div>
      <div class="grid gap-2" :class="compact ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-4'">
        <button
          v-for="st in activeCharacter.styles"
          :key="st.id"
          type="button"
          class="group flex items-center gap-2 rounded-xl border p-1.5 text-left transition-all cursor-pointer"
          :class="
            modelValue === st.id
              ? 'border-[#0a84ff] bg-[#0a84ff]/18 text-white'
              : 'border-white/[0.06] bg-[#2c2c2e]/70 text-[#e5e5ea] hover:(border-white/20 bg-[#3a3a3c])'
          "
          @click="pickStyle(st.id)"
        >
          <img
            :src="getAssetUrl(st.imgPath)"
            :alt="getLocalizedName(st.names, lang)"
            class="h-10.5 w-10.5 shrink-0 rounded-[10px] object-cover"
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
