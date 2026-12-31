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
    <!-- Axle Name & Save Bar -->
    <div class="glass-card flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:p-4">
      <div class="min-w-0 flex-1">
        <div class="mb-1 flex items-center justify-between text-xs">
          <label for="axle-name-input" class="font-serif text-accent-pink">Axle Name</label>
          <span class="text-zinc-400">{{ axleStore.axleName.length }} / {{ MAX_NAME_LEN }}</span>
        </div>
        <div class="flex items-center gap-2">
          <input
            id="axle-name-input"
            v-model="axleStore.axleName"
            type="text"
            :maxlength="MAX_NAME_LEN"
            placeholder="Enter your axle name..."
            class="input-dark bg-purple-950/35 border-purple-300/25"
          />
          <button
            type="button"
            class="icon-btn shrink-0 border border-white/12 bg-white/6 hover:bg-purple-500/25"
            title="Save Axle"
            :disabled="!axleStore.axleId"
            @click="handleSave"
          >
            <span class="i-lucide-save text-base" />
          </button>
          <button
            type="button"
            class="icon-btn shrink-0 border border-white/12 bg-white/6 hover:bg-purple-500/25"
            title="Save As New"
            :disabled="!axleStore.hasItems"
            @click="handleSaveAs"
          >
            <span class="i-lucide-file-plus-2 text-base" />
          </button>
        </div>
      </div>

      <div class="flex items-center justify-between gap-2 text-xs text-zinc-300 sm:flex-col sm:items-end">
        <span class="font-serif text-purple-200">{{ turnCount }} Turns</span>
        <span v-if="!teamStore.hasAnyCharacter" class="text-amber-300"> Add characters above first </span>
      </div>
    </div>

    <!-- Turn & Switch List -->
    <div v-if="axleStore.items.length" class="flex flex-col gap-3">
      <template v-for="(entry, i) in axleStore.items" :key="entry.id">
        <TurnCard v-if="entry.kind === 'turn'" :entry="entry" :index="i" :total="axleStore.items.length" />

        <!-- Switch Divider Card -->
        <div
          v-else
          class="flex items-center justify-between gap-3 rounded-2xl border border-amber-300/35 border-l-4 border-l-amber-400 bg-zinc-950/85 px-4 py-2.5 shadow-md"
        >
          <div class="flex items-center gap-2">
            <span class="i-lucide-arrow-left-right text-amber-300" />
            <span class="font-xiaolai text-lg font-bold italic text-amber-300">Switch</span>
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
              class="icon-btn h-8 w-8 hover:text-rose-400"
              title="Delete Switch"
              @click="axleStore.removeEntry(i)"
            >
              <span class="i-lucide-trash-2 text-sm" />
            </button>
          </div>
        </div>
      </template>
    </div>

    <!-- Add Turn / Switch Controls -->
    <div class="flex flex-wrap items-center justify-center gap-2.5 py-2">
      <button
        type="button"
        class="inline-flex items-center gap-2 rounded-xl border border-purple-400/55 bg-purple-500/20 px-4 py-2.5 text-sm font-semibold text-purple-100 transition-all cursor-pointer hover:bg-purple-500/35 disabled:(opacity-40 cursor-not-allowed)"
        :disabled="!teamStore.hasAnyCharacter"
        @click="axleStore.addTurn({ copyPreviousFront: false })"
      >
        <span class="i-lucide-plus-circle text-base" />
        <span>Add Turn</span>
      </button>

      <button
        v-if="turnCount > 0"
        type="button"
        class="inline-flex items-center gap-2 rounded-xl border border-cyan-300/50 bg-cyan-500/15 px-4 py-2.5 text-sm font-semibold text-cyan-100 transition-all cursor-pointer hover:bg-cyan-500/28 disabled:(opacity-40 cursor-not-allowed)"
        :disabled="!teamStore.hasAnyCharacter"
        @click="axleStore.addTurn({ copyPreviousFront: true })"
      >
        <span class="i-lucide-users text-base" />
        <span>Next Turn (Keep Front)</span>
      </button>

      <button
        type="button"
        class="inline-flex items-center gap-2 rounded-xl border border-amber-300/45 bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-amber-200 transition-all cursor-pointer hover:bg-amber-500/28 disabled:(opacity-40 cursor-not-allowed)"
        :disabled="!teamStore.hasAnyCharacter"
        @click="axleStore.addSwitch()"
      >
        <span class="i-lucide-arrow-left-right text-base" />
        <span>Add Switch</span>
      </button>
    </div>
  </section>
</template>
