import {
  SYSTEM_CR,
  SYSTEM_DI,
  SYSTEM_DR,
  comboChipLabel,
  findMoveByChip,
  isDriveImpactMove,
  isGroundNormal,
  isJumpMove,
  isLightNormal,
  parseComboNotation,
} from '@/lib/comboChips'
import { numpadChipLabel } from '@/lib/numpadNotation'
import type { Move } from '@/types'

export type HitState = 'normal' | 'counter' | 'punish'
export type CandidateReason = '始動' | 'リンク' | 'キャンセル' | 'CR' | 'DR' | '連打' | '派生' | '全技'
export type CandidateMode = 'links' | 'all'

export interface ComboCandidate {
  chip: string
  startup: string | null
  reason: CandidateReason
  category: string
}

export interface CandidateGroup {
  category: string
  items: ComboCandidate[]
}

const STARTER_SYSTEM = [SYSTEM_DI, SYSTEM_DR]

function uniqueCandidates(items: ComboCandidate[]): ComboCandidate[] {
  const seen = new Set<string>()
  const result: ComboCandidate[] = []
  for (const item of items) {
    if (seen.has(item.chip)) {
      continue
    }
    seen.add(item.chip)
    result.push(item)
  }
  return result
}

function toCandidate(move: Move, reason: CandidateReason): ComboCandidate {
  return {
    chip: comboChipLabel(move),
    startup: move.startup,
    reason,
    category: move.category,
  }
}

function systemCandidate(chip: string, moves: Move[], reason: CandidateReason): ComboCandidate {
  const move = findMoveByChip(chip, moves)
  return {
    chip,
    startup: move?.startup ?? null,
    reason,
    category: '共通システム',
  }
}

function groupCandidates(items: ComboCandidate[]): CandidateGroup[] {
  const order = ['通常技', 'ジャンプ攻撃', '特殊技', '必殺技', 'スーパーアーツ', '通常投げ', '共通システム', 'その他']
  const buckets = new Map<string, ComboCandidate[]>()
  for (const item of items) {
    const list = buckets.get(item.category) ?? []
    list.push(item)
    buckets.set(item.category, list)
  }
  return order
    .filter((category) => buckets.has(category))
    .map((category) => ({ category, items: buckets.get(category) ?? [] }))
    .concat(
      [...buckets.keys()]
        .filter((category) => !order.includes(category))
        .map((category) => ({ category, items: buckets.get(category) ?? [] })),
    )
}

function hitBonus(hitState: HitState): number {
  if (hitState === 'counter') {
    return 2
  }
  if (hitState === 'punish') {
    return 4
  }
  return 0
}

function isRushChip(chip: string | null): boolean {
  return chip === SYSTEM_CR || chip === SYSTEM_DR
}

function tcStage(name: string): { base: string; stage: number } | null {
  const match = name.match(/^(.*)（(\d)段目）$/)
  if (!match?.[1] || !match[2]) {
    return null
  }
  return { base: match[1], stage: Number(match[2]) }
}

