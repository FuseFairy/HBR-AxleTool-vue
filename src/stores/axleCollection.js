import { defineStore } from 'pinia'
import { ref } from 'vue'
import LZString from 'lz-string'

function generateFallbackName() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  let out = ''
  for (let i = 0; i < 5; i++) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

export const useAxleCollectionStore = defineStore(
  'hbr-v2-collection',
  () => {
    const axles = ref([])
    const sortOrder = ref('desc')
    const v1Migrated = ref(false)

    function addAxle(name, compressedV2Data) {
      const id = crypto.randomUUID()
      const finalName = name?.trim() || generateFallbackName()
      axles.value.push({
        id,
        name: finalName,
        data: compressedV2Data,
        updatedAt: Date.now(),
      })
      return id
    }

    function updateAxle(id, name, compressedV2Data) {
      const item = axles.value.find((a) => a.id === id)
      if (!item) return
      item.name = name?.trim() || generateFallbackName()
      item.data = compressedV2Data
      item.updatedAt = Date.now()
    }

    function renameAxle(id, newName) {
      const trimmed = newName?.trim()
      if (!trimmed) return false
      const item = axles.value.find((a) => a.id === id)
      if (!item || item.name === trimmed) return false
      item.name = trimmed
      try {
        const parsed = JSON.parse(LZString.decompressFromBase64(item.data))
        if (parsed) {
          parsed.name = trimmed
          item.data = LZString.compressToBase64(JSON.stringify(parsed))
        }
      } catch {
        // Ignore corrupted payload during rename
      }
      return true
    }

    function deleteAxle(id) {
      axles.value = axles.value.filter((a) => a.id !== id)
    }

    async function migrateLegacyStorageIfNeeded() {
      if (v1Migrated.value) return 0
      v1Migrated.value = true

      try {
        const rawLegacy = localStorage.getItem('axleCollection')
        if (!rawLegacy) return 0
        const parsed = JSON.parse(rawLegacy)
        const legacyList = Array.isArray(parsed?.axles) ? parsed.axles : []
        if (!legacyList.length) return 0

        const { migrateV1Axle, parseLegacyTime } = await import('@/utils/migrateV1Axle')
        let count = 0
        for (const legacyItem of legacyList) {
          if (!legacyItem?.data) continue
          try {
            const rawJson = LZString.decompressFromBase64(legacyItem.data)
            if (!rawJson) continue
            const decoded = JSON.parse(rawJson)
            const v2Payload = decoded?.v === 2 ? decoded : migrateV1Axle(decoded)
            const name = legacyItem.name?.trim() || v2Payload.name || generateFallbackName()
            v2Payload.name = name
            axles.value.push({
              id: legacyItem.id || crypto.randomUUID(),
              name,
              data: LZString.compressToBase64(JSON.stringify(v2Payload)),
              updatedAt: parseLegacyTime(legacyItem.time),
            })
            count++
          } catch {
            // Skip unreadable individual legacy entry
          }
        }
        return count
      } catch {
        return 0
      }
    }

    return {
      axles,
      sortOrder,
      v1Migrated,
      addAxle,
      updateAxle,
      renameAxle,
      deleteAxle,
      migrateLegacyStorageIfNeeded,
    }
  },
  {
    persist: {
      storage: localStorage,
    },
  },
)
