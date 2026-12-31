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
  },
})
