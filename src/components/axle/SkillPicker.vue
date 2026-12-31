<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import FloatingPopover from '@/components/ui/FloatingPopover.vue'
import { getLocalizedName } from '@/data/constants'
import { getSkill } from '@/data/registry'
import { useScrollLock } from '@/composables/useScrollLock'

const props = defineProps({
  modelValue: { type: String, default: null },
  groups: { type: Array, required: true },
  lang: { type: String, required: true },
})

const emit = defineEmits(['update:modelValue'])

const triggerEl = ref(null)
const isOpen = ref(false)
const searchQuery = ref('')
const isMobileSheet = ref(false)

useScrollLock(computed(() => isOpen.value && isMobileSheet.value))

const selectedSkill = computed(() => (props.modelValue ? getSkill(props.modelValue) : null))

const filteredGroups = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return props.groups
  return props.groups
    .map((g) => ({
      ...g,
      items: g.items.filter((sk) => {
        const name = getLocalizedName(sk.names, props.lang).toLowerCase()
        return name.includes(q) || `${sk.sp}sp`.includes(q)
      }),
    }))
    .filter((g) => g.items.length > 0)
})

function toggleOpen() {
  if (isOpen.value) {
    close()
    return
  }
  searchQuery.value = ''
  isMobileSheet.value = window.innerWidth < 640
  isOpen.value = true
}

function close() {
  isOpen.value = false
  searchQuery.value = ''
}

function pickSkill(skillId) {
  emit('update:modelValue', skillId)
  close()
}

function clearSkill() {
  emit('update:modelValue', null)
  close()
}

