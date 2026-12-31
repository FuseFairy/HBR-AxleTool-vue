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
  <section class="flex flex-col">
    <!-- Open Editorial Document Header (visually distinct from Turn cards below) -->
    <div
      class="mb-4 flex flex-col gap-2.5 border-b border-white/10 pb-3.5 sm:flex-row sm:items-end sm:justify-between sm:gap-4"
    >
      <input
        id="axle-name-input"
        v-model="axleStore.axleName"
        type="text"
        :maxlength="MAX_NAME_LEN"
        placeholder="Untitled axle..."
        class="min-w-0 flex-1 border-b-2 border-transparent bg-transparent px-1 py-0.5 text-xl font-bold tracking-tight text-white placeholder-zinc-500 outline-none transition-colors focus:border-rose-400/75 sm:text-2xl"
      />

      <div class="flex items-center justify-between gap-3 sm:justify-end">
        <div class="flex items-center gap-2 text-xs text-zinc-500">
          <span class="tabular-nums">{{ axleStore.axleName.length }}/{{ MAX_NAME_LEN }}</span>
          <span class="opacity-40">·</span>
          <span class="font-semibold text-zinc-300">
            {{ turnCount }} {{ turnCount === 1 ? 'Turn' : 'Turns' }}
          </span>
          <span v-if="!teamStore.hasAnyCharacter" class="font-medium text-amber-300">
            · Add characters above first
          </span>
        </div>

        <div class="flex items-center gap-1">
          <button
            type="button"
            class="icon-btn h-8.5 w-8.5 border border-white/10 bg-[#1e212e]/85 text-zinc-200 hover:border-white/20 hover:bg-[#282d3f] hover:text-white"
            title="Save Axle"
            :disabled="!axleStore.axleId"
            @click="handleSave"
          >
            <span class="i-lucide-save text-base" />
          </button>
          <button
            type="button"
            class="icon-btn h-8.5 w-8.5 border border-white/10 bg-[#1e212e]/85 text-zinc-200 hover:border-white/20 hover:bg-[#282d3f] hover:text-white"
            title="Save As New"
            :disabled="!axleStore.hasItems"
            @click="handleSaveAs"
          >
            <span class="i-lucide-file-plus-2 text-base" />
          </button>
        </div>
      </div>
    </div>

    <!-- Tightly Grouped Turn & Switch Timeline Items -->
    <div v-if="axleStore.items.length" class="flex flex-col gap-3">
      <template v-for="(entry, i) in axleStore.items" :key="entry.id">
        <TurnCard v-if="entry.kind === 'turn'" :entry="entry" :index="i" :total="axleStore.items.length" />

        <div v-else class="flex items-center gap-3 px-2 py-1">
          <div class="h-px flex-1 bg-amber-300/30" />
          <span class="font-xiaolai text-base font-bold italic text-amber-200">Switch</span>
          <div class="h-px flex-1 bg-amber-300/30" />
          <div class="flex items-center gap-0.5">
            <button
              type="button"
              class="icon-btn h-7.5 w-7.5"
              title="Move Up"
              :disabled="i === 0"
              @click="axleStore.moveEntry(i, -1)"
            >
              <span class="i-lucide-chevron-up text-base" />
            </button>
            <button
              type="button"
              class="icon-btn h-7.5 w-7.5"
              title="Move Down"
              :disabled="i === axleStore.items.length - 1"
              @click="axleStore.moveEntry(i, 1)"
            >
              <span class="i-lucide-chevron-down text-base" />
            </button>
            <button
              type="button"
              class="icon-btn h-7.5 w-7.5 hover:text-rose-400"
              title="Delete Switch"
              @click="axleStore.removeEntry(i)"
            >
              <span class="i-lucide-trash-2 text-xs" />
            </button>
          </div>
        </div>
      </template>
    </div>

    <!-- Timeline Action Footer -->
    <div class="mt-6 flex flex-wrap items-center justify-center gap-2.5">
      <button
        type="button"
        class="btn-primary h-10 px-5"
        :disabled="!teamStore.hasAnyCharacter"
        @click="axleStore.addTurn({ copyPreviousFront: false })"
      >
        <span class="i-lucide-plus shrink-0 text-sm" />
        <span>Add Turn</span>
      </button>

      <button
        v-if="turnCount > 0"
        type="button"
        class="btn-pill h-10 px-4.5"
        :disabled="!teamStore.hasAnyCharacter"
        @click="axleStore.addTurn({ copyPreviousFront: true })"
      >
        <span class="i-lucide-copy-plus shrink-0 text-sm text-emerald-300" />
        <span>Copy Front</span>
      </button>

      <button
        type="button"
        class="btn-tint-amber h-10 px-4.5 text-sm font-medium"
        :disabled="!teamStore.hasAnyCharacter"
        @click="axleStore.addSwitch()"
      >
        <span class="i-lucide-arrow-left-right shrink-0 text-sm" />
        <span>Switch</span>
      </button>
    </div>
  </section>
</template>
