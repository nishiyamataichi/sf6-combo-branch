import { characterDisplayName } from '@/constants/characterNames'
import { isJumpMove } from '@/lib/comboChips'
import { numpadMoveLabel } from '@/lib/numpadNotation'
import type { Character, Move, NullableText } from '@/types'

export const PUNISH_QUIZ_STORAGE_KEY = 'sf6_punish_quiz_v1'

export type PunishDifficulty = 'all' | 'small' | 'medium' | 'large'
export type OpponentMode = 'random' | 'specific'
export type RandomFn = () => number

export const PUNISH_DIFFICULTY_OPTIONS: Array<{ id: PunishDifficulty; label: string }> = [
  { id: 'all', label: 'すべて' },
  { id: 'small', label: '-4F〜-5F（小）' },
  { id: 'medium', label: '-6F〜-9F（中）' },
  { id: 'large', label: '-10F〜（大）' },
]

export interface PunishQuizMistake {
  opponentSlug: string
  moveId: string
  moveName: string
  selfSlug: string
  count: number
  lastAt: string
}

export interface PunishQuizPersist {
  highScore: number
  currentStreak: number
  totalAnswered: number
  totalCorrect: number
  mistakes: PunishQuizMistake[]
  opponentMode: OpponentMode
  opponentSlug: string
  difficulty: PunishDifficulty
}

export interface PunishQuizChoice {
  moveId: string
  label: string
  startupFrames: number
  damage: number
  punishes: boolean
}

export interface PunishQuizQuestion {
  selfSlug: string
  opponentSlug: string
  opponentName: string
  moveId: string
  moveName: string
  moveInput: NullableText
  moveCategory: string
  moveNotes: NullableText
  onBlockFrames: number
  punishWindow: number
  choices: PunishQuizChoice[]
  correctMoveIds: string[]
  punishGroups: Array<{ startup: number; labels: string[] }>
}

export function defaultPunishQuizPersist(): PunishQuizPersist {
  return {
    highScore: 0,
    currentStreak: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    mistakes: [],
    opponentMode: 'random',
    opponentSlug: '',
    difficulty: 'all',
  }
}

export function parseMoveDamage(damage: NullableText): number {
  if (!damage) {
    return 0
  }
  const match = damage.replace(/,/g, '').match(/\d+/)
  return match ? Number(match[0]) : 0
}

export function matchesDifficulty(onBlockFrames: number, difficulty: PunishDifficulty): boolean {
  if (onBlockFrames > -4) {
    return false
  }
  if (difficulty === 'small') {
    return onBlockFrames >= -5
  }
  if (difficulty === 'medium') {
    return onBlockFrames <= -6 && onBlockFrames >= -9
  }
  if (difficulty === 'large') {
    return onBlockFrames <= -10
  }
  return true
}

export function isFollowUpMove(move: Move): boolean {
  return /（[2-9]段目）/.test(move.name) || /\[連打版\]/.test(move.name)
}

export function isChainComboMove(move: Move): boolean {
  return move.name.includes('[チェーンコンボ]')
}

export function isPunishAnswerMove(move: Move): boolean {
  if (move.category !== '通常技' && move.category !== '特殊技') {
    return false
  }
  if (move.startupFrames === null || move.startupFrames <= 0) {
    return false
  }
  if (isJumpMove(move) || isFollowUpMove(move)) {
    return false
  }
  return true
}

export function isPunishableQuestionMove(move: Move, difficulty: PunishDifficulty): boolean {
  return move.onBlockFrames !== null && matchesDifficulty(move.onBlockFrames, difficulty)
}

export function charactersWithFrameData(characters: Character[]): Character[] {
  return characters.filter((character) => character.moves.length > 0)
}

export function listQuestionMoves(character: Character, difficulty: PunishDifficulty): Move[] {
  return character.moves.filter((move) => isPunishableQuestionMove(move, difficulty))
}

export function listAnswerMoves(character: Character): Move[] {
  const candidates = character.moves.filter(isPunishAnswerMove)
  const hasPlainNormals = candidates.some((move) => move.category === '通常技' && !isChainComboMove(move))
  const filtered = hasPlainNormals ? candidates.filter((move) => !isChainComboMove(move)) : candidates
  return uniqueByLabel(filtered)
}

function uniqueByLabel(moves: Move[]): Move[] {
  const seen = new Set<string>()
  const result: Move[] = []
  for (const move of moves) {
    const label = numpadMoveLabel(move)
    if (seen.has(label)) {
      continue
    }
    seen.add(label)
    result.push(move)
  }
  return result
}

export function pickBestPunish(moves: Move[], punishWindow: number): Move | null {
  const punishable = moves.filter((move) => move.startupFrames !== null && move.startupFrames <= punishWindow)
  if (!punishable.length) {
    return null
  }

  return [...punishable].sort((a, b) => {
    const damageDiff = parseMoveDamage(b.damage) - parseMoveDamage(a.damage)
    if (damageDiff !== 0) {
      return damageDiff
    }
    const startupDiff = (b.startupFrames ?? 0) - (a.startupFrames ?? 0)
    if (startupDiff !== 0) {
      return startupDiff
    }
    return a.name.localeCompare(b.name, 'ja')
  })[0] ?? null
}

