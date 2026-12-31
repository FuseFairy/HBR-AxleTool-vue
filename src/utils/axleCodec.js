import LZString from 'lz-string'
import { TEAM_IDS } from '@/data/constants'

export function serializeAxleV2({ teamStore, axleStore, settingStore }) {
  const usedTeamSet = new Set(axleStore.usedTeams)
  // Also include any team that has characters configured if axle has no teams referenced yet
  if (usedTeamSet.size === 0) {
    for (const id of TEAM_IDS) {
      if (teamStore.teams[id]?.slots.some((s) => s.styleId !== null)) {
        usedTeamSet.add(id)
      }
    }
  }

  const usedTeamsData = {}
  for (const id of usedTeamSet) {
    usedTeamsData[id] = teamStore.teams[id]
  }

  const payload = {
    v: 2,
    name: axleStore.axleName.trim(),
    lang: settingStore.lang,
    teams: usedTeamsData,
    items: axleStore.items,
  }

  return LZString.compressToBase64(JSON.stringify(payload))
}

function hydrateIds(items) {
  return (items || []).map((entry) => {
    const id = entry.id || crypto.randomUUID()
    if (entry.kind === 'switch') return { id, kind: 'switch' }
    return {
      id,
      kind: 'turn',
      turnOverride: entry.turnOverride ?? null,
      phases: (entry.phases || []).map((p) => ({
        id: p.id || crypto.randomUUID(),
        type: p.type || 'normal',
        od: p.od ?? null,
        synchro: Boolean(p.synchro),
        front: p.front,
        back: p.back,
        states: Array.isArray(p.states) ? p.states : [],
      })),
    }
  })
}

export async function loadCompressedAxle(compressedBase64, { teamStore, axleStore, settingStore, uiStore }) {
  const jsonString = LZString.decompressFromBase64(compressedBase64)
  if (!jsonString) {
    throw new Error('Failed to decode axle data.')
  }

  const parsed = JSON.parse(jsonString)
  let payload = parsed
  if (parsed?.v !== 2) {
    const { migrateV1Axle } = await import('@/utils/migrateV1Axle')
    payload = migrateV1Axle(parsed)
  }

  teamStore.replaceTeams(payload.teams || {})
  axleStore.axleId = ''
  axleStore.axleName = payload.name || ''
  axleStore.items = hydrateIds(payload.items)

  if (payload.lang) {
    settingStore.lang = payload.lang
  }

  const firstTeamId = Object.keys(payload.teams || {})
    .map(Number)
    .find((n) => n >= 1 && n <= 6)
  if (firstTeamId && uiStore) {
    uiStore.activeTeamTab = firstTeamId
    uiStore.pickerTeamTab = firstTeamId
  }

  return payload
}