function noteStem(name: string): string {
  return name.replace(/[（(].*$/, '').trim()
}

function followUpsFromNotes(move: Move, moves: Move[]): Move[] {
  const notes = move.notes ?? ''
  if (!notes) {
    return []
  }
  return moves.filter((candidate) => {
    if (candidate.id === move.id) {
      return false
    }
    if (notes.includes(candidate.name) || notes.includes(comboChipLabel(candidate))) {
      return true
    }
    const stem = noteStem(candidate.name)
    return stem.length >= 3 && notes.includes(stem)
  })
}

function nextTargetCombo(move: Move, moves: Move[]): Move[] {
  const current = tcStage(move.name)
  if (!current) {
    return []
  }
  return moves.filter((candidate) => {
    const next = tcStage(candidate.name)
    return next?.base === current.base && next.stage === current.stage + 1
  })
}

function cancelTargets(move: Move, moves: Move[]): ComboCandidate[] {
  const cancel = move.cancel ?? ''
  const items: ComboCandidate[] = []

  if (cancel === 'C' || /(^|[^A-Z])C([^A-Z]|$)/.test(cancel)) {
    for (const candidate of moves) {
      if (candidate.category === '必殺技' || candidate.category === 'スーパーアーツ') {
        items.push(toCandidate(candidate, 'キャンセル'))
      }
    }
    items.push(systemCandidate(SYSTEM_CR, moves, 'キャンセル'))
  } else if (cancel === 'SA') {
    for (const candidate of moves.filter((item) => item.category === 'スーパーアーツ')) {
      items.push(toCandidate(candidate, 'キャンセル'))
    }
  } else if (cancel === 'SA3') {
    for (const candidate of moves.filter((item) => item.name.startsWith('SA3') || item.name.startsWith('CA '))) {
      items.push(toCandidate(candidate, 'キャンセル'))
    }
  } else if (cancel === 'SA2') {
    for (const candidate of moves.filter((item) => item.name.startsWith('SA2'))) {
      items.push(toCandidate(candidate, 'キャンセル'))
    }
  } else if (cancel === 'SA1') {
    for (const candidate of moves.filter((item) => item.name.startsWith('SA1'))) {
      items.push(toCandidate(candidate, 'キャンセル'))
    }
  }

  if ((move.notes ?? '').includes('連打キャンセル対応')) {
    for (const candidate of moves.filter(isLightNormal)) {
      items.push(toCandidate(candidate, '連打'))
    }
  }

  for (const candidate of [...followUpsFromNotes(move, moves), ...nextTargetCombo(move, moves)]) {
    items.push(toCandidate(candidate, '派生'))
  }

  return items
}

function linkTargets(move: Move, moves: Move[], hitState: HitState, rushBoost: boolean): ComboCandidate[] {
  if (move.onHitFrames === null) {
    return []
  }
  const advantage = move.onHitFrames + hitBonus(hitState) + (rushBoost ? 4 : 0)
  return moves
    .filter((candidate) => {
      if (!(isGroundNormal(candidate) || (candidate.category === '特殊技' && !isJumpMove(candidate)))) {
        return false
      }
      return candidate.startupFrames !== null && candidate.startupFrames <= advantage
    })
    .map((candidate) => toCandidate(candidate, 'リンク'))
}

function rushFollowUps(moves: Move[], reason: 'CR' | 'DR'): ComboCandidate[] {
  return moves
    .filter((move) => isGroundNormal(move) || (move.category === '特殊技' && !isJumpMove(move)))
    .map((move) => toCandidate(move, reason))
}

export function starterCandidates(moves: Move[]): ComboCandidate[] {
  const items: ComboCandidate[] = []
  for (const move of moves) {
    if (isJumpMove(move) && (move.category === '通常技' || move.category === '特殊技')) {
      items.push({ ...toCandidate(move, '始動'), category: 'ジャンプ攻撃' })
    } else if (isGroundNormal(move) || move.category === '特殊技') {
      items.push(toCandidate(move, '始動'))
    } else if (isDriveImpactMove(move)) {
      items.push(systemCandidate(SYSTEM_DI, moves, '始動'))
    }
  }
  for (const chip of STARTER_SYSTEM) {
    items.push(systemCandidate(chip, moves, '始動'))
  }
  return uniqueCandidates(items)
}

export function allMoveCandidates(moves: Move[]): ComboCandidate[] {
  const items = moves.map((move) => {
    const candidate = toCandidate(move, '全技')
    if (isJumpMove(move) && (move.category === '通常技' || move.category === '特殊技')) {
      return { ...candidate, category: 'ジャンプ攻撃' }
    }
    return candidate
  })
  items.push(systemCandidate(SYSTEM_CR, moves, '全技'), systemCandidate(SYSTEM_DR, moves, '全技'), systemCandidate(SYSTEM_DI, moves, '全技'))
  return uniqueCandidates(items)
}

export function followCandidates(
  moves: Move[],
  previousChips: string[],
  hitState: HitState,
): ComboCandidate[] {
  const previousChip = previousChips[previousChips.length - 1] ?? null
  if (!previousChip) {
    return starterCandidates(moves)
  }

  if (previousChip === SYSTEM_CR) {
    return uniqueCandidates(rushFollowUps(moves, 'CR'))
  }
  if (previousChip === SYSTEM_DR) {
    return uniqueCandidates(rushFollowUps(moves, 'DR'))
  }

  const previousMove = findMoveByChip(previousChip, moves)
  if (!previousMove) {
    return []
  }

  const beforePrevious = previousChips[previousChips.length - 2] ?? null
  const rushBoost = isRushChip(beforePrevious) && (isGroundNormal(previousMove) || previousMove.category === '特殊技')

  return uniqueCandidates([
    ...linkTargets(previousMove, moves, hitState, rushBoost),
    ...cancelTargets(previousMove, moves),
  ])
}

export function buildCandidateGroups(options: {
  moves: Move[]
  notation: string
  previousNotation?: string
  hitState: HitState
  mode: CandidateMode
  query?: string
}): CandidateGroup[] {
  const currentChips = parseComboNotation(options.notation, options.moves)
  const previousChips = [
    ...parseComboNotation(options.previousNotation ?? '', options.moves),
    ...currentChips,
  ]
  const source =
    options.mode === 'all'
      ? allMoveCandidates(options.moves)
      : previousChips.length === 0
        ? starterCandidates(options.moves)
        : followCandidates(options.moves, previousChips, options.hitState)

  const needle = options.query?.trim().toLowerCase() ?? ''
  const filtered = needle
    ? source.filter(
        (item) =>
          item.chip.toLowerCase().includes(needle) ||
          numpadChipLabel(item.chip, options.moves).toLowerCase().includes(needle.normalize('NFKC')) ||
          item.category.toLowerCase().includes(needle),
      )
    : source

  return groupCandidates(filtered)
}

export function previousChipsForNode(notation: string, previousNotation: string, moves: Move[]): string[] {
  return [...parseComboNotation(previousNotation, moves), ...parseComboNotation(notation, moves)]
}
