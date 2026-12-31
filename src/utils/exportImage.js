import { serializeAxleV2 } from '@/utils/axleCodec'
import { waitForFontsLoaded } from '@/utils/fonts'

const EXPORT_BG = '#121319'
const JPEG_QUALITY = 0.92
const MAX_CANVAS_SIDE = 14000 // Safely under Safari/WebKit's 16,384px limit

let libsPromise = null
let warmupState = { element: null, key: '', promise: null }
let activeBlobUrl = null
let revokeTimer = null

function loadExportLibs() {
  if (!libsPromise) {
    libsPromise = Promise.all([import('@zumer/snapdom'), import('piexifjs')]).then(
      ([{ snapdom }, { default: piexif }]) => ({ snapdom, piexif }),
    )
  }
  return libsPromise
}

function computeSafeDpr(width, height) {
  const target = Math.min(Math.max(window.devicePixelRatio || 1, 1), 1.5)
  const maxSide = Math.max(width, height, 1)
  return maxSide * target > MAX_CANVAS_SIDE ? Math.max(1, MAX_CANVAS_SIDE / maxSide) : target
}

function buildCaptureOptions(element) {
  const rect = element.getBoundingClientRect()
  const width = Math.ceil(rect.width)
  const height = Math.ceil(rect.height)
  return {
    embedFonts: true,
    backgroundColor: EXPORT_BG,
    width,
    height,
    dpr: computeSafeDpr(width, height),
    scale: 1,
    fast: true,
  }
}

async function waitForAssetsReady(element) {
  await waitForFontsLoaded()
  const imgs = Array.from(element.querySelectorAll('img')).filter((img) => !img.complete)
  if (imgs.length) {
    await Promise.all(imgs.map((img) => img.decode().catch(() => {})))
  }
}

function dataUrlToBlob(dataUrl) {
  const commaIdx = dataUrl.indexOf(',')
  const binary = atob(dataUrl.slice(commaIdx + 1))
  const len = binary.length
  const bytes = new Uint8Array(len)
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new Blob([bytes], { type: 'image/jpeg' })
}

/**
 * Pre-warms SnapDOM/piexifjs bundles and captures the current preview table
 * in the background, keyed by active filter state so Download JPG reuses
 * the ready capture directly (0ms re-capture).
 */
export function warmUpExporter(element, cacheKey = '') {
  if (!element) return
  if (warmupState.element === element && warmupState.key === cacheKey && warmupState.promise) return

  const promise = (async () => {
    try {
      const [{ snapdom }] = await Promise.all([loadExportLibs(), waitForAssetsReady(element)])
      if (!element.isConnected) return null
      return await snapdom(element, buildCaptureOptions(element))
    } catch {
      return null
    }
  })()

  warmupState = { element, key: cacheKey, promise }
}

export function clearExporterWarmup() {
  warmupState = { element: null, key: '', promise: null }
}

export async function exportElementToJpg(element, stores, cacheKey = '') {
  if (!element) throw new Error('Export target not found.')

  const { snapdom, piexif } = await loadExportLibs()

  let capture = null
  if (warmupState.element === element && warmupState.key === cacheKey && warmupState.promise) {
    capture = await warmupState.promise
  }
  if (!capture) {
    await waitForAssetsReady(element)
    capture = await snapdom(element, buildCaptureOptions(element))
  }

  const canvas = await capture.toCanvas()
  const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY)
  const compressed = serializeAxleV2(stores)

  const exifBytes = piexif.dump({
    Exif: { [piexif.ExifIFD.UserComment]: compressed },
  })
  const jpegWithExif = piexif.insert(exifBytes, dataUrl)
  if (activeBlobUrl) {
    URL.revokeObjectURL(activeBlobUrl)
    if (revokeTimer) clearTimeout(revokeTimer)
  }
  const blobUrl = URL.createObjectURL(dataUrlToBlob(jpegWithExif))
  activeBlobUrl = blobUrl

  const fileName = `${stores.axleStore.axleName.trim() || 'hbr-axle'}.jpg`
  const link = document.createElement('a')
  link.href = blobUrl
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  revokeTimer = setTimeout(() => {
    if (activeBlobUrl === blobUrl) activeBlobUrl = null
    URL.revokeObjectURL(blobUrl)
    revokeTimer = null
  }, 10000)
}

export async function extractAxleFromJpgFile(file) {
  if (!file || !['image/jpeg', 'image/jpg'].includes(file.type)) {
    throw new Error('Please upload a JPEG image file.')
  }

  const [{ piexif }, buffer] = await Promise.all([loadExportLibs(), file.arrayBuffer()])
  const bytes = new Uint8Array(buffer)
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }

  const exifObj = piexif.load(binary)
  const userComment = exifObj?.Exif?.[piexif.ExifIFD.UserComment]
  if (!userComment) {
    throw new Error('No HBR axle metadata found in this image.')
  }

  return userComment
}
