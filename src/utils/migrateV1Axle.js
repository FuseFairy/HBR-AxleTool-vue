import { CANCER_TARGET_MAP, EARRING_V1_MAP, NORMAL_ATTACK_ID, TEAM_IDS } from '@/data/constants'
import { getLegacyLookup, getStyle } from '@/data/registry'
import { createEmptyAction, createEmptyPhase, createSwitchEntry, createTurnEntry } from '@/stores/axle'
import { createEmptyTeam, createEmptyTeamSlot } from '@/stores/team'

function resolveStyleId(lookup, squad, charName, styleName, imgPath = null) {
  const cleanChar = String(charName || '').trim()
  const cleanStyle = String(styleName || '').trim()

  const charId =
    (squad && cleanChar && lookup.charBySquadAndName.get(`${squad}\0${cleanChar}`)) ||
    (cleanChar && lookup.charByName.get(cleanChar)) ||
    null

  if (charId && cleanStyle) {
    const byChar = lookup.styleByCharAndName.get(`${charId}\0${cleanStyle}`)
    if (byChar) return byChar
  }
  if (cleanStyle) {
    const byStyle = lookup.styleByName.get(cleanStyle)
    if (byStyle) return byStyle
  }

  // Fallback: infer from legacy img path e.g. char-images/31A/Ruka_Kayamori/001.webp
  if (imgPath) {
    const match = String(imgPath).match(/char-images\/([^/]+)\/([^/]+)\/([^/.]+)/)
    if (match) {
      const [, sq, folder, imgCode] = match
      const baseCode = imgCode.split('-')[0]
      const candidate = `${sq}:${folder}:${baseCode}`
      if (getStyle(candidate)) return candidate
    }
  }
  return null
}

function resolveSkillOrState(lookup, styleId, rawSkillName) {
  if (!styleId || !rawSkillName) return { skillId: null, stateId: null }
  const clean = String(rawSkillName).trim()
  if (clean === '普攻') return { skillId: NORMAL_ATTACK_ID, stateId: null }

  const stateId = lookup.stateByStyleAndName.get(`${styleId}\0${clean}`)
  if (stateId) return { skillId: null, stateId }

  const skillId = lookup.skillByStyleAndName.get(`${styleId}\0${clean}`)
  return { skillId: skillId || null, stateId: null }
}

function resolveTarget(lookup, teamId, rawSlot, teams) {
  if (rawSlot.cancerTarget && CANCER_TARGET_MAP.has(rawSlot.cancerTarget)) {
    return rawSlot.cancerTarget
  }
  const rawTarget = String(rawSlot.target || '').trim()
  if (!rawTarget) return null
  if (CANCER_TARGET_MAP.has(rawTarget)) return rawTarget

  // Match against characters actually in that team first
  const team = teams[teamId]
  if (team) {
    for (const slot of team.slots) {
      if (!slot.styleId) continue
      const style = getStyle(slot.styleId)
      if (!style) continue
      const charId = lookup.charBySquadAndName.get(`${style.squad}\0${rawTarget}`)
      if (charId && charId === style.charId) return charId
    }
  }
  return lookup.charByName.get(rawTarget) || null
}

function convertV1RowActions(rawRow, lookup, teams) {
  const actions = [createEmptyAction(), createEmptyAction(), createEmptyAction()]
  const extractedStates = []

  if (!Array.isArray(rawRow)) return { actions, extractedStates }

  for (let i = 0; i < 3; i++) {
    const raw = rawRow[i]
    if (!raw || !raw.style) continue

    const teamId = raw.selectedTab != null ? Number(raw.selectedTab) : null
    const styleId = resolveStyleId(lookup, null, null, raw.style, raw.style_img)
    if (!styleId) continue

    const style = getStyle(styleId)
    const { skillId, stateId } = resolveSkillOrState(lookup, styleId, raw.skill)

    // Promote legacy state skills (神威化 / 鬼神化) out of action slots into phase.states
    if (stateId) {
      if (teamId != null) {
        extractedStates.push({ teamId, styleId, stateId })
      }
      continue
    }

    let activeFormId = null
    if (style?.forms) {
      activeFormId = style.forms.includes(raw.activeFormId) ? raw.activeFormId : style.defaultFormId
    }

    actions[i] = {
      teamId,
      styleId,
      activeFormId,
      skillId,
      target: resolveTarget(lookup, teamId, raw, teams),
      is1Damage: Boolean(raw.is1Damage),
    }
  }

  return { actions, extractedStates }
}

