import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import LZString from 'lz-string'
import { CANCER_TARGET_MAP } from '@/data/constants'
import { getStyle, isCommandAction } from '@/data/registry'

export function createEmptyAction() {
  return {
    teamId: null,
    styleId: null,
    activeFormId: null,
    skillId: null,
    target: null,
    is1Damage: false,
  }
}

export function createEmptyPhase(type = 'normal', od = null) {
  return {
    id: crypto.randomUUID(),
    type,
    od,
    synchro: false,
    front: [createEmptyAction(), createEmptyAction(), createEmptyAction()],
    back: [createEmptyAction(), createEmptyAction(), createEmptyAction()],
    states: [],
  }
}

export function createTurnEntry(turnOverride = null, initialPhase = null) {
  return {
    id: crypto.randomUUID(),
    kind: 'turn',
    turnOverride,
    phases: [initialPhase || createEmptyPhase('normal')],
  }
}

export function createSwitchEntry() {
  return {
    id: crypto.randomUUID(),
    kind: 'switch',
  }
}

function copyLineupOnly(actions) {
  return actions.map((a) => ({
    teamId: a.teamId,
    styleId: a.styleId,
    activeFormId: a.activeFormId,
    skillId: null,
    target: null,
    is1Damage: false,
  }))
}

function cloneAction(a) {
  return {
    teamId: a.teamId,
    styleId: a.styleId,
    activeFormId: a.activeFormId,
    skillId: a.skillId,
    target: a.target,
    is1Damage: Boolean(a.is1Damage),
  }
}

function clonePhase(src) {
  return {
    id: crypto.randomUUID(),
    type: src.type,
    od: src.od,
    synchro: Boolean(src.synchro),
    front: src.front.map(cloneAction),
    back: src.back.map(cloneAction),
    states: src.states.map((st) => ({
      teamId: st.teamId,
      styleId: st.styleId,
      stateId: st.stateId,
    })),
  }
}

