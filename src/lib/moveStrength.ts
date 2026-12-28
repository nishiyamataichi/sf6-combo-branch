import { comboChipLabel, findMoveByChip } from '@/lib/comboChips'
import { isTargetComboLabel, moveForDisplayChip, numpadMoveLabel } from '@/lib/numpadNotation'
import type { Move } from '@/types'

export type MoveStrength = 'light' | 'medium' | 'heavy'

const STRENGTHS: Record<string, MoveStrength> = {
  弱: 'light',
  中: 'medium',
  強: 'heavy',
}

function stripConditions(text: string): string {
  let result = text
  let previous: string
  do {
    previous = result
    result = result.replace(/（[^（）]*）|\([^()]*\)/g, '')
  } while (result !== previous)
  return result
}

export function moveStrength(move: Move): MoveStrength | null {
  if (move.category !== '通常技' && move.category !== '特殊技' && move.category !== '必殺技') {
    return null
  }

  if (move.category === '特殊技') {
    const label = numpadMoveLabel(move)
    if (isTargetComboLabel(label)) {
      const first = label.match(/[弱中強]/)?.[0]
      if (first) {
        return STRENGTHS[first] ?? null
      }
    }
  }

  if (move.category === '通常技') {
    const normal = move.name.match(/(?:立ち|しゃがみ|ジャンプ)(弱|中|強)[PK]/)
    if (normal?.[1]) {
      return STRENGTHS[normal[1]] ?? null
    }
  }

  const name = move.name.replace(/^(?:\s*(?:\[[^\]]*\]|【[^】]*】))*\s*(?:OD\s*)?/, '')
  const named = name.match(/^(弱|中|強)/)
  if (named?.[1]) {
    return STRENGTHS[named[1]] ?? null
  }

  const input = stripConditions(move.input ?? '')
  const buttons = input.match(/[弱中強]/g) ?? []
  if (!buttons.length) {
    return null
  }

  const unique = new Set(buttons)
  if (unique.size === 1) {
    return STRENGTHS[buttons[0] as string] ?? null
  }

  // ターゲットコンボは、その段を出す最後のボタンで判定する
  if (move.category === '特殊技') {
    return STRENGTHS[buttons[buttons.length - 1] as string] ?? null
  }
  return null
}

export function chipStrength(chip: string, moves: Move[]): MoveStrength | null {
  if (chip === 'CR' || chip === 'DR' || chip === 'DI') {
    return null
  }
  const move = findMoveByChip(chip, moves) ?? moveForDisplayChip(chip, moves)
  if (move) {
    return moveStrength(move)
  }
  const normal = chip.match(/^(?:\[(?:CC|連打)\])?(?:立|屈|J|垂直J|立ち|しゃがみ|ジャンプ|[1-9J/]+)?(弱|中|強)[PK]/)
  return normal?.[1] ? (STRENGTHS[normal[1]] ?? null) : null
}

export function chipStrengthMap(chips: string[], moves: Move[]): Record<string, MoveStrength | null> {
  const byLabel = new Map<string, Move>()
  for (const move of moves) {
    const label = comboChipLabel(move)
    if (!byLabel.has(label)) {
      byLabel.set(label, move)
    }
  }
  const result: Record<string, MoveStrength | null> = Object.create(null)
  for (const chip of chips) {
    if (chip === 'CR' || chip === 'DR' || chip === 'DI') {
      result[chip] = null
    } else {
      const move = byLabel.get(chip)
      result[chip] = move ? moveStrength(move) : chipStrength(chip, moves)
    }
  }
  return result
}
