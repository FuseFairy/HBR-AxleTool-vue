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
  <section class="flex flex-col gap-6">
    <!-- Axle Name & Save Bar -->
    <div class="surface-card flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
      <div class="flex min-w-0 flex-1 items-center gap-2">
        <input
          id="axle-name-input"
          v-model="axleStore.axleName"
          type="text"
          :maxlength="MAX_NAME_LEN"
          placeholder="Axle title..."
          class="input-dark h-10.5 text-base font-semibold text-zinc-50 sm:text-lg"
        />
        <button
          type="button"
          class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#1e212e] text-zinc-200 transition-colors cursor-pointer hover:border-white/20 hover:bg-[#282d3f] hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
          title="Save Axle"
          :disabled="!axleStore.axleId"
          @click="handleSave"
        >
          <span class="i-lucide-save text-lg" />
        </button>
        <button
          type="button"
          class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#1e212e] text-zinc-200 transition-colors cursor-pointer hover:border-white/20 hover:bg-[#282d3f] hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
          title="Save As New"
          :disabled="!axleStore.hasItems"
          @click="handleSaveAs"
        >
          <span class="i-lucide-file-plus-2 text-lg" />
        </button>
      </div>

      <div class="flex items-center justify-between gap-3 text-xs text-zinc-500 sm:justify-end">
        <span class="tabular-nums">{{ axleStore.axleName.length }}/{{ MAX_NAME_LEN }}</span>
        <span class="font-semibold text-zinc-300">
          {{ turnCount }} {{ turnCount === 1 ? 'Turn' : 'Turns' }}
        </span>
        <span v-if="!teamStore.hasAnyCharacter" class="font-medium text-amber-300">
          Add characters above first
        </span>
      </div>
    </div>

    <!-- Turn & Switch List -->
    <div v-if="axleStore.items.length" class="flex flex-col gap-6">
      <template v-for="(entry, i) in axleStore.items" :key="entry.id">
        <TurnCard v-if="entry.kind === 'turn'" :entry="entry" :index="i" :total="axleStore.items.length" />

        <div v-else class="surface-card flex items-center justify-between gap-3 px-4 py-2.5">
          <div class="flex items-center gap-2.5">
            <span class="h-2 w-2 rounded-full bg-amber-300" />
            <span class="font-xiaolai text-lg font-bold italic text-amber-200">Switch</span>
          </div>
          <div class="flex items-center gap-0.5">
            <button
              type="button"
              class="icon-btn h-8 w-8"
              title="Move Up"
              :disabled="i === 0"
              @click="axleStore.moveEntry(i, -1)"
            >
              <span class="i-lucide-chevron-up text-lg" />
            </button>
            <button
              type="button"
              class="icon-btn h-8 w-8"
              title="Move Down"
              :disabled="i === axleStore.items.length - 1"
              @click="axleStore.moveEntry(i, 1)"
            >
              <span class="i-lucide-chevron-down text-lg" />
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
