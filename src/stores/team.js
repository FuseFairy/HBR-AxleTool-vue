import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import LZString from 'lz-string'
import { TEAM_IDS, TEAM_TACTICS_MAP } from '@/data/constants'
import { getStyle } from '@/data/registry'

export function createEmptyTeamSlot() {
  return {
    styleId: null,
    rank: null,
    flower: false,
    earring: null,
    passives: [],
    spiritual: null,
    reincarnation: null,
    support: null,
  }
}

export function createEmptyTeam() {
  return {
    tactics: null,
    slots: Array.from({ length: 6 }, createEmptyTeamSlot),
  }
}

function createInitialTeams() {
  return Object.fromEntries(TEAM_IDS.map((id) => [id, createEmptyTeam()]))
}

export const useTeamStore = defineStore(
  'hbr-v2-team',
  () => {
    const teams = ref(createInitialTeams())

    const hasAnyCharacter = computed(() =>
      TEAM_IDS.some((id) => teams.value[id]?.slots.some((slot) => slot.styleId !== null)),
    )

    function ensureTeam(teamId) {
      if (!teams.value[teamId]) {
        teams.value[teamId] = createEmptyTeam()
      }
      return teams.value[teamId]
    }

    function getSlot(teamId, slotIdx) {
      return ensureTeam(teamId).slots[slotIdx]
    }

    function setSlot(teamId, slotIdx, patch) {
      const team = ensureTeam(teamId)
      team.slots[slotIdx] = { ...team.slots[slotIdx], ...patch }
    }

    function clearSlot(teamId, slotIdx) {
      const team = ensureTeam(teamId)
      team.slots[slotIdx] = createEmptyTeamSlot()
    }

    function swapSlots(teamId, fromIdx, toIdx) {
      if (fromIdx === toIdx) return
      const slots = ensureTeam(teamId).slots
      const temp = slots[fromIdx]
      slots[fromIdx] = slots[toIdx]
      slots[toIdx] = temp
    }

    function setTactics(teamId, tacticsId) {
      ensureTeam(teamId).tactics = tacticsId || null
    }

    function getTacticsInfo(teamId) {
      const id = teams.value[teamId]?.tactics
      return id ? TEAM_TACTICS_MAP.get(id) || null : null
    }

    const teamStyleSlotMap = computed(() => {
      const map = new Map()
      for (const tid of TEAM_IDS) {
        const slots = teams.value[tid]?.slots
        if (!slots) continue
        for (const s of slots) {
          if (s.styleId) map.set(`${tid}:${s.styleId}`, s)
        }
      }
      return map
    })

    // Map<teamId, Option[]> of global (off-field) command skills per team (O(1) lookup per phase)
    const globalStatesByTeam = computed(() => {
      const map = new Map()
      for (const tid of TEAM_IDS) {
        const slots = teams.value[tid]?.slots
        if (!slots) continue
        const list = []
        for (const s of slots) {
          const st = s.styleId ? getStyle(s.styleId) : null
          if (!st?.states?.length) continue
          for (const item of st.states) {
            if (!item.global || list.some((x) => x.stateId === item.id)) continue
            list.push({
              teamId: tid,
              styleId: st.id,
              stateId: item.id,
              styleImg: st.imgPath,
              names: item.names,
            })
          }
        }
        if (list.length) map.set(tid, list)
      }
      return map
    })

    function getTeamSlotByStyle(teamId, styleId) {
      if (!teamId || !styleId) return null
      return teamStyleSlotMap.value.get(`${teamId}:${styleId}`) || null
    }

    function getTeamCharIds(teamId) {
      const slots = teams.value[teamId]?.slots || []
      const ids = []
      const seen = new Set()
      for (const slot of slots) {
        if (!slot.styleId) continue
        const style = getStyle(slot.styleId)
        if (style && !seen.has(style.charId)) {
          seen.add(style.charId)
          ids.push(style.charId)
        }
      }
      return ids
    }

    function replaceTeams(nextTeams) {
      const merged = createInitialTeams()
      for (const id of TEAM_IDS) {
        const incoming = nextTeams?.[id]
        if (!incoming) continue
        merged[id] = {
          tactics: incoming.tactics || null,
          slots: Array.from({ length: 6 }, (_, i) => ({
            ...createEmptyTeamSlot(),
            ...incoming.slots?.[i],
          })),
        }
      }
      teams.value = merged
    }

    return {
      teams,
      hasAnyCharacter,
      globalStatesByTeam,
      ensureTeam,
      getSlot,
      setSlot,
      clearSlot,
      swapSlots,
      setTactics,
      getTacticsInfo,
      getTeamSlotByStyle,
      getTeamCharIds,
      replaceTeams,
    }
  },
  {
    persist: {
      storage: localStorage,
      serializer: {
        serialize: (state) => LZString.compressToUTF16(JSON.stringify(state)),
        deserialize: (raw) => {
          const json = LZString.decompressFromUTF16(raw)
          return json ? JSON.parse(json) : {}
        },
      },
    },
  },
)
