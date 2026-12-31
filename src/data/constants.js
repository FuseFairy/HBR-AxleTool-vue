import cancerTargetsRaw from '@/assets/cancer-data/targetOptions.json'
import teamTacticsRaw from '@/assets/team-tactics-data/teamTacticsOptions.json'

export const DAMAGE_LIMIT_PASSIVE_ID = 'common:passive:damage_limit'
export const NORMAL_ATTACK_ID = 'common:cmd:normal_attack'

export const TEAM_IDS = [1, 2, 3, 4, 5, 6]
export const SLOT_INDICES = [0, 1, 2, 3, 4, 5]
export const RANK_OPTIONS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
export const SPIRITUAL_OPTIONS = [1, 2, 3, 4, 5]

export const LANGUAGES = [
  { value: 'zh-TW', label: '繁體中文' },
  { value: 'jp', label: '日本語' },
  { value: 'zh-CN', label: '简体中文（国际服）' },
  { value: 'zh-CN-CN', label: '简体中文（B服）' },
]

export const SQUADS = [
  { id: '31A', name: '31A', icon: 'team-icon/31A.webp' },
  { id: '31B', name: '31B', icon: 'team-icon/31B.webp' },
  { id: '31C', name: '31C', icon: 'team-icon/31C.webp' },
  { id: '31D', name: '31D', icon: 'team-icon/31D.webp' },
  { id: '31E', name: '31E', icon: 'team-icon/31E.webp' },
  { id: '31F', name: '31F', icon: 'team-icon/31F.webp' },
  { id: '31X', name: '31X', icon: 'team-icon/31X.webp' },
  { id: '30G', name: '30G', icon: 'team-icon/30G.webp' },
  { id: '19A', name: '19A', icon: 'team-icon/19A.webp' },
  { id: '31AB', name: 'Angel Beats!', icon: 'team-icon/Angel Beats.webp' },
  { id: 'P5R', name: 'Persona 5 Royal', icon: 'team-icon/p5r.webp' },
  { id: 'Command', name: '司令部', icon: 'team-icon/Command.webp' },
]

export const SQUAD_MAP = new Map(SQUADS.map((s) => [s.id, s]))

export const EARRINGS = [
  {
    id: 'break',
    v1Value: 'BREAK耳環',
    names: { 'zh-TW': 'BREAK耳環', jp: 'ブレイクピアス', 'zh-CN': 'BREAK耳环', 'zh-CN-CN': '击碎耳坠' },
    icon: 'earring-icon/break.webp',
  },
  {
    id: 'attack',
    v1Value: '進攻耳環',
    names: { 'zh-TW': '進攻耳環', jp: 'アタックピアス', 'zh-CN': '进攻耳环', 'zh-CN-CN': '攻击耳坠' },
    icon: 'earring-icon/attach.webp',
  },
  {
    id: 'drive',
    v1Value: 'DRIVE耳環',
    names: { 'zh-TW': 'DRIVE耳環', jp: 'ドライブピアス', 'zh-CN': 'DRIVE耳环', 'zh-CN-CN': '驱动耳坠' },
    icon: 'earring-icon/drive.webp',
  },
  {
    id: 'blast',
    v1Value: '爆破耳環',
    names: { 'zh-TW': '爆破耳環', jp: 'ブラストピアス', 'zh-CN': '爆破耳环', 'zh-CN-CN': '破坏耳坠' },
    icon: 'earring-icon/explosion.webp',
  },
]

export const EARRING_MAP = new Map(EARRINGS.map((e) => [e.id, e]))
export const EARRING_V1_MAP = new Map(EARRINGS.map((e) => [e.v1Value, e.id]))

const CANCER_BADGE_META = {
  'cancer-left': { text: '左', pos: 'left' },
  'cancer-middle': { text: '中', pos: 'top' },
  'cancer-right': { text: '右', pos: 'right' },
}

export const CANCER_TARGETS = cancerTargetsRaw.map((item) => ({
  id: item.value,
  names: item.names,
  icon: item.icon,
  badge: CANCER_BADGE_META[item.value] || null,
}))

export const CANCER_TARGET_MAP = new Map(CANCER_TARGETS.map((c) => [c.id, c]))

export const TEAM_TACTICS = teamTacticsRaw
export const TEAM_TACTICS_MAP = new Map(
  [...teamTacticsRaw.transcendence, ...teamTacticsRaw.synchro].map((t) => [t.value, t]),
)

export const OD_OPTIONS = [
  'OD1',
  'OD1/Bonus1',
  'OD2',
  'OD2/Bonus1',
  'OD2/Bonus2',
  'OD3',
  'OD3/Bonus1',
  'OD3/Bonus2',
  'OD3/Bonus3',
  'OD4',
  'OD4/Bonus1',
  'OD4/Bonus2',
  'OD4/Bonus3',
  'OD5',
  'OD5/Bonus1',
  'OD5/Bonus2',
  'OD5/Bonus3',
]