export function isBestReturnPunish(move: Move, answerMoves: Move[], punishWindow: number): boolean {
  const best = pickBestPunish(answerMoves, punishWindow)
  if (!best || move.startupFrames === null) {
    return false
  }
  return move.startupFrames <= punishWindow && parseMoveDamage(move.damage) === parseMoveDamage(best.damage)
}

export function groupPunishMoves(moves: Move[], punishWindow: number): Array<{ startup: number; labels: string[] }> {
  const buckets = new Map<number, string[]>()
  for (const move of moves) {
    if (move.startupFrames === null || move.startupFrames > punishWindow) {
      continue
    }
    const labels = buckets.get(move.startupFrames) ?? []
    const label = numpadMoveLabel(move)
    if (!labels.includes(label)) {
      labels.push(label)
    }
    buckets.set(move.startupFrames, labels)
  }
  return [...buckets.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([startup, labels]) => ({ startup, labels }))
}

export function formatPunishGroups(groups: Array<{ startup: number; labels: string[] }>): string {
  if (!groups.length) {
    return '確定する通常技・特殊技はありません'
  }
  return groups.map((group) => `${group.startup}F: ${group.labels.join(', ')}`).join(' / ')
}

export function excerptNotes(notes: NullableText, maxLength = 80): string | null {
  if (!notes) {
    return null
  }
  const compact = notes.replace(/\s+/g, ' ').trim()
  if (!compact) {
    return null
  }
  if (compact.length <= maxLength) {
    return compact
  }
  return `${compact.slice(0, maxLength)}…`
}

export function formatSignedFrames(frames: number): string {
  return `${frames > 0 ? '+' : ''}${frames}F`
}

function pickRandom<T>(items: T[], rng: RandomFn): T {
  return items[Math.floor(rng() * items.length)] as T
}

function shuffle<T>(items: T[], rng: RandomFn): T[] {
  const next = [...items]
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1))
    const current = next[i] as T
    next[i] = next[j] as T
    next[j] = current
  }
  return next
}

function toChoice(move: Move, punishWindow: number): PunishQuizChoice {
  const startupFrames = move.startupFrames ?? 0
  return {
    moveId: move.id,
    label: numpadMoveLabel(move),
    startupFrames,
    damage: parseMoveDamage(move.damage),
    punishes: startupFrames <= punishWindow,
  }
}

function takeUnused(pool: Move[], used: Set<string>, count: number, rng: RandomFn): Move[] {
  const available = shuffle(
    pool.filter((move) => !used.has(move.id)),
    rng,
  )
  const picked = available.slice(0, count)
  for (const move of picked) {
    used.add(move.id)
  }
  return picked
}

export function buildChoices(answerMoves: Move[], punishWindow: number, rng: RandomFn = Math.random): PunishQuizChoice[] | null {
  const best = pickBestPunish(answerMoves, punishWindow)
  if (!best) {
    return null
  }

  const used = new Set<string>([best.id])
  const tooSlow = answerMoves.filter((move) => {
    const startup = move.startupFrames
    return startup !== null && startup > punishWindow && startup <= punishWindow + 3
  })
  const cheaper = answerMoves.filter((move) => {
    const startup = move.startupFrames
    return (
      startup !== null &&
      startup <= punishWindow &&
      parseMoveDamage(move.damage) < parseMoveDamage(best.damage)
    )
  })
  const leftover = answerMoves.filter((move) => move.id !== best.id)

  const distractors: Move[] = []
  distractors.push(...takeUnused(tooSlow, used, 2, rng))
  if (distractors.length < 3) {
    distractors.push(...takeUnused(cheaper, used, 3 - distractors.length, rng))
  }
  if (distractors.length < 3) {
    distractors.push(...takeUnused(tooSlow, used, 3 - distractors.length, rng))
  }
  if (distractors.length < 3) {
    distractors.push(...takeUnused(leftover, used, 3 - distractors.length, rng))
  }
  if (distractors.length < 3) {
    return null
  }

  return shuffle([best, ...distractors.slice(0, 3)], rng).map((move) => toChoice(move, punishWindow))
}

export function listQuizOpponents(
  characters: Character[],
  difficulty: PunishDifficulty,
  opponentMode: OpponentMode,
  opponentSlug: string,
): Character[] {
  const ready = charactersWithFrameData(characters).filter((character) => listQuestionMoves(character, difficulty).length > 0)
  if (opponentMode === 'specific') {
    return ready.filter((character) => character.slug === opponentSlug)
  }
  return ready
}

