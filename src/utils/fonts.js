let fontsPromise = null

/**
 * Loads split CJK/display webfont stylesheets asynchronously after first paint
 * so ~500 KB of @font-face declarations never block initial page rendering.
 */
export function loadFonts() {
  if (!fontsPromise) {
    fontsPromise = Promise.all([
      import('@/assets/fonts/LXGWWenKaiMonoTC-Regular/result.css'),
      import('@/assets/fonts/Gugi-Regular/result.css'),
      import('@/assets/fonts/Xiaolai-Regular/result.css'),
    ])
  }
  return fontsPromise
}

export async function waitForFontsLoaded() {
  await loadFonts()
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready
  }
}