function onKeydown(e) {
  if (e.key === 'Escape' && isOpen.value && isMobileSheet.value) close()
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="min-w-0 flex-1">
    <button
      ref="triggerEl"
      type="button"
      class="flex h-10 w-full items-center justify-between gap-2 rounded-xl border px-3 text-left text-sm transition-colors cursor-pointer"
      :class="
        isOpen
          ? 'border-rose-400/60 bg-[#222636] text-white'
          : selectedSkill
            ? 'border-white/10 bg-[#1c1f2b] text-zinc-100 hover:border-white/20 hover:bg-[#222636]'
            : 'border-white/8 bg-[#1a1d28] text-zinc-500 hover:border-white/18 hover:bg-[#202433] hover:text-zinc-300'
      "
      @click="toggleOpen"
    >
      <span class="min-w-0 flex-1 truncate">
        {{ selectedSkill ? getLocalizedName(selectedSkill.names, lang) : 'Select skill' }}
      </span>
      <span
        class="i-lucide-chevron-down shrink-0 text-xs text-zinc-500 transition-transform"
        :class="isOpen ? 'rotate-180 text-zinc-300' : ''"
      />
    </button>

    <!-- Desktop Teleported Popover -->
    <FloatingPopover :open="isOpen && !isMobileSheet" :anchor-el="triggerEl" :width="288" @close="close">
      <div class="flex items-center gap-1.5 border-b border-white/8 p-2">
        <div class="relative min-w-0 flex-1">
          <span
            class="i-lucide-search pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-500"
          />
          <input
            v-model="searchQuery"
            type="text"
            placeholder="Filter skills..."
            class="w-full rounded-lg bg-white/6 py-1.5 pl-8 pr-2.5 text-xs text-zinc-100 placeholder-zinc-500 outline-none focus:bg-white/10"
          />
        </div>
        <button
          v-if="selectedSkill"
          type="button"
          class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-400 transition-colors cursor-pointer hover:bg-rose-500/15 hover:text-rose-300"
          title="Clear"
          aria-label="Clear"
          @click="clearSkill"
        >
          <span class="i-lucide-trash-2 text-xs" />
        </button>
      </div>

      <div class="max-h-72 overflow-y-auto overscroll-contain p-1.5">
        <template v-if="filteredGroups.length">
          <div v-for="grp in filteredGroups" :key="grp.key" class="mb-2 last:mb-0">
            <div class="px-2.5 py-1 text-[11px] font-semibold tracking-wider text-zinc-400">
              {{ grp.label }}
            </div>
            <div class="flex flex-col gap-0.5">
              <button
                v-for="sk in grp.items"
                :key="sk.id"
                type="button"
                class="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors cursor-pointer"
                :class="
                  modelValue === sk.id
                    ? 'bg-rose-500/20 text-rose-200 font-medium'
                    : 'text-zinc-200 hover:bg-white/8'
                "
                @click="pickSkill(sk.id)"
              >
                <span class="min-w-0 flex-1 truncate">{{ getLocalizedName(sk.names, lang) }}</span>
                <span class="shrink-0 rounded bg-white/7 px-1.5 py-0.5 text-[11px] text-zinc-400">
                  {{ sk.sp }}SP
                </span>
              </button>
            </div>
          </div>
        </template>
        <p v-else class="py-6 text-center text-xs text-zinc-500">No matching skills.</p>
      </div>
    </FloatingPopover>

    <!-- Mobile Bottom Sheet -->
    <teleport to="body">
      <transition name="modal">
        <div
          v-if="isOpen && isMobileSheet"
          class="fixed inset-0 z-[1300] flex items-end bg-black/65 backdrop-blur-sm"
          @click="close"
          @touchmove.self.prevent
        >
          <div
            class="modal-panel flex max-h-[78dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-white/10 bg-[#151720] text-zinc-100"
            @click.stop
          >
            <div class="flex justify-center pt-2.5">
              <span class="h-1 w-10 rounded-full bg-white/20" />
            </div>
            <div class="flex items-center justify-between border-b border-white/8 px-4 py-3">
              <span class="text-sm font-semibold text-zinc-100">Select Skill</span>
              <div class="flex items-center gap-1.5">
                <button
                  v-if="selectedSkill"
                  type="button"
                  class="inline-flex h-8 w-8 items-center justify-center rounded-full text-rose-400 transition-colors cursor-pointer hover:bg-rose-500/15 hover:text-rose-300"
                  title="Clear"
                  aria-label="Clear"
                  @click="clearSkill"
                >
                  <span class="i-lucide-trash-2 text-sm" />
                </button>
                <button type="button" class="icon-btn h-8 w-8" aria-label="Close" @click="close">
                  <span class="i-lucide-x text-base" />
                </button>
              </div>
            </div>
            <div class="border-b border-white/6 p-3">
              <input
                v-model="searchQuery"
                type="text"
                placeholder="Filter skills..."
                class="input-dark py-2 text-sm"
              />
            </div>
            <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">
              <template v-if="filteredGroups.length">
                <div v-for="grp in filteredGroups" :key="grp.key" class="mb-3 last:mb-0">
                  <div class="mb-1 px-2 text-xs font-semibold tracking-wider text-zinc-400">
                    {{ grp.label }}
                  </div>
                  <div class="flex flex-col gap-1">
                    <button
                      v-for="sk in grp.items"
                      :key="sk.id"
                      type="button"
                      class="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm transition-colors cursor-pointer"
                      :class="
                        modelValue === sk.id
                          ? 'bg-rose-500/20 text-rose-200 font-semibold'
                          : 'bg-white/3 text-zinc-200 active:bg-white/10'
                      "
                      @click="pickSkill(sk.id)"
                    >
                      <span class="min-w-0 flex-1 truncate">{{ getLocalizedName(sk.names, lang) }}</span>
                      <span class="shrink-0 rounded-md bg-white/8 px-2 py-0.5 text-xs text-zinc-300">
                        {{ sk.sp }}SP
                      </span>
                    </button>
                  </div>
                </div>
              </template>
              <p v-else class="py-8 text-center text-sm text-zinc-500">No matching skills.</p>
            </div>
          </div>
        </div>
      </transition>
    </teleport>
  </div>
</template>
