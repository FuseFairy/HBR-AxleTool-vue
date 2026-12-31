<script setup>
import { computed } from 'vue'
import { EARRING_MAP, getLocalizedName } from '@/data/constants'
import { getStyle } from '@/data/registry'
import { getAssetUrl } from '@/utils/assets'

const props = defineProps({
  slot: { type: Object, required: true },
  lang: { type: String, required: true },
  showRank: { type: Boolean, default: true },
  showReincarnation: { type: Boolean, default: true },
  showEarring: { type: Boolean, default: true },
  showSpiritual: { type: Boolean, default: true },
  showFlower: { type: Boolean, default: true },
  showSupportDot: { type: Boolean, default: false },
})

const styleInfo = computed(() => (props.slot.styleId ? getStyle(props.slot.styleId) : null))
const earringInfo = computed(() => (props.slot.earring ? EARRING_MAP.get(props.slot.earring) : null))
</script>

<template>
  <div v-if="styleInfo" class="relative h-full w-full">
    <img
      :src="getAssetUrl(styleInfo.imgPath)"
      :alt="getLocalizedName(styleInfo.names, lang)"
      class="pointer-events-none h-full w-full rounded-full object-cover ring-1 ring-white/15"
      draggable="false"
    />

    <!-- Rank (Top-Right) -->
    <span
      v-if="showRank && slot.rank !== null"
      class="pointer-events-none absolute -right-1.5 -top-1 z-2 flex h-6.5 w-6.5 items-center justify-center rounded-full border border-sky-200/35 bg-[#1b1f2e]/92 font-xiaolai text-[17px] leading-none text-[#d2efff] shadow-[0_0_8px_rgba(165,220,255,0.45)]"
    >
      {{ slot.rank }}
    </span>

    <!-- Reincarnation (Top-Left, bell.webp) -->
    <span
      v-if="showReincarnation && slot.reincarnation !== null"
      class="pointer-events-none absolute -left-2 -top-1 z-2 flex h-7.5 w-7.5 items-center justify-center"
    >
      <img
        :src="getAssetUrl('common/bell.webp')"
        alt=""
        class="absolute inset-0 h-full w-full object-contain drop-shadow-[0_0_4px_rgba(226,120,234,0.85)]"
        draggable="false"
      />
      <span
        class="relative z-1 font-xiaolai text-[15px] leading-none text-[#fde8f8] [text-shadow:0_0_4px_#000,0_0_8px_#000]"
      >
        {{ slot.reincarnation }}
      </span>
    </span>

    <!-- Earring (Bottom-Left) -->
    <img
      v-if="showEarring && earringInfo"
      :src="getAssetUrl(earringInfo.icon)"
      alt=""
      class="pointer-events-none absolute -bottom-1 -left-2.5 z-2 h-8 w-8 object-contain drop-shadow-[0_0_5px_rgba(160,235,255,0.85)]"
      draggable="false"
    />

    <!-- Spiritual Rupture (Bottom-Center, soul.webp) -->
    <span
      v-if="showSpiritual && slot.spiritual !== null"
      class="pointer-events-none absolute -bottom-2.5 left-1/2 z-2 flex h-7 w-7 -translate-x-1/2 items-center justify-center"
    >
      <img
        :src="getAssetUrl('common/soul.webp')"
        alt=""
        class="absolute inset-0 h-full w-full rounded-full object-cover drop-shadow-[0_0_6px_rgba(234,120,124,0.85)]"
        draggable="false"
      />
      <span
        class="relative z-1 font-xiaolai text-[15px] leading-none text-[#fde8f8] [text-shadow:0_0_4px_#000,0_0_8px_#000]"
      >
        {{ slot.spiritual }}
      </span>
    </span>

    <!-- Flower (Bottom-Right) -->
    <img
      v-if="showFlower && slot.flower"
      :src="getAssetUrl('common/flower.webp')"
      alt=""
      class="pointer-events-none absolute -bottom-1 -right-2 z-2 h-7 w-7 object-contain drop-shadow-[0_0_5px_rgba(255,185,215,0.85)]"
      draggable="false"
    />

    <!-- Optional Resonance Indicator Dot (when no Reincarnation bell occupies top-left) -->
    <span
      v-if="showSupportDot && slot.support?.styleId && slot.reincarnation === null"
      class="pointer-events-none absolute -left-0.5 -top-0.5 z-2 h-3.5 w-3.5 rounded-full border-2 border-[#14161f]"
      :class="slot.support.crucial ? 'bg-pink-400' : 'bg-cyan-300'"
    />
  </div>
</template>
