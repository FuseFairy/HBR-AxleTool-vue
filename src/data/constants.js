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

export const OD_STYLES = {
  OD1: {
    border: 'border-l-[#ebadde]/90 border-r-[#ebadde]/90',
    badge: 'bg-[#e583cf]/25 text-[#f7c5ec] border-[#ebadde]/50',
    tableBg: 'rgba(229, 131, 207, 0.22)',
  },
  OD2: {
    border: 'border-l-[#91e1b0]/90 border-r-[#91e1b0]/90',
    badge: 'bg-[#bdf7d3]/22 text-[#bef5d2] border-[#91e1b0]/50',
    tableBg: 'rgba(189, 247, 211, 0.22)',
  },
  OD3: {
    border: 'border-l-[#fff6a1]/90 border-r-[#fff6a1]/90',
    badge: 'bg-[#ede16c]/22 text-[#fff6a1] border-[#fff6a1]/50',
    tableBg: 'rgba(237, 225, 108, 0.22)',
  },
  OD4: {
    border: 'border-l-[#5ba3ef]/90 border-r-[#5ba3ef]/90',
    badge: 'bg-[#5ba3ef]/25 text-[#a7d1ff] border-[#5ba3ef]/50',
    tableBg: 'rgba(91, 163, 239, 0.22)',
  },
  OD5: {
    border: 'border-l-[#b162ed]/90 border-r-[#b162ed]/90',
    badge: 'bg-[#b162ed]/25 text-[#dbb3ff] border-[#b162ed]/50',
    tableBg: 'rgba(177, 98, 237, 0.24)',
  },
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
