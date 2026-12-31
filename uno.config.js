import { defineConfig, presetIcons, presetWind4 } from 'unocss'

export default defineConfig({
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
    colors: {
      apple: {
        canvas: '#000000',
        surface: '#161618',
        grouped: '#1c1c1e',
        elevated: '#2c2c2e',
        fill: '#3a3a3c',
        label: '#f5f5f7',
        secondary: '#a1a1a6',
        tertiary: '#6e6e73',
        blue: '#0a84ff',
        indigo: '#5e5ce6',
        purple: '#bf5af2',
        pink: '#ff6482',
        green: '#30d158',
        teal: '#64d2ff',
        yellow: '#ffd60a',
        orange: '#ff9f0a',
        red: '#ff453a',
      },
    },
  },
  shortcuts: {
    'icon-btn':
      'inline-flex items-center justify-center w-9 h-9 rounded-full border-0 bg-transparent text-[#d1d1d6] cursor-pointer transition-colors duration-150 hover:(bg-white/10 text-white) active:scale-95 disabled:(opacity-35 cursor-not-allowed hover:bg-transparent)',
    'apple-card':
      'rounded-2xl bg-[#161618]/88 border border-white/[0.08] backdrop-blur-xl shadow-[0_8px_30px_rgba(0,0,0,0.35)]',
    'apple-subcard': 'rounded-xl bg-[#1c1c1e]/95 border border-white/[0.07]',
    'input-dark':
      'w-full rounded-xl bg-[#1c1c1e] border border-white/[0.1] px-3 py-2 text-sm text-[#f5f5f7] placeholder-[#6e6e73] outline-none transition-colors focus:(border-[#0a84ff] bg-[#242426])',
    'pill-btn':
      'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition-all duration-150 cursor-pointer active:scale-[0.98] disabled:(opacity-35 cursor-not-allowed)',
  },
})
