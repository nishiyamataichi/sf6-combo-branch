import type { Move } from '@/types'

const NORMAL_MOVE_RE =
  /^(?:\[(チェーンコンボ|連打版)\])?(垂直ジャンプ|ジャンプ|立ち|しゃがみ)(弱|中|強)(P|K)(.*)$/

const STANCE_SHORT: Record<string, string> = {
  立ち: '立',
  しゃがみ: '屈',
  ジャンプ: 'J',
  垂直ジャンプ: '垂直J',
}

function prefixLabel(kind: string | undefined): string {
  if (kind === 'チェーンコンボ') {
    return '[CC]'
  }
  if (kind === '連打版') {
    return '[連打]'
  }
  return ''
}

export function formatComboMoveName(name: string, category?: string): string {
  if (category && category !== '通常技') {
    return name
  }

  const match = name.match(NORMAL_MOVE_RE)
  if (!match) {
    return name
  }

  const [, prefix, stance, strength, button, rest] = match
  const shortStance = stance ? STANCE_SHORT[stance] : null
  if (!shortStance || !strength || !button) {
    return name
  }

  const hold = rest?.includes('ホールド') ? '（ホールド）' : ''
  return `${prefixLabel(prefix)}${shortStance}${strength}${button}${hold}`
}

export function formatComboMove(move: Move): string {
  return formatComboMoveName(move.name, move.category)
}

export function moveMatchesComboQuery(move: Move, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) {
    return true
  }
  return (
    move.name.toLowerCase().includes(needle) ||
    formatComboMove(move).toLowerCase().includes(needle)
  )
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function formatComboNotation(text: string, moves: Move[] = []): string {
  if (!text) {
    return text
  }

  let result = text
  const replacements = moves
    .filter((move) => move.category === '通常技')
    .map((move) => ({
      from: move.name,
      to: formatComboMove(move),
    }))
    .filter((item) => item.from !== item.to)
    .sort((a, b) => b.from.length - a.from.length)

  for (const item of replacements) {
    result = result.replace(new RegExp(escapeRegExp(item.from), 'g'), item.to)
  }

  result = result
    .replace(/\[チェーンコンボ\]/g, '[CC]')
    .replace(/\[連打版\]/g, '[連打]')
    .replace(/垂直ジャンプ(弱|中|強)(P|K)/g, '垂直J$1$2')
    .replace(/ジャンプ(弱|中|強)(P|K)/g, 'J$1$2')
    .replace(/しゃがみ(弱|中|強)(P|K)/g, '屈$1$2')
    .replace(/立ち(弱|中|強)(P|K)/g, '立$1$2')

  return result
}
