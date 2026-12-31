import { defineConfig, presetIcons, presetWind4 } from 'unocss'

export default defineConfig({
  presets: [
    presetWind4(),
    presetIcons({
      scale: 1.2,
      extraProperties: {
        display: 'inline-block',
        'vertical-align': 'middle',
      },
    }),
  ],
  theme: {
    font: {
      sans: "'LXGW WenKai Mono TC', 'Noto Sans TC', sans-serif",
      serif: "'Gugi', 'LXGW WenKai Mono TC', serif",
      xiaolai: "'Xiaolai', 'Noto Sans TC', sans-serif",
    },
    colors: {
      surface: {
        base: '#131214',
        elevated: '#1b191d',
        card: 'rgba(34, 31, 37, 0.9)',
        panel: 'rgba(21, 20, 24, 0.94)',
      },
      accent: {
        pink: '#efc2c2',
        purple: '#b46be0',
        cyan: '#5ce8c4',
        gold: '#ffd700',
        rose: '#de4096',
      },
    },
  },
  shortcuts: {
    'icon-btn':
      'inline-flex items-center justify-center w-9 h-9 rounded-lg border-0 bg-transparent text-zinc-200 cursor-pointer transition-colors hover:bg-white/12 disabled:(opacity-40 cursor-not-allowed hover:bg-transparent)',
    'glass-card': 'rounded-2xl bg-[rgba(34,31,37,0.88)] border border-white/10 backdrop-blur-md shadow-lg',
    'input-dark':
      'w-full rounded-lg bg-black/55 border border-white/15 px-3 py-2 text-sm text-white placeholder-zinc-400 outline-none transition-colors focus:border-purple-400/80',
    'pill-btn':
      'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer disabled:(opacity-40 cursor-not-allowed)',
  },
})