function normalizeLegacyOd(od) {
  if (!od) return null
  if (/^OD[1-5]$/.test(od)) return `${od}/Bonus1`
  return od
}

function parseTurnNumber(turnVal) {
  if (typeof turnVal !== 'string') return null
  const match = turnVal.match(/^T(\d+)$/i)
  return match ? Number.parseInt(match[1], 10) : null
}

function appendStates(phase, states) {
  for (const st of states) {
    const exists = phase.states.some(
      (x) => x.teamId === st.teamId && x.styleId === st.styleId && x.stateId === st.stateId,
    )
    if (!exists) phase.states.push(st)
  }
}

/**
 * Pure isolated converter from v1 axle payload (localStorage or EXIF JPG) into v2 schema.
 */
export function migrateV1Axle(v1Data) {
  if (!v1Data || typeof v1Data !== 'object') {
    throw new Error('Invalid axle data.')
  }

  const lookup = getLegacyLookup()
  const teams = {}

  const rawCharTeams = v1Data.char || {}
  const rawTactics = v1Data.teamTactics || {}

  for (const teamId of TEAM_IDS) {
    const rawTeam = rawCharTeams[teamId] || rawCharTeams[String(teamId)]
    const tactics = rawTactics[teamId] || rawTactics[String(teamId)] || null
    if (!rawTeam && !tactics) continue

    const team = createEmptyTeam()
    team.tactics = tactics

    for (let slotIdx = 0; slotIdx < 6; slotIdx++) {
      const rawSlot = rawTeam?.[slotIdx + 1] || rawTeam?.[String(slotIdx + 1)]
      if (!rawSlot || !rawSlot.style) continue

      const styleId = resolveStyleId(lookup, rawSlot.team, rawSlot.character, rawSlot.style, rawSlot.img)
      if (!styleId) continue

      const passives = []
      if (Array.isArray(rawSlot.passiveSkill)) {
        for (const pName of rawSlot.passiveSkill) {
          const pid = lookup.passiveByStyleAndName.get(`${styleId}\0${String(pName).trim()}`)
          if (pid && !passives.includes(pid)) passives.push(pid)
        }
      }

      let support = null
      if (rawSlot.support?.style) {
        const supStyleId = resolveStyleId(
          lookup,
          rawSlot.support.team,
          rawSlot.support.character,
          rawSlot.support.style,
          rawSlot.support.img,
        )
        if (supStyleId) {
          support = {
            styleId: supStyleId,
            rank: rawSlot.support.rank != null ? Number(rawSlot.support.rank) : null,
            crucial: Boolean(rawSlot.support.crucial),
          }
        }
      }

      team.slots[slotIdx] = {
        ...createEmptyTeamSlot(),
        styleId,
        rank: rawSlot.rank != null ? Number(rawSlot.rank) : null,
        flower: Boolean(rawSlot.flower),
        earring: EARRING_V1_MAP.get(rawSlot.earring) || null,
        passives,
        spiritual: rawSlot.spiritual != null ? Number(rawSlot.spiritual) : null,
        reincarnation: rawSlot.reincarnation != null ? Number(rawSlot.reincarnation) : null,
        support,
      }
    }

    teams[teamId] = team
  }

  const rawTurns = Array.isArray(v1Data.turns) ? v1Data.turns : []
  const rawSkills = Array.isArray(v1Data.skills) ? v1Data.skills : []
  const items = []

  let currentTurnEntry = null
  let currentTurnNumber = 0

  for (let i = 0; i < rawTurns.length; i++) {
    const turnMeta = rawTurns[i] || {}
    const turnLabel = turnMeta.turn
    const od = normalizeLegacyOd(turnMeta.od)

    if (turnLabel === 'Switch') {
      items.push(createSwitchEntry())
      currentTurnEntry = null
      continue
    }

    const { actions, extractedStates } = convertV1RowActions(rawSkills[i], lookup, teams)

    // Merge legacy "同步(後衛)" row into the preceding phase's back row
    if (turnLabel === '同步(後衛)') {
      const lastPhase = currentTurnEntry?.phases[currentTurnEntry.phases.length - 1]
      if (lastPhase && !lastPhase.synchro) {
        lastPhase.synchro = true
        lastPhase.back = actions
        appendStates(lastPhase, extractedStates)
        continue
      }
      // Fallback: standalone synchro phase
      const phase = createEmptyPhase(od ? 'od' : 'normal', od)
      phase.synchro = true
      phase.back = actions
      appendStates(phase, extractedStates)
      if (currentTurnEntry) {
        currentTurnEntry.phases.push(phase)
      } else {
        currentTurnNumber += 1
        currentTurnEntry = createTurnEntry(null, phase)
        items.push(currentTurnEntry)
      }
      continue
    }

    // Legacy "追加回合" attaches as an extra phase to current turn
    if (turnLabel === '追加回合') {
      const phase = createEmptyPhase('extra', od)
      phase.front = actions
      appendStates(phase, extractedStates)
      if (currentTurnEntry) {
        currentTurnEntry.phases.push(phase)
      } else {
        currentTurnNumber += 1
        currentTurnEntry = createTurnEntry(null, phase)
        items.push(currentTurnEntry)
      }
      continue
    }

    const parsedNum = parseTurnNumber(turnLabel)
    const isSameTurn = currentTurnEntry && parsedNum != null && parsedNum === currentTurnNumber

    if (isSameTurn) {
      const phase = createEmptyPhase(od ? 'od' : 'normal', od)
      phase.front = actions
      appendStates(phase, extractedStates)
      currentTurnEntry.phases.push(phase)
    } else {
      const expectedNext = currentTurnNumber + 1
      const turnOverride = parsedNum != null && parsedNum !== expectedNext ? parsedNum : null
      currentTurnNumber = parsedNum != null ? parsedNum : expectedNext

      const phase = createEmptyPhase(od ? 'od' : 'normal', od)
      phase.front = actions
      appendStates(phase, extractedStates)
      currentTurnEntry = createTurnEntry(turnOverride, phase)
      items.push(currentTurnEntry)
    }
  }

  return {
    v: 2,
    name: String(v1Data.axleName || '').trim(),
    lang: v1Data.language || null,
    teams,
    items,
  }
}

export function parseLegacyTime(dateStr) {
  if (typeof dateStr === 'number') return dateStr
  if (!dateStr || typeof dateStr !== 'string') return Date.now()
  const direct = Date.parse(dateStr)
  if (!Number.isNaN(direct)) return direct

  const isPM = dateStr.includes('下午')
  const isAM = dateStr.includes('上午')
  if (!isPM && !isAM) return Date.now()

  const [datePart, timePart] = dateStr.split(isPM ? '下午' : '上午')
  const [y, m, d] = datePart.trim().split('/').map(Number)
  const [hRaw = 0, min = 0, sec = 0] = timePart.trim().split(':').map(Number)
  let h = hRaw
  if (isPM && h !== 12) h += 12
  if (isAM && h === 12) h = 0
  const ts = new Date(y, m - 1, d, h, min, sec).getTime()
  return Number.isNaN(ts) ? Date.now() : ts
}
