import { UNIQUE_MOVE_NOTATION } from '@/data/uniqueMoveNotation'
import { comboChipLabel } from '@/lib/comboChips'
import { formatComboMove } from '@/lib/comboNotation'
import type { Move } from '@/types'

const LEGACY_NORMAL = '(?:垂直(?:ジャンプ|J)|ジャンプ|しゃがみ|屈|立ち|立|引き|前)[弱中強][PK]'
const PREVIOUS_STANDING = '(?<![0-9０-９/])[5５](?:[弱中強][PK]|P|K)'

function convertNormalText(text: string): string {
  return text
    .replace(/垂直(?:ジャンプ|J)(?=[弱中強][PK])/g, '8J')
    .replace(/ジャンプ(?=[弱中強][PK])/g, 'J')
    .replace(/(?:しゃがみ|屈)(?=[弱中強][PK])/g, '2')
    .replace(/(?:立ち|立)(?=[弱中強][PK])/g, '')
    .replace(new RegExp(PREVIOUS_STANDING, 'g'), (match) => match.slice(1))
    .replace(/引き(?=[弱中強][PK])/g, '4')
    .replace(/前(?=[弱中強][PK])/g, '6')
    .replace(/\[チェーンコンボ\]/g, '[CC]')
    .replace(/\[連打版\]/g, '[連打]')
}

export function numpadMoveLabel(move: Move): string {
  const unique = UNIQUE_MOVE_NOTATION[move.characterSlug]?.[move.name]
  if (unique && (move.category === '特殊技' || move.category === '通常投げ')) {
    return unique.replace(/^5(?=[弱中強]?[PK])/, '')
  }
  if (move.category === '通常技') {
    return convertNormalText(formatComboMove(move))
  }
  return convertNormalText(comboChipLabel(move))
}

export function isTargetComboLabel(label: string): boolean {
  return /TC(?:（[^）]*）)?$/.test(label)
}

interface Lookup {
  chips: Map<string, Move>
  display: Map<string, Move>
  textPattern: RegExp
  textLabels: Map<string, string>
}

const cache = new WeakMap<Move[], Lookup>()

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function lookup(moves: Move[]): Lookup {
  const cached = cache.get(moves)
  if (cached) {
    return cached
  }

  const chips = new Map<string, Move>()
  const display = new Map<string, Move>()
  for (const move of moves) {
    const chip = comboChipLabel(move)
    if (!chips.has(chip)) {
      chips.set(chip, move)
    }
    const label = numpadMoveLabel(move)
    if (!display.has(label)) {
      display.set(label, move)
    }
  }
  for (const move of moves) {
    const unique = UNIQUE_MOVE_NOTATION[move.characterSlug]?.[move.name]
    if (unique && (move.category === '特殊技' || move.category === '通常投げ') && !display.has(unique)) {
      display.set(unique, move)
    }
    const label = numpadMoveLabel(move)
    if (move.category === '通常技' && /^(?:\[(?:CC|連打)\])?[弱中強][PK]/.test(label)) {
      const previous = label.replace(/^((?:\[(?:CC|連打)\])?)/, '$15')
      if (!display.has(previous)) {
        display.set(previous, move)
      }
    }
  }
  for (const move of moves) {
    if (!chips.has(move.name)) {
      chips.set(move.name, move)
    }
  }

  // 長い技名を先に照合し、別の技名の一部だけが置換されるのを防ぐ
  const textLabels = new Map<string, string>()
  for (const move of moves) {
    if (!textLabels.has(move.name)) {
      textLabels.set(move.name, numpadMoveLabel(move))
    }
  }
  for (const move of moves) {
    const label = numpadMoveLabel(move)
    if (move.category === '特殊技' && isTargetComboLabel(label)) {
      const base = move.name.replace(/（\d段目(?:\/[^）]*)?）$/, '')
      if (base !== move.name && !textLabels.has(base)) {
        textLabels.set(base, label)
      }
    }
  }

  const keys = [...textLabels.keys()].filter(Boolean).sort((a, b) => b.length - a.length)
  const pattern = [...keys.map(escapeRegExp), LEGACY_NORMAL, PREVIOUS_STANDING, '\\[チェーンコンボ\\]', '\\[連打版\\]'].join('|')
  const result = { chips, display, textPattern: new RegExp(pattern, 'g'), textLabels }
  cache.set(moves, result)
  return result
}

export function moveForDisplayChip(chip: string, moves: Move[]): Move | null {
  const { chips, display } = lookup(moves)
  return chips.get(chip) ?? display.get(chip) ?? null
}

export function numpadChipLabel(chip: string, moves: Move[]): string {
  if (chip === 'CR' || chip === 'DR' || chip === 'DI') {
    return chip
  }
  const move = lookup(moves).chips.get(chip)
  if (move) {
    return numpadMoveLabel(move)
  }
  return numpadNotationText(chip, moves)
}

export function numpadNotationText(text: string, moves: Move[] = []): string {
  if (!text) {
    return text
  }
  const { textPattern, textLabels } = lookup(moves)
  textPattern.lastIndex = 0
  return text.replace(textPattern, (match) => textLabels.get(match) ?? convertNormalText(match))
}

export function findMoveByNumpadLabel(label: string, moves: Move[]): Move | null {
  const normalized = label.trim().normalize('NFKC')
  if (!normalized) {
    return null
  }
  return lookup(moves).display.get(normalized) ?? null
}

export function moveMatchesNumpadQuery(move: Move, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) {
    return true
  }
  const normalized = needle.normalize('NFKC')
  return [move.name, formatComboMove(move), numpadMoveLabel(move)].some(
    (value) => value.toLowerCase().includes(needle) || value.toLowerCase().normalize('NFKC').includes(normalized),
  )
}
