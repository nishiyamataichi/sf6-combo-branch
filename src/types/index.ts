export type NullableText = string | null

export interface Move {
  id: string
  characterSlug: string
  category: string
  name: string
  input: NullableText
  startup: NullableText
  active: NullableText
  recovery: NullableText
  onHit: NullableText
  onBlock: NullableText
  cancel: NullableText
  damage: NullableText
  scaling: NullableText
  driveGainOnHit: NullableText
  driveLossOnGuard: NullableText
  driveLossOnPunish: NullableText
  saGain: NullableText
  attribute: NullableText
  notes: NullableText
  startupFrames: number | null
  onHitFrames: number | null
  onBlockFrames: number | null
}

export interface Character {
  slug: string
  name: string
  officialFrameUrl: string
  sourceFile: string
  sourceNote: NullableText
  categories: string[]
  moves: Move[]
}

export interface ComboGroup {
  id: string
  characterSlug: string
  title: string
  starter: string
  situation: NullableText
  tags: string[]
  notes: NullableText
  createdAt: string
  updatedAt: string
}

export interface ComboNode {
  id: string
  groupId: string
  parentId: string | null
  order: number
  notation: string
  label: NullableText
  conditions: string[]
  damage: NullableText
  notes: NullableText
}

export interface Setup {
  id: string
  characterSlug: string
  groupId: string | null
  nodeId: string | null
  title: string
  notation: string
  conditions: string[]
  notes: NullableText
}

export interface MoveAlias {
  id: string
  characterSlug: string
  alias: string
  target: string
}

export interface ComboTreeNode {
  node: ComboNode
  children: ComboTreeNode[]
  shared: boolean
}

export type AppView = 'combos' | 'frames' | 'setups' | 'oki' | 'notes' | 'aliases' | 'quiz'

export const MATCHUP_NOTE_CATEGORIES = [
  '確定反撃',
  'ぼったくり対策',
  '起き攻め',
  '立ち回り',
  '飛び道具',
  'メモ',
] as const

export type MatchupNoteCategory = (typeof MATCHUP_NOTE_CATEGORIES)[number]

export interface MatchupNote {
  id: string
  characterSlug: string
  category: MatchupNoteCategory
  title: string
  body: string
  createdAt: string
  updatedAt: string
}

export type MatchupNotesByCharacter = Record<string, MatchupNote[]>

export const DEFAULT_CONDITION_CHIPS = [
  'ノーゲージ',
  'CR',
  'SA1',
  'SA2',
  'SA3',
  '画面端',
  '画面中央',
  'ストック有',
  'PC',
] as const
