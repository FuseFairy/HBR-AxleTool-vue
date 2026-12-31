import { defineConfig, presetIcons, presetWind4 } from 'unocss'

export default defineConfig({
  content: {
    pipeline: {
      include: [/\.(vue|html|js)($|\?)/],
    },
  },
  presets: [
    presetWind4({
      preflights: {
        reset: true,
      },
    }),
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
  shortcuts: [
    {
      'btn-base':
        'inline-flex items-center justify-center gap-1.5 rounded-full font-medium leading-none cursor-pointer transition-all duration-150 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35',
      'btn-primary':
        'btn-base h-9 border-0 bg-gradient-to-r from-[#e14b80] to-[#9b5de5] px-4 text-sm font-semibold text-white shadow-[0_4px_16px_rgba(225,75,128,0.28)] hover:brightness-110 disabled:shadow-none',
      'btn-pill':
        'btn-base h-9 border border-white/12 bg-[#1e212e] px-4 text-sm text-zinc-100 hover:border-white/22 hover:bg-[#282d3f] hover:text-white',
      'btn-danger-icon':
        'inline-flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full border border-rose-400/25 bg-rose-500/12 text-rose-400 cursor-pointer transition-colors duration-150 hover:border-rose-400/45 hover:bg-rose-500/22 hover:text-rose-300 active:scale-95',
      'phase-toggle':
        'inline-flex h-8.5 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold leading-none cursor-pointer transition-colors duration-150',
      'icon-btn':
        'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-transparent bg-transparent text-zinc-400 cursor-pointer transition-colors duration-150 hover:bg-white/10 hover:text-zinc-100 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent',
      'surface-card':
        'rounded-2xl bg-[#14161f]/86 border border-white/10 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.42)]',
      'input-dark':
        'w-full rounded-xl bg-[#1c1f2b] border border-white/10 px-3.5 py-2 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition-colors focus:border-rose-400/60 focus:bg-[#212534]',
    },
    [
      /^btn-tint-(pink|indigo|amber)$/,
      ([, c]) =>
        `btn-base h-8 border border-${c}-400/35 bg-${c}-500/12 px-3.5 text-xs font-semibold text-${c}-200 hover:border-${c}-400/55 hover:bg-${c}-500/22 hover:text-${c}-100`,
    ],
  ],
})