export function generatePunishQuestion(options: {
  characters: Character[]
  selfSlug: string
  opponentMode: OpponentMode
  opponentSlug: string
  difficulty: PunishDifficulty
  rng?: RandomFn
}): PunishQuizQuestion | null {
  const rng = options.rng ?? Math.random
  const self = charactersWithFrameData(options.characters).find((character) => character.slug === options.selfSlug)
  if (!self) {
    return null
  }

  const answerMoves = listAnswerMoves(self)
  const opponents = listQuizOpponents(
    options.characters,
    options.difficulty,
    options.opponentMode,
    options.opponentSlug,
  )
  if (!opponents.length) {
    return null
  }

  for (let attempt = 0; attempt < 24; attempt += 1) {
    const opponent = pickRandom(opponents, rng)
    const questionMoves = listQuestionMoves(opponent, options.difficulty).filter((move) => {
      const window = Math.abs(move.onBlockFrames ?? 0)
      return pickBestPunish(answerMoves, window) !== null
    })
    if (!questionMoves.length) {
      continue
    }

    const questionMove = pickRandom(questionMoves, rng)
    const onBlockFrames = questionMove.onBlockFrames
    if (onBlockFrames === null) {
      continue
    }
    const punishWindow = Math.abs(onBlockFrames)
    const choices = buildChoices(answerMoves, punishWindow, rng)
    if (!choices) {
      continue
    }

    return {
      selfSlug: self.slug,
      opponentSlug: opponent.slug,
      opponentName: characterDisplayName(opponent.slug),
      moveId: questionMove.id,
      moveName: numpadMoveLabel(questionMove),
      moveInput: questionMove.input,
      moveCategory: questionMove.category,
      moveNotes: questionMove.notes,
      onBlockFrames,
      punishWindow,
      choices,
      correctMoveIds: answerMoves
        .filter((move) => isBestReturnPunish(move, answerMoves, punishWindow))
        .map((move) => move.id),
      punishGroups: groupPunishMoves(answerMoves, punishWindow),
    }
  }

  return null
}

export function judgePunishChoice(question: PunishQuizQuestion, choice: PunishQuizChoice): {
  correct: boolean
  verdict: string
} {
  const correct = question.correctMoveIds.includes(choice.moveId)
  const timing = `${choice.startupFrames}F vs ${formatSignedFrames(question.onBlockFrames)}`
  if (choice.punishes && correct) {
    return { correct: true, verdict: `${timing} → 確定！` }
  }
  if (choice.punishes) {
    return { correct: false, verdict: `${timing} → 確定はするがリターンが低い` }
  }
  return { correct: false, verdict: `${timing} → ガードされる` }
}

export function normalizePunishQuizPersist(raw: unknown): PunishQuizPersist {
  const fallback = defaultPunishQuizPersist()
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return fallback
  }
  const value = raw as Partial<PunishQuizPersist>
  const difficulty = PUNISH_DIFFICULTY_OPTIONS.some((option) => option.id === value.difficulty)
    ? (value.difficulty as PunishDifficulty)
    : 'all'
  const opponentMode = value.opponentMode === 'specific' ? 'specific' : 'random'

  return {
    highScore: toCount(value.highScore),
    currentStreak: toCount(value.currentStreak),
    totalAnswered: toCount(value.totalAnswered),
    totalCorrect: toCount(value.totalCorrect),
    mistakes: Array.isArray(value.mistakes) ? value.mistakes.filter(isMistake) : [],
    opponentMode,
    opponentSlug: typeof value.opponentSlug === 'string' ? value.opponentSlug : '',
    difficulty,
  }
}

function toCount(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0
}

function isMistake(value: unknown): value is PunishQuizMistake {
  if (!value || typeof value !== 'object') {
    return false
  }
  const mistake = value as Partial<PunishQuizMistake>
  return (
    typeof mistake.opponentSlug === 'string' &&
    typeof mistake.moveId === 'string' &&
    typeof mistake.moveName === 'string' &&
    typeof mistake.selfSlug === 'string' &&
    typeof mistake.count === 'number' &&
    typeof mistake.lastAt === 'string'
  )
}

export function recordPunishMistake(
  mistakes: PunishQuizMistake[],
  next: Omit<PunishQuizMistake, 'count' | 'lastAt'> & { lastAt: string },
): PunishQuizMistake[] {
  const index = mistakes.findIndex(
    (item) => item.moveId === next.moveId && item.selfSlug === next.selfSlug,
  )
  if (index < 0) {
    return [{ ...next, count: 1 }, ...mistakes].slice(0, 40)
  }
  const current = mistakes[index] as PunishQuizMistake
  const updated: PunishQuizMistake = {
    ...current,
    count: current.count + 1,
    lastAt: next.lastAt,
    moveName: next.moveName,
    opponentSlug: next.opponentSlug,
  }
  return [updated, ...mistakes.filter((_, itemIndex) => itemIndex !== index)].slice(0, 40)
}

export function accuracyPercent(totalCorrect: number, totalAnswered: number): number {
  if (totalAnswered <= 0) {
    return 0
  }
  return Math.round((totalCorrect / totalAnswered) * 100)
}