// Refined, high-clarity semantic OD palette (distinct phase cues without muddy solid color walls)
export const OD_STYLES = {
  OD1: {
    bar: 'bg-[#f08cae]',
    badge: 'bg-[#f08cae]/18 text-[#f7b5cc] border-[#f08cae]/45',
    text: 'text-[#f5a7c2]',
    rowTint: 'rgba(240, 140, 174, 0.11)',
  },
  OD2: {
    bar: 'bg-[#64d29b]',
    badge: 'bg-[#64d29b]/18 text-[#9be8c0] border-[#64d29b]/45',
    text: 'text-[#84dfb0]',
    rowTint: 'rgba(100, 210, 155, 0.11)',
  },
  OD3: {
    bar: 'bg-[#ebd06b]',
    badge: 'bg-[#ebd06b]/18 text-[#f6e39b] border-[#ebd06b]/45',
    text: 'text-[#f2dc86]',
    rowTint: 'rgba(235, 208, 107, 0.11)',
  },
  OD4: {
    bar: 'bg-[#68a8f2]',
    badge: 'bg-[#68a8f2]/18 text-[#a3ccfa] border-[#68a8f2]/45',
    text: 'text-[#8abef7]',
    rowTint: 'rgba(104, 168, 242, 0.12)',
  },
  OD5: {
    bar: 'bg-[#b98cf0]',
    badge: 'bg-[#b98cf0]/18 text-[#d8bff7] border-[#b98cf0]/45',
    text: 'text-[#cca9f5]',
    rowTint: 'rgba(185, 140, 240, 0.12)',
  },
}

export const TACTICS_RING_STYLES = {
  synchro: 'border-[#5ce8c4]/80 shadow-[0_0_10px_rgba(28,184,152,0.5)]',
  fire: 'border-[#ff6c5c]/80 shadow-[0_0_10px_rgba(224,60,60,0.55)]',
  thunder: 'border-[#ffe055]/80 shadow-[0_0_10px_rgba(212,154,26,0.55)]',
  ice: 'border-[#7ad4ff]/80 shadow-[0_0_10px_rgba(43,125,233,0.55)]',
  dark: 'border-[#b092da]/80 shadow-[0_0_10px_rgba(108,82,156,0.55)]',
  light: 'border-[#fffae6]/85 shadow-[0_0_10px_rgba(255,245,200,0.5)]',
}

export const SHOW_TAGS = [
  { id: 'rank', label: 'Rank' },
  { id: 'earring', label: 'Earring' },
  { id: 'spiritual', label: 'Spiritual' },
  { id: 'reincarnation', label: 'Reincarnation' },
  { id: 'resonance', label: 'Resonance' },
  { id: 'passive', label: 'Passive Skill' },
  { id: 'skill', label: 'Skill' },
  { id: 'axle', label: 'Axle' },
]

export const GAME_LABELS = {
  extraTurn: { 'zh-TW': '追加回合', jp: '追加ターン', 'zh-CN': '追加回合', 'zh-CN-CN': '追加回合' },
  synchroBack: {
    'zh-TW': '同步(後衛)',
    jp: 'シンクロ(後衛)',
    'zh-CN': '同步(后卫)',
    'zh-CN-CN': '同步(后卫)',
  },
  synchroShort: { 'zh-TW': '後衛', jp: '後衛', 'zh-CN': '后卫', 'zh-CN-CN': '后卫' },
  frontRow: { 'zh-TW': '前衛', jp: '前衛', 'zh-CN': '前卫', 'zh-CN-CN': '前卫' },
  transcendence: { 'zh-TW': '超越量表', jp: '超越ゲージ', 'zh-CN': '超越量表', 'zh-CN-CN': '超越量表' },
  synchroTactics: { 'zh-TW': '部隊同步', jp: '部隊シンクロ', 'zh-CN': '部队同步', 'zh-CN-CN': '部队同步' },
  unimplemented: { 'zh-TW': '未實裝', jp: '未実装', 'zh-CN': '未实装', 'zh-CN-CN': '未实装' },
}

export function getLocalizedName(names, lang = 'zh-TW') {
  if (!names) return ''
  if (typeof names === 'string') return names
  return names[lang] || names['zh-TW'] || names.jp || ''
}

export function detectBrowserLang() {
  if (typeof navigator === 'undefined') return 'zh-TW'
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language || '']
  for (const raw of langs) {
    const code = raw.toLowerCase()
    if (code.startsWith('ja')) return 'jp'
    if (code.includes('hant') || code.includes('tw') || code.includes('hk') || code.includes('mo')) {
      return 'zh-TW'
    }
    if (code.startsWith('zh')) return 'zh-CN'
  }
  return 'zh-TW'
}