export const useAxleStore = defineStore(
  'hbr-v2-axle',
  () => {
    const axleId = ref('')
    const axleName = ref('')
    const items = ref([])

    // O(N) auto-numbering map: entry.id -> displayed turn number
    const turnNumberMap = computed(() => {
      const map = new Map()
      let current = 0
      for (const entry of items.value) {
        if (entry.kind !== 'turn') continue
        current = entry.turnOverride != null ? entry.turnOverride : current + 1
        map.set(entry.id, current)
      }
      return map
    })

    const hasItems = computed(() => items.value.length > 0)

    const usedTeams = computed(() => {
      const set = new Set()
      for (const entry of items.value) {
        if (entry.kind !== 'turn') continue
        for (const phase of entry.phases) {
          for (const a of phase.front) {
            if (a.teamId != null) set.add(a.teamId)
          }
          if (phase.synchro) {
            for (const a of phase.back) {
              if (a.teamId != null) set.add(a.teamId)
            }
          }
          for (const st of phase.states) {
            if (st.teamId != null) set.add(st.teamId)
          }
        }
      }
      return [...set].toSorted((a, b) => a - b)
    })

    function findPreviousTurn(beforeIndex) {
      for (let i = beforeIndex; i >= 0; i--) {
        if (items.value[i]?.kind === 'turn') return items.value[i]
      }
      return null
    }

    function addTurn({ copyPreviousFront = false } = {}) {
      const phase = createEmptyPhase('normal')
      if (copyPreviousFront) {
        const prev = findPreviousTurn(items.value.length - 1)
        const prevPhase = prev?.phases[prev.phases.length - 1]
        if (prevPhase) phase.front = copyLineupOnly(prevPhase.front)
      }
      items.value.push(createTurnEntry(null, phase))
    }

    function insertTurnAfter(index, { copyPreviousFront = false } = {}) {
      const phase = createEmptyPhase('normal')
      if (copyPreviousFront) {
        const prev = findPreviousTurn(index)
        const prevPhase = prev?.phases[prev.phases.length - 1]
        if (prevPhase) phase.front = copyLineupOnly(prevPhase.front)
      }
      items.value.splice(index + 1, 0, createTurnEntry(null, phase))
    }

    function addSwitch(afterIndex = null) {
      const entry = createSwitchEntry()
      if (afterIndex == null || afterIndex >= items.value.length - 1) {
        items.value.push(entry)
      } else {
        items.value.splice(afterIndex + 1, 0, entry)
      }
    }

    function duplicateEntry(index) {
      const source = items.value[index]
      if (!source) return
      const cloned =
        source.kind === 'turn'
          ? {
              id: crypto.randomUUID(),
              kind: 'turn',
              turnOverride: null,
              phases: source.phases.map(clonePhase),
            }
          : createSwitchEntry()
      items.value.splice(index + 1, 0, cloned)
    }

    function removeEntry(index) {
      items.value.splice(index, 1)
    }

    function moveEntry(index, delta) {
      const target = index + delta
      if (target < 0 || target >= items.value.length) return
      const list = items.value
      const temp = list[index]
      list[index] = list[target]
      list[target] = temp
    }

    function addPhase(turnIndex, type = 'od', { copyFront = true } = {}) {
      const entry = items.value[turnIndex]
      if (!entry || entry.kind !== 'turn') return
      const phase = createEmptyPhase(type, type === 'od' ? 'OD1/Bonus1' : null)
      if (copyFront && entry.phases.length > 0) {
        const last = entry.phases[entry.phases.length - 1]
        phase.front = copyLineupOnly(last.front)
      }
      entry.phases.push(phase)
    }

    function duplicatePhase(turnIndex, phaseIndex) {
      const entry = items.value[turnIndex]
      if (!entry || entry.kind !== 'turn') return
      const src = entry.phases[phaseIndex]
      if (!src) return
      entry.phases.splice(phaseIndex + 1, 0, clonePhase(src))
    }

    function removePhase(turnIndex, phaseIndex) {
      const entry = items.value[turnIndex]
      if (!entry || entry.kind !== 'turn') return
      if (entry.phases.length <= 1) {
        items.value.splice(turnIndex, 1)
        return
      }
      entry.phases.splice(phaseIndex, 1)
    }

    function toggleSynchro(turnIndex, phaseIndex) {
      const phase = items.value[turnIndex]?.phases?.[phaseIndex]
      if (!phase) return
      phase.synchro = !phase.synchro
    }

    function toggleStateEvent(turnIndex, phaseIndex, { teamId, styleId, stateId }) {
      const phase = items.value[turnIndex]?.phases?.[phaseIndex]
      if (!phase) return
      const idx = phase.states.findIndex(
        (s) => s.teamId === teamId && s.styleId === styleId && s.stateId === stateId,
      )
      if (idx >= 0) {
        phase.states.splice(idx, 1)
      } else {
        phase.states.push({ teamId, styleId, stateId })
      }
    }

    function setActionChar(turnIndex, phaseIndex, rowKey, slotIdx, teamId, styleId) {
      const phase = items.value[turnIndex]?.phases?.[phaseIndex]
      if (!phase) return
      const targetSlot = phase[rowKey][slotIdx]
      if (!styleId) {
        phase[rowKey][slotIdx] = createEmptyAction()
        return
      }
      const style = getStyle(styleId)
      const sameStyle = targetSlot.teamId === teamId && targetSlot.styleId === styleId
      if (sameStyle) {
        phase[rowKey][slotIdx] = createEmptyAction()
        return
      }
      phase[rowKey][slotIdx] = {
        teamId,
        styleId,
        activeFormId: style?.defaultFormId || null,
        skillId: null,
        target: null,
        is1Damage: false,
      }
    }

    function toggleActionForm(turnIndex, phaseIndex, rowKey, slotIdx) {
      const slot = items.value[turnIndex]?.phases?.[phaseIndex]?.[rowKey]?.[slotIdx]
      if (!slot?.styleId) return
      const style = getStyle(slot.styleId)
      if (!style?.forms || style.forms.length < 2) return
      const curIdx = style.forms.indexOf(slot.activeFormId || style.defaultFormId)
      const nextForm = style.forms[(curIdx + 1) % style.forms.length]
      slot.activeFormId = nextForm
      // Reset skill if it belongs exclusively to another form
      if (slot.skillId) {
        const exclusive = style.exclusiveSkills.find((s) => s.id === slot.skillId)
        if (exclusive?.owner && exclusive.owner !== nextForm) {
          slot.skillId = null
        }
      }
    }

    function swapActionSlots(turnIndex, phaseIndex, fromRow, fromIdx, toRow, toIdx) {
      if (fromRow === toRow && fromIdx === toIdx) return
      const phase = items.value[turnIndex]?.phases?.[phaseIndex]
      if (!phase) return
      const temp = phase[fromRow][fromIdx]
      phase[fromRow][fromIdx] = phase[toRow][toIdx]
      phase[toRow][toIdx] = temp
    }

    function purgeRemovedStyle(teamId, removedStyleId, validCharIdSet) {
      if (!removedStyleId) return
      for (const entry of items.value) {
        if (entry.kind !== 'turn') continue
        for (const phase of entry.phases) {
          for (const rowKey of ['front', 'back']) {
            for (let i = 0; i < 3; i++) {
              const slot = phase[rowKey][i]
              if (slot.teamId !== teamId) continue
              if (slot.styleId === removedStyleId) {
                phase[rowKey][i] = createEmptyAction()
              } else if (
                slot.target &&
                !CANCER_TARGET_MAP.has(slot.target) &&
                !validCharIdSet.has(slot.target)
              ) {
                slot.target = null
              }
            }
          }
          phase.states = phase.states.filter((st) => !(st.teamId === teamId && st.styleId === removedStyleId))
        }
      }
    }

    function getUsedSkillsByTeam(teamId) {
      const styleSkillCounts = new Map()
      const record = (slot) => {
        if (slot.teamId !== teamId || !slot.styleId || !slot.skillId) return
        if (isCommandAction(slot.styleId, slot.skillId)) return
        let counts = styleSkillCounts.get(slot.styleId)
        if (!counts) {
          counts = new Map()
          styleSkillCounts.set(slot.styleId, counts)
        }
        counts.set(slot.skillId, (counts.get(slot.skillId) || 0) + 1)
      }

      for (const entry of items.value) {
        if (entry.kind !== 'turn') continue
        for (const phase of entry.phases) {
          for (const slot of phase.front) record(slot)
          if (phase.synchro) {
            for (const slot of phase.back) record(slot)
          }
        }
      }
      return styleSkillCounts
    }

    function resetCurrent() {
      axleId.value = ''
      axleName.value = ''
      items.value = []
    }

    return {
      axleId,
      axleName,
      items,
      turnNumberMap,
      hasItems,
      usedTeams,
      addTurn,
      insertTurnAfter,
      addSwitch,
      duplicateEntry,
      removeEntry,
      moveEntry,
      addPhase,
      duplicatePhase,
      removePhase,
      toggleSynchro,
      toggleStateEvent,
      setActionChar,
      toggleActionForm,
      swapActionSlots,
      purgeRemovedStyle,
      getUsedSkillsByTeam,
      resetCurrent,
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
