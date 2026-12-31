import { defineConfig, presetIcons, presetWind4 } from 'unocss'

export default defineConfig({
  content: {
    pipeline: {
      include: [/\.(vue|html|js)($|\?)/],
    },
  },
  presets: [
    presetWind4(),
    presetIcons({
      scale: 1.15,
      extraProperties: {
        display: 'inline-block',
        'vertical-align': 'middle',
      },
    }),
  ],
  theme: {
    font: {
      sans: "'LXGW WenKai Mono TC', -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Noto Sans TC', sans-serif",
      serif: "'Gugi', -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif",
      xiaolai: "'Xiaolai', 'Noto Sans TC', sans-serif",
    },
  },
  shortcuts: {
    'icon-btn':
      'inline-flex items-center justify-center w-8.5 h-8.5 rounded-lg border-0 bg-transparent text-[#9a9da8] cursor-pointer transition-colors duration-150 hover:(bg-white/7 text-[#e6e7eb]) disabled:(opacity-30 cursor-not-allowed hover:bg-transparent)',
    'surface-card': 'rounded-2xl bg-[#1a1c22]/92 border border-white/6 backdrop-blur-md',
    'input-dark':
      'w-full rounded-lg bg-[#23262f] border border-transparent px-3 py-2 text-sm text-[#e6e7eb] placeholder-[#686c78] outline-none transition-colors focus:(border-[#7aa2f7]/60 bg-[#272b35])',
    'ghost-pill':
      'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-[#9a9da8] bg-transparent border-0 transition-colors duration-150 cursor-pointer hover:(bg-white/7 text-[#e6e7eb]) disabled:(opacity-35 cursor-not-allowed)',
  },
})
