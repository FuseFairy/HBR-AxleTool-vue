import { defineConfig, presetIcons, presetWind4, transformerVariantGroup } from 'unocss'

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
  transformers: [transformerVariantGroup()],
  theme: {
    font: {
      sans: "'LXGW WenKai Mono TC', -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Noto Sans TC', sans-serif",
      serif: "'Gugi', -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif",
      xiaolai: "'Xiaolai', 'Noto Sans TC', sans-serif",
    },
  },
  shortcuts: {
    'icon-btn':
      'inline-flex items-center justify-center w-9 h-9 rounded-xl border border-transparent bg-transparent text-zinc-400 cursor-pointer transition-colors duration-150 hover:bg-white/10 hover:text-zinc-100 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent',
    'surface-card':
      'rounded-2xl bg-[#14161f]/86 border border-white/10 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.42)]',
    'input-dark':
      'w-full rounded-xl bg-[#1c1f2b] border border-white/10 px-3.5 py-2 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-colors focus:border-rose-400/60 focus:bg-[#212534]',
    'btn-subtle':
      'inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#1e212e] px-3.5 py-2 text-xs font-medium text-zinc-200 cursor-pointer transition-colors duration-150 hover:border-white/20 hover:bg-[#282d3f] hover:text-white active:scale-[0.98] disabled:opacity-35 disabled:cursor-not-allowed',
    'btn-primary':
      'inline-flex items-center justify-center gap-1.5 rounded-xl border-0 bg-gradient-to-r from-[#e14b80] to-[#9b5de5] px-4 py-2 text-sm font-semibold text-white cursor-pointer shadow-[0_4px_16px_rgba(225,75,128,0.28)] transition-all duration-150 hover:brightness-110 active:scale-[0.98] disabled:opacity-35 disabled:cursor-not-allowed disabled:shadow-none',
  },
})
