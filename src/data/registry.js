import commonData from '@/assets/char-data/common_skills.json'
import { SQUADS } from '@/data/constants'

const squadModules = import.meta.glob('/src/assets/char-data/*.json', {
  eager: true,
  import: 'default',
})

const squadCharsMap = new Map()
const charMap = new Map()
const styleMap = new Map()
const skillMap = new Map()
const passiveMap = new Map()
const stateMap = new Map()
const allCharacters = []

// Index common skills, command actions, passives
const commonCommandActions = commonData.commandActions.map((item) => {
  const entry = { ...item, category: 'command' }
  skillMap.set(entry.id, entry)
  return entry
})

const commonPassives = commonData.passives.map((item) => {
  const entry = { ...item, scope: 'general' }
  passiveMap.set(entry.id, entry)
  return entry
})

const commonSkills = commonData.skills.map((item) => {
  const entry = { ...item, category: 'general' }
  skillMap.set(entry.id, entry)
  return entry
})

// Index all squads in canonical order
const squadDataByCode = new Map()
for (const [filePath, data] of Object.entries(squadModules)) {
  if (filePath.endsWith('/common_skills.json')) continue
  if (data?.squad) squadDataByCode.set(data.squad, data)
}

for (const squadMeta of SQUADS) {
  const squadData = squadDataByCode.get(squadMeta.id)
  if (!squadData) continue

  const charsInSquad = []

  for (const rawChar of squadData.characters) {
    const squad = squadMeta.id
    const iconPath = `char-images/${squad}/${rawChar.folder}/icon.webp`

    const charSkills = (rawChar.skills || []).map((sk) => {
      const entry = { ...sk, category: 'common' }
      skillMap.set(entry.id, entry)
      return entry
    })

    const charPassives = (rawChar.passives || []).map((p) => {
      const entry = { ...p, scope: 'char' }
      passiveMap.set(entry.id, entry)
      return entry
    })

    const styles = []
    const searchParts = Object.values(rawChar.names)

    for (const rawStyle of rawChar.styles) {
      const forms = Array.isArray(rawStyle.forms) ? rawStyle.forms : null
      const defaultFormId = forms ? forms[0] : null
      const defaultImgId = forms ? forms[0] : rawStyle.imgId
      const imgPath = `char-images/${squad}/${rawChar.folder}/${defaultImgId}.webp`
      const formImgPaths = forms
        ? Object.fromEntries(forms.map((fid) => [fid, `char-images/${squad}/${rawChar.folder}/${fid}.webp`]))
        : null

      const exclusiveSkills = (rawStyle.skills || []).map((sk) => {
        const entry = { ...sk, category: 'exclusive' }
        skillMap.set(entry.id, entry)
        return entry
      })

      const states = (rawStyle.states || []).map((st) => {
        const entry = { ...st, category: 'state' }
        stateMap.set(entry.id, entry)
        skillMap.set(entry.id, entry)
        return entry
      })

      const commandActions = rawStyle.commandActions?.length
        ? rawStyle.commandActions.map((cmd) => {
            const entry = { ...cmd, category: 'command' }
            skillMap.set(entry.id, entry)
            return entry
          })
        : commonCommandActions

      const stylePassives = (rawStyle.passives || []).map((p) => {
        const entry = { ...p, scope: 'style' }
        passiveMap.set(entry.id, entry)
        return entry
      })

      const allPassives = [...stylePassives, ...charPassives, ...commonPassives]
      const commandActionIds = new Set(commandActions.map((c) => c.id))
      const validSkillIds = new Set([
        ...commandActions.map((c) => c.id),
        ...exclusiveSkills.map((s) => s.id),
        ...charSkills.map((s) => s.id),
        ...commonSkills.map((s) => s.id),
      ])

      const styleEntry = {
        id: rawStyle.id,
        charId: rawChar.id,
        squad,
        folder: rawChar.folder,
        imgId: rawStyle.imgId || null,
        forms,
        defaultFormId,
        imgPath,
        formImgPaths,
        names: rawStyle.names,
        exclusiveSkills,
        charSkills,
        commonSkills,
        commandActions,
        commandActionIds,
        states,
        passives: allPassives,
        validSkillIds,
      }

      styles.push(styleEntry)
      styleMap.set(styleEntry.id, styleEntry)
      searchParts.push(...Object.values(rawStyle.names))
    }

    const charEntry = {
      id: rawChar.id,
      squad,
      folder: rawChar.folder,
      iconPath,
      names: rawChar.names,
      skills: charSkills,
      passives: charPassives,
      styles,
      searchText: searchParts.join(' ').toLowerCase(),
    }

    charsInSquad.push(charEntry)
    charMap.set(charEntry.id, charEntry)
    allCharacters.push(charEntry)
  }

  squadCharsMap.set(squadMeta.id, charsInSquad)
}

