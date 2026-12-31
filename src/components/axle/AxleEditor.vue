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
  <section class="flex flex-col gap-5">
    <!-- Axle Name Bar -->
    <div class="surface-card flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
      <div class="flex min-w-0 flex-1 items-center gap-2">
        <input
          id="axle-name-input"
          v-model="axleStore.axleName"
          type="text"
          :maxlength="MAX_NAME_LEN"
          placeholder="Axle title..."
          class="input-dark"
        />
        <button
          type="button"
          class="icon-btn shrink-0 bg-[#23262f] hover:bg-[#2c303b]"
          title="Save Axle"
          :disabled="!axleStore.axleId"
          @click="handleSave"
        >
          <span class="i-lucide-save text-base" />
        </button>
        <button
          type="button"
          class="icon-btn shrink-0 bg-[#23262f] hover:bg-[#2c303b]"
          title="Save As New"
          :disabled="!axleStore.hasItems"
          @click="handleSaveAs"
        >
          <span class="i-lucide-file-plus-2 text-base" />
        </button>
      </div>

      <div class="flex items-center justify-between gap-3 text-xs text-[#878b96] sm:justify-end">
        <span>{{ axleStore.axleName.length }}/{{ MAX_NAME_LEN }}</span>
        <span>{{ turnCount }} {{ turnCount === 1 ? 'Turn' : 'Turns' }}</span>
        <span v-if="!teamStore.hasAnyCharacter" class="text-[#e2ab68]">Add characters above first</span>
      </div>
    </div>

    <!-- Turn & Switch List -->
    <div v-if="axleStore.items.length" class="flex flex-col gap-5">
      <template v-for="(entry, i) in axleStore.items" :key="entry.id">
        <TurnCard v-if="entry.kind === 'turn'" :entry="entry" :index="i" :total="axleStore.items.length" />

        <div v-else class="surface-card flex items-center justify-between gap-3 px-4 py-2">
          <div class="flex items-center gap-2">
            <span class="h-1.5 w-1.5 rounded-full bg-[#dcc477]" />
            <span class="font-xiaolai text-base font-bold italic text-[#e5d296]">Switch</span>
          </div>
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
              class="icon-btn h-7.5 w-7.5 hover:text-[#e07a7a]"
              title="Delete Switch"
              @click="axleStore.removeEntry(i)"
            >
              <span class="i-lucide-trash-2 text-sm" />
            </button>
          </div>
        </div>
      </template>
    </div>

    <!-- Add Turn Controls -->
    <div class="flex flex-wrap items-center justify-center gap-2 py-1">
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-xl bg-[#7aa2f7] px-4 py-2 text-sm font-semibold text-[#121317] transition-colors cursor-pointer hover:bg-[#93b4f9] disabled:(opacity-35 cursor-not-allowed)"
        :disabled="!teamStore.hasAnyCharacter"
        @click="axleStore.addTurn({ copyPreviousFront: false })"
      >
        <span class="i-lucide-plus text-base" />
        <span>Add Turn</span>
      </button>

      <button
        v-if="turnCount > 0"
        type="button"
        class="inline-flex items-center gap-1.5 rounded-xl bg-[#23262f] px-4 py-2 text-sm font-medium text-[#e6e7eb] transition-colors cursor-pointer hover:bg-[#2c303b] disabled:(opacity-35 cursor-not-allowed)"
        :disabled="!teamStore.hasAnyCharacter"
        @click="axleStore.addTurn({ copyPreviousFront: true })"
      >
        <span class="i-lucide-users text-base text-[#7cc5c9]" />
        <span>Next Turn (Keep Front)</span>
      </button>

      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-xl bg-[#23262f] px-4 py-2 text-sm font-medium text-[#e5d296] transition-colors cursor-pointer hover:bg-[#2c303b] disabled:(opacity-35 cursor-not-allowed)"
        :disabled="!teamStore.hasAnyCharacter"
        @click="axleStore.addSwitch()"
      >
        <span class="i-lucide-arrow-left-right text-base" />
        <span>Switch</span>
      </button>
    </div>
  </section>
</template>
