import { UNIQUE_MOVE_NOTATION } from '@/data/uniqueMoveNotation'
import { formatComboMove, formatComboMoveName, formatComboNotation } from '@/lib/comboNotation'
import type { Move } from '@/types'

export const SYSTEM_CR = 'CR'
export const SYSTEM_DR = 'DR'
export const SYSTEM_DI = 'DI'

const TOKEN_SPLIT_RE = /\s*(?:>|＞|→)\s*/

export function isCancelRushMove(move: Move): boolean {
  return move.name.includes('キャンセルドライブラッシュ')
}

export function isParryRushMove(move: Move): boolean {
  return move.name.includes('パリィドライブラッシュ')
}

export function isDriveImpactMove(move: Move): boolean {
  return move.name.includes('ドライブインパクト')
}

export function isJumpMove(move: Move): boolean {
  return /ジャンプ/.test(move.name) || /ジャンプ/.test(move.input ?? '')
}

export function isGroundNormal(move: Move): boolean {
  return move.category === '通常技' && !isJumpMove(move)
}

export function isLightNormal(move: Move): boolean {
  return isGroundNormal(move) && /弱[PK]/.test(move.name)
}

export function comboChipLabel(move: Move): string {
  if (isCancelRushMove(move)) {
    return SYSTEM_CR
  }
  if (isParryRushMove(move)) {
    return SYSTEM_DR
  }
  if (isDriveImpactMove(move)) {
    return SYSTEM_DI
  }
  return formatComboMove(move)
}

export function serializeComboChips(chips: string[]): string {
  return chips.map((chip) => chip.trim()).filter(Boolean).join(' > ')
}

function aliasChip(token: string): string | null {
  const normalized = token.replace(/\s+/g, '')
  if (['CR', 'キャンセルラッシュ', 'キャンセルドライブラッシュ', 'Cラッシュ'].includes(normalized)) {
    return SYSTEM_CR
  }
  if (['DR', 'パリィDR', 'パリィドライブラッシュ', 'ドライブラッシュ'].includes(normalized)) {
    return SYSTEM_DR
  }
  if (['DI', 'インパクト', 'ドライブインパクト'].includes(normalized) || normalized.startsWith('ドライブインパクト')) {
    return SYSTEM_DI
  }
  return null
}

export function findMoveByChip(chip: string, moves: Move[]): Move | null {
  const token = chip.trim()
  if (!token) {
    return null
  }
  if (token === SYSTEM_CR) {
    return moves.find(isCancelRushMove) ?? null
  }
  if (token === SYSTEM_DR) {
    return moves.find(isParryRushMove) ?? null
  }
  if (token === SYSTEM_DI) {
    return moves.find(isDriveImpactMove) ?? null
  }

  const exact =
    moves.find((move) => comboChipLabel(move) === token) ??
    moves.find((move) => move.name === token) ??
    moves.find((move) => formatComboMoveName(move.name) === token) ??
    moves.find((move) => move.name.startsWith(`${token}（`) || move.name.startsWith(`${token}(`))
  if (exact) {
    return exact
  }

  const contained = moves
    .filter((move) => move.name.length >= 4 && (token.includes(move.name) || token.includes(comboChipLabel(move))))
    .sort((a, b) => b.name.length - a.name.length)
  return contained[0] ?? null
}

export function canonicalizeComboChip(token: string, moves: Move[]): string {
  const trimmed = token.trim()
  if (!trimmed) {
    return ''
  }
  const aliased = aliasChip(trimmed)
  if (aliased) {
    return aliased
  }
  const move = findMoveByChip(trimmed, moves) ?? findMoveByChip(formatComboNotation(trimmed, moves), moves)
  if (move) {
    return comboChipLabel(move)
  }
  const numpad = findMoveByNumpadNotation(trimmed, moves)
  if (numpad) {
    return comboChipLabel(numpad)
  }
  return formatComboNotation(trimmed, moves)
}

function findMoveByNumpadNotation(token: string, moves: Move[]): Move | null {
  const normalized = token.normalize('NFKC')
  const normal = normalized.match(/^(\[(?:CC|連打)\])?(8J|J|[25]|)(弱|中|強)(P|K)(\(ホールド\))?$/)
  if (normal) {
    const [, prefix = '', stance = '', strength, button, hold] = normal
    const legacyStance: Record<string, string> = { '': '立', '5': '立', '2': '屈', J: 'J', '8J': '垂直J' }
    const legacy = `${prefix}${legacyStance[stance]}${strength}${button}${hold ? '（ホールド）' : ''}`
    const move = moves.find((item) => item.category === '通常技' && comboChipLabel(item) === legacy)
    if (move) {
      return move
    }
  }
  return (
    moves.find((move) => {
      if (move.category !== '特殊技' && move.category !== '通常投げ') {
        return false
      }
      const label = UNIQUE_MOVE_NOTATION[move.characterSlug]?.[move.name]
      if (label === undefined) {
        return false
      }
      const normalizedLabel = label.normalize('NFKC')
      return (
        normalizedLabel === normalized ||
        normalizedLabel.replace(/^5(?=[弱中強]?[PK])/, '') === normalized
      )
    }) ?? null
  )
}

export function parseComboNotation(text: string, moves: Move[] = []): string[] {
  if (!text.trim()) {
    return []
  }
  return text
    .split(TOKEN_SPLIT_RE)
    .map((token) => canonicalizeComboChip(token, moves))
    .filter(Boolean)
}

export function lastComboChip(text: string, moves: Move[] = []): string | null {
  const chips = parseComboNotation(text, moves)
  return chips[chips.length - 1] ?? null
}
