import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  accuracyPercent,
  buildChoices,
  generatePunishQuestion,
  isBestReturnPunish,
  isPunishableQuestionMove,
  judgePunishChoice,
  listAnswerMoves,
  listQuestionMoves,
  matchesDifficulty,
  normalizePunishQuizPersist,
  pickBestPunish,
  recordPunishMistake,
} from '@/lib/punishQuiz'
import { charactersWithFrameData } from '@/lib/punishQuiz'
import type { Character, Move } from '@/types'
import { makeMove } from './helpers'

function seededRng(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

function frames(move: Partial<Move> & Pick<Move, 'name' | 'category'>, startup: number, extras: Partial<Move> = {}): Move {
  return makeMove({
    ...move,
    startup: String(startup),
    startupFrames: startup,
    damage: extras.damage ?? move.damage ?? '300',
    ...extras,
  })
}

function character(slug: string, moves: Move[]): Character {
  return {
    slug,
    name: slug,
    officialFrameUrl: 'https://example.test',
    sourceFile: `${slug}.md`,
    sourceNote: null,
    categories: ['通常技', '特殊技'],
    moves,
  }
}

const ryuAnswers = [
  frames({ name: '立ち弱P（ジャブ）', category: '通常技' }, 4, { damage: '300' }),
  frames({ name: 'しゃがみ弱P（ジャブ）', category: '通常技' }, 4, { damage: '300' }),
  frames({ name: '立ち弱K（ローキック）', category: '通常技' }, 5, { damage: '300' }),
  frames({ name: '立ち中P（鉤突き）', category: '通常技' }, 6, { damage: '600' }),
  frames({ name: 'しゃがみ中P（ミドル）', category: '通常技' }, 6, { damage: '600' }),
  frames({ name: '立ち中K（ハイキック）', category: '通常技' }, 8, { damage: '700' }),
  frames({ name: 'しゃがみ強P（突き上げアッパー）', category: '通常技' }, 9, { damage: '800' }),
  frames({ name: 'しゃがみ強K（回転足払い）', category: '通常技' }, 9, { damage: '900' }),
  frames({ name: 'ジャンプ強P（ストレート）', category: '通常技', input: '（ジャンプ中に）強' }, 9, { damage: '800' }),
  frames({ name: '上げ突き', category: '特殊技' }, 7, { damage: '800' }),
  frames({ name: '不破三連撃（2段目）', category: '特殊技' }, 5, { damage: '300' }),
]

const kenQuestions = [
  makeMove({
    name: '立ち弱P',
    category: '通常技',
    onBlock: '-2',
    onBlockFrames: -2,
  }),
  makeMove({
    name: 'しゃがみ中K',
    category: '通常技',
    onBlock: '-6',
    onBlockFrames: -6,
    notes: 'キャンセル不可 / 先端当てしやすい',
  }),
  makeMove({
    name: '立ち強K',
    category: '通常技',
    onBlock: '-5',
    onBlockFrames: -5,
  }),
  makeMove({
    name: '龍尾脚',
    category: '必殺技',
    onBlock: '-12',
    onBlockFrames: -12,
  }),
]

describe('matchesDifficulty', () => {
  it('keeps only numeric block disadvantage of -4F or worse', () => {
    expect(matchesDifficulty(-3, 'all')).toBe(false)
    expect(matchesDifficulty(-4, 'all')).toBe(true)
    expect(matchesDifficulty(-5, 'small')).toBe(true)
    expect(matchesDifficulty(-6, 'small')).toBe(false)
    expect(matchesDifficulty(-6, 'medium')).toBe(true)
    expect(matchesDifficulty(-10, 'medium')).toBe(false)
    expect(matchesDifficulty(-10, 'large')).toBe(true)
  })
})

describe('listQuestionMoves / listAnswerMoves', () => {
  it('selects opponent moves by block frames and difficulty', () => {
    const ken = character('ken', kenQuestions)
    expect(listQuestionMoves(ken, 'all').map((move) => move.name)).toEqual([
      'しゃがみ中K',
      '立ち強K',
      '龍尾脚',
    ])
    expect(listQuestionMoves(ken, 'medium').map((move) => move.name)).toEqual(['しゃがみ中K'])
    expect(isPunishableQuestionMove(kenQuestions[0] as Move, 'all')).toBe(false)
  })

  it('uses ground normals and unique attacks, skipping jumps and follow-ups', () => {
    const labels = listAnswerMoves(character('ryu', ryuAnswers)).map((move) => move.name)
    expect(labels).toContain('立ち中P（鉤突き）')
    expect(labels).toContain('上げ突き')
    expect(labels).not.toContain('ジャンプ強P（ストレート）')
    expect(labels).not.toContain('不破三連撃（2段目）')
  })
})

describe('pickBestPunish', () => {
  it('prefers the highest damage punish that still fits the window', () => {
    const answers = listAnswerMoves(character('ryu', ryuAnswers))
    expect(pickBestPunish(answers, 6)?.damage).toBe('600')
    expect(pickBestPunish(answers, 6)?.startupFrames).toBe(6)
    expect(pickBestPunish(answers, 4)?.name).toMatch(/弱P/)
    expect(pickBestPunish(answers, 9)?.name).toBe('しゃがみ強K（回転足払い）')
  })

  it('treats equal max-damage punishes as best return', () => {
    const answers = listAnswerMoves(character('ryu', ryuAnswers))
    const standing = answers.find((move) => move.name.startsWith('立ち中P')) as Move
    const crouching = answers.find((move) => move.name.startsWith('しゃがみ中P')) as Move
    expect(isBestReturnPunish(standing, answers, 6)).toBe(true)
    expect(isBestReturnPunish(crouching, answers, 6)).toBe(true)
    expect(isBestReturnPunish(answers[0] as Move, answers, 6)).toBe(false)
  })
})

describe('buildChoices', () => {
  it('includes one best punish and three unique distractors', () => {
    const answers = listAnswerMoves(character('ryu', ryuAnswers))
    const choices = buildChoices(answers, 6, seededRng(7))
    expect(choices).toHaveLength(4)
    const ids = new Set(choices?.map((choice) => choice.moveId))
    expect(ids.size).toBe(4)
    expect(choices?.some((choice) => choice.punishes && choice.damage === 600)).toBe(true)
    expect(choices?.some((choice) => !choice.punishes)).toBe(true)
  })
})

describe('generatePunishQuestion', () => {
  const characters = [character('ryu', ryuAnswers), character('ken', kenQuestions)]

  it('hides nothing in data but generates a 4-choice punish question', () => {
    const question = generatePunishQuestion({
      characters,
      selfSlug: 'ryu',
      opponentMode: 'specific',
      opponentSlug: 'ken',
      difficulty: 'medium',
      rng: seededRng(3),
    })
    expect(question).not.toBeNull()
    expect(question?.opponentSlug).toBe('ken')
    expect(question?.moveName).toBe('しゃがみ中K')
    expect(question?.onBlockFrames).toBe(-6)
    expect(question?.choices).toHaveLength(4)
    expect(question?.correctMoveIds.length).toBeGreaterThan(0)
    expect(question?.punishGroups.some((group) => group.startup === 6)).toBe(true)
  })

  it('returns null when the opponent has no matching punishable moves', () => {
    expect(
      generatePunishQuestion({
        characters,
        selfSlug: 'ryu',
        opponentMode: 'specific',
        opponentSlug: 'ken',
        difficulty: 'large',
        rng: seededRng(1),
      })?.moveName,
    ).toBe('龍尾脚')

    expect(
      generatePunishQuestion({
        characters: [character('ryu', ryuAnswers), character('ken', [kenQuestions[0] as Move])],
        selfSlug: 'ryu',
        opponentMode: 'specific',
        opponentSlug: 'ken',
        difficulty: 'all',
      }),
    ).toBeNull()
  })
})

describe('judgePunishChoice', () => {
  it('marks best punishes as correct and slow buttons as blocked', () => {
    const question = generatePunishQuestion({
      characters: [character('ryu', ryuAnswers), character('ken', kenQuestions)],
      selfSlug: 'ryu',
      opponentMode: 'specific',
      opponentSlug: 'ken',
      difficulty: 'medium',
      rng: seededRng(3),
    })
    expect(question).not.toBeNull()
    if (!question) {
      return
    }

    const best = question.choices.find((choice) => question.correctMoveIds.includes(choice.moveId))
    const slow = question.choices.find((choice) => !choice.punishes)
    expect(best).toBeTruthy()
    if (best) {
      expect(judgePunishChoice(question, best)).toEqual({
        correct: true,
        verdict: `${best.startupFrames}F vs -6F → 確定！`,
      })
    }
    if (slow) {
      expect(judgePunishChoice(question, slow).correct).toBe(false)
      expect(judgePunishChoice(question, slow).verdict).toContain('ガードされる')
    }
  })
})

describe('persist helpers', () => {
  it('normalizes broken storage and records weak moves', () => {
    expect(normalizePunishQuizPersist(null).highScore).toBe(0)
    expect(normalizePunishQuizPersist({ highScore: 4, difficulty: 'medium' }).difficulty).toBe('medium')
    const mistakes = recordPunishMistake([], {
      opponentSlug: 'ken',
      moveId: 'ken-mk',
      moveName: 'しゃがみ中K',
      selfSlug: 'ryu',
      lastAt: '2026-12-28T00:00:00.000Z',
    })
    expect(mistakes[0]?.count).toBe(1)
    expect(accuracyPercent(3, 4)).toBe(75)
  })
})

describe('generated frame data', () => {
  it('builds a 4-choice question for every character with frame data', () => {
    const dir = join(dirname(fileURLToPath(import.meta.url)), '../src/data/generated')
    const characters = charactersWithFrameData(
      readdirSync(dir)
        .filter((file) => file.endsWith('.json') && file !== 'index.json')
        .map((file) => JSON.parse(readFileSync(join(dir, file), 'utf8')) as Character),
    )
    expect(characters.length).toBe(32)

    for (const self of characters) {
      const question = generatePunishQuestion({
        characters,
        selfSlug: self.slug,
        opponentMode: 'random',
        opponentSlug: '',
        difficulty: 'all',
      })
      expect(question, self.slug).not.toBeNull()
      expect(question?.choices).toHaveLength(4)
      expect(new Set(question?.choices.map((choice) => choice.moveId)).size).toBe(4)
      expect(question?.onBlockFrames).toBeLessThanOrEqual(-4)
    }
  })
})
