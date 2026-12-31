import { serializeAxleV2 } from '@/utils/axleCodec'

export async function exportElementToJpg(element, stores) {
  if (!element) throw new Error('Export target not found.')

  const [{ snapdom }, { default: piexif }] = await Promise.all([import('@zumer/snapdom'), import('piexifjs')])

  const isTouch = window.matchMedia('(pointer: coarse)').matches
  const rect = element.getBoundingClientRect()

  const capture = await snapdom(element, {
    embedFonts: true,
    backgroundColor: '#0a0a0c',
    width: Math.ceil(rect.width),
    height: Math.ceil(rect.height),
    dpr: isTouch ? 1.5 : Math.min(window.devicePixelRatio || 1, 2),
    scale: 1,
    fast: true,
  })

  const canvas = await capture.toCanvas()
  const dataUrl = canvas.toDataURL('image/jpeg', 0.96)
  const compressed = serializeAxleV2(stores)

  const exifBytes = piexif.dump({
    Exif: { [piexif.ExifIFD.UserComment]: compressed },
  })
  const jpegWithExif = piexif.insert(exifBytes, dataUrl)

  const fileName = `${stores.axleStore.axleName.trim() || 'hbr-axle'}.jpg`
  const link = document.createElement('a')
  link.href = jpegWithExif
  link.download = fileName
  link.click()
}

export async function extractAxleFromJpgFile(file) {
  if (!file || !['image/jpeg', 'image/jpg'].includes(file.type)) {
    throw new Error('Please upload a JPEG image file.')
  }

  const [{ default: piexif }, buffer] = await Promise.all([import('piexifjs'), file.arrayBuffer()])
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
