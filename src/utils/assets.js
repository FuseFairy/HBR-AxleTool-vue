const imageModules = import.meta.glob(
  '/src/assets/{char-images,team-icon,earring-icon,element-icon,cancer-images,common}/**/*.webp',
  {
    eager: true,
    query: '?url',
    import: 'default',
  },
)

export function getAssetUrl(relativePath) {
  if (!relativePath) return ''
  return imageModules[`/src/assets/${relativePath}`] || ''
}
