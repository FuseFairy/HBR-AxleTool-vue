<script setup>
import { computed } from 'vue'
import TurnCard from '@/components/axle/TurnCard.vue'
import { useAxleStore } from '@/stores/axle'
import { useTeamStore } from '@/stores/team'
import { useSettingStore } from '@/stores/setting'
import { useAxleCollectionStore } from '@/stores/axleCollection'
import { serializeAxleV2 } from '@/utils/axleCodec'
import { useToast } from '@/composables/useToast'

const MAX_NAME_LEN = 35

const axleStore = useAxleStore()
const teamStore = useTeamStore()
const settingStore = useSettingStore()
const collectionStore = useAxleCollectionStore()
const toast = useToast()

const turnCount = computed(() => axleStore.items.filter((e) => e.kind === 'turn').length)

function handleSave() {
  if (!axleStore.axleId) return
  const compressed = serializeAxleV2({ teamStore, axleStore, settingStore })
  collectionStore.updateAxle(axleStore.axleId, axleStore.axleName, compressed)
  toast.success('Axle updated!')
}

function handleSaveAs() {
  if (!axleStore.hasItems) return
  const compressed = serializeAxleV2({ teamStore, axleStore, settingStore })
  const newId = collectionStore.addAxle(axleStore.axleName, compressed)
  axleStore.axleId = newId
  toast.success('Axle saved as new!')
}
</script>

<template>
  <section class="flex flex-col gap-4">
    <!-- Axle Name & Save Toolbar -->
    <div class="apple-card flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:p-4">
      <div class="min-w-0 flex-1">
        <div class="mb-1.5 flex items-center justify-between text-xs">
          <label for="axle-name-input" class="font-semibold uppercase tracking-wider text-[#8e8e93]">
            Axle Name
          </label>
          <span class="text-[#6e6e73]">{{ axleStore.axleName.length }} / {{ MAX_NAME_LEN }}</span>
        </div>
        <div class="flex items-center gap-2">
          <input
            id="axle-name-input"
            v-model="axleStore.axleName"
            type="text"
            :maxlength="MAX_NAME_LEN"
            placeholder="Untitled Axle..."
            class="input-dark"
          />
          <button
            type="button"
            class="icon-btn shrink-0 border border-white/[0.08] bg-[#1c1c1e] hover:bg-[#2c2c2e]"
            title="Save Axle"
            :disabled="!axleStore.axleId"
            @click="handleSave"
          >
            <span class="i-lucide-save text-base" />
          </button>
          <button
            type="button"
            class="icon-btn shrink-0 border border-white/[0.08] bg-[#1c1c1e] hover:bg-[#2c2c2e]"
            title="Save As New"
            :disabled="!axleStore.hasItems"
            @click="handleSaveAs"
          >
            <span class="i-lucide-file-plus-2 text-base" />
          </button>
        </div>
      </div>

      <div class="flex items-center justify-between gap-2 text-xs sm:flex-col sm:items-end">
        <span class="rounded-full bg-[#2c2c2e] px-2.5 py-1 font-medium text-[#d1d1d6]">
          {{ turnCount }} {{ turnCount === 1 ? 'Turn' : 'Turns' }}
        </span>
        <span v-if="!teamStore.hasAnyCharacter" class="text-[#ff9f0a]"> Add characters above first </span>
      </div>
    </div>

    <!-- Turn & Switch List -->
    <div v-if="axleStore.items.length" class="flex flex-col gap-4">
      <template v-for="(entry, i) in axleStore.items" :key="entry.id">
        <TurnCard v-if="entry.kind === 'turn'" :entry="entry" :index="i" :total="axleStore.items.length" />

        <!-- Switch Divider -->
        <div
          v-else
          class="flex items-center justify-between gap-3 rounded-2xl border border-[#ffd60a]/30 bg-[#161618]/92 px-4 py-2.5 backdrop-blur-xl"
        >
          <div class="flex items-center gap-2.5">
            <span class="h-2 w-2 rounded-full bg-[#ffd60a]" />
            <span class="font-xiaolai text-lg font-bold italic text-[#ffd60a]">Switch</span>
          </div>
          <div class="flex items-center gap-0.5">
            <button
              type="button"
              class="icon-btn h-8 w-8"
              title="Move Up"
              :disabled="i === 0"
              @click="axleStore.moveEntry(i, -1)"
            >
              <span class="i-lucide-chevron-up text-base" />
            </button>
            <button
              type="button"
              class="icon-btn h-8 w-8"
              title="Move Down"
              :disabled="i === axleStore.items.length - 1"
              @click="axleStore.moveEntry(i, 1)"
            >
              <span class="i-lucide-chevron-down text-base" />
            </button>
            <button
              type="button"
              class="icon-btn h-8 w-8 hover:text-[#ff453a]"
              title="Delete Switch"
              @click="axleStore.removeEntry(i)"
            >
              <span class="i-lucide-trash-2 text-sm" />
            </button>
          </div>
        </div>
      </template>
    </div>

    <!-- Bottom Add Controls -->
    <div class="flex flex-wrap items-center justify-center gap-2.5 py-2">
      <button
        type="button"
        class="inline-flex items-center gap-2 rounded-full border border-transparent bg-[#0a84ff] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all cursor-pointer hover:bg-[#3399ff] active:scale-[0.98] disabled:(opacity-35 cursor-not-allowed)"
        :disabled="!teamStore.hasAnyCharacter"
        @click="axleStore.addTurn({ copyPreviousFront: false })"
      >
        <span class="i-lucide-plus text-base" />
        <span>Add Turn</span>
      </button>

      <button
        v-if="turnCount > 0"
        type="button"
        class="inline-flex items-center gap-2 rounded-full border border-white/[0.12] bg-[#1c1c1e] px-4 py-2.5 text-sm font-semibold text-[#f5f5f7] transition-all cursor-pointer hover:bg-[#2c2c2e] active:scale-[0.98] disabled:(opacity-35 cursor-not-allowed)"
        :disabled="!teamStore.hasAnyCharacter"
        @click="axleStore.addTurn({ copyPreviousFront: true })"
      >
        <span class="i-lucide-users text-base text-[#64d2ff]" />
        <span>Next Turn (Keep Front)</span>
      </button>

      <button
        type="button"
        class="inline-flex items-center gap-2 rounded-full border border-[#ffd60a]/30 bg-[#1c1c1e] px-4 py-2.5 text-sm font-semibold text-[#ffd60a] transition-all cursor-pointer hover:bg-[#2c2c2e] active:scale-[0.98] disabled:(opacity-35 cursor-not-allowed)"
        :disabled="!teamStore.hasAnyCharacter"
        @click="axleStore.addSwitch()"
      >
        <span class="i-lucide-arrow-left-right text-base" />
        <span>Add Switch</span>
      </button>
    </div>
  </section>
</template>