function getSquadCharacters(squadId) {
  return squadCharsMap.get(squadId) || []
}

export function getCharacter(charId) {
  return charMap.get(charId) || null
}

export function getStyle(styleId) {
  return styleMap.get(styleId) || null
}

export function getSkill(skillId) {
  return skillMap.get(skillId) || null
}

export function getPassive(passiveId) {
  return passiveMap.get(passiveId) || null
}

export function getState(stateId) {
  return stateMap.get(stateId) || null
}

export function getStyleImgPath(styleId, activeFormId = null) {
  const style = styleMap.get(styleId)
  if (!style) return ''
  if (style.formImgPaths && activeFormId && style.formImgPaths[activeFormId]) {
    return style.formImgPaths[activeFormId]
  }
  return style.imgPath
}

const groupedSkillsCache = new Map()

export function getGroupedSkillsForStyle(styleId, activeFormId = null) {
  const style = styleMap.get(styleId)
  if (!style) return []

  const formKey = style.forms ? activeFormId || style.defaultFormId : ''
  const cacheKey = `${styleId}|${formKey}`
  const cached = groupedSkillsCache.get(cacheKey)
  if (cached) return cached

  const exclusive = style.forms
    ? style.exclusiveSkills.filter((sk) => !sk.owner || sk.owner === formKey)
    : style.exclusiveSkills

  const groups = [
    { key: 'command', label: 'Command', items: style.commandActions },
    { key: 'exclusive', label: 'EX SKILLs', items: exclusive },
    { key: 'common', label: 'SKILLs', items: style.charSkills },
    { key: 'general', label: 'Orb skills', items: style.commonSkills },
  ].filter((g) => g.items.length > 0)

  groupedSkillsCache.set(cacheKey, groups)
  return groups
}

export function isCommandAction(styleId, skillId) {
  const style = styleMap.get(styleId)
  return style ? style.commandActionIds.has(skillId) : false
}

export function searchCharacters(query, squadId = null) {
  const list = squadId ? getSquadCharacters(squadId) : allCharacters
  const q = query.trim().toLowerCase()
  if (!q) return list
  return list.filter((c) => c.searchText.includes(q))
}

// Built lazily only when migrating v1 saved axles or v1 JPG files
let legacyLookupCache = null

function registerNameVariants(map, prefix, names, id) {
  const keys = new Set(Object.values(names || {}).map((v) => String(v).trim()))
  for (const k of keys) {
    if (!k) continue
    const fullKey = prefix ? `${prefix}\0${k}` : k
    if (!map.has(fullKey)) map.set(fullKey, id)
  }
}

export function getLegacyLookup() {
  if (legacyLookupCache) return legacyLookupCache

  const charBySquadAndName = new Map()
  const charByName = new Map()
  const styleByCharAndName = new Map()
  const styleByName = new Map()
  const skillByStyleAndName = new Map()
  const stateByStyleAndName = new Map()
  const passiveByStyleAndName = new Map()

  for (const ch of allCharacters) {
    registerNameVariants(charBySquadAndName, ch.squad, ch.names, ch.id)
    registerNameVariants(charByName, '', ch.names, ch.id)

    for (const st of ch.styles) {
      registerNameVariants(styleByCharAndName, ch.id, st.names, st.id)
      registerNameVariants(styleByName, '', st.names, st.id)

      const allSkills = [...st.commandActions, ...st.exclusiveSkills, ...st.charSkills, ...st.commonSkills]
      for (const sk of allSkills) {
        registerNameVariants(skillByStyleAndName, st.id, sk.names, sk.id)
      }
      for (const state of st.states) {
        registerNameVariants(stateByStyleAndName, st.id, state.names, state.id)
      }
      for (const p of st.passives) {
        registerNameVariants(passiveByStyleAndName, st.id, p.names, p.id)
      }
    }
  }

  // Known v1 data discrepancies where legacy value !== zh-TW display name
  const legacyStyleRedirects = [
    ['激戰！轟出去全壘打！', '冷豔的沉默殺手'],
    ['小梢大麻煩NOW ON AIR！', '昔日的小梢大麻煩NOW ON AIR！'],
    ['山脇 波昂 伊瓦爾', '山脇大人心慌意亂'],
  ]
  for (const [legacyVal, canonicalName] of legacyStyleRedirects) {
    const resolvedId = styleByName.get(canonicalName)
    if (!resolvedId) continue
    const st = styleMap.get(resolvedId)
    if (st) {
      styleByCharAndName.set(`${st.charId}\0${legacyVal}`, resolvedId)
      if (!styleByName.has(legacyVal)) styleByName.set(legacyVal, resolvedId)
    }
  }

  legacyLookupCache = {
    charBySquadAndName,
    charByName,
    styleByCharAndName,
    styleByName,
    skillByStyleAndName,
    stateByStyleAndName,
    passiveByStyleAndName,
  }
  return legacyLookupCache
}
