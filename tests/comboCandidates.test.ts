import { describe, expect, it } from 'vitest'
import { buildCandidateGroups, followCandidates, starterCandidates } from '@/lib/comboCandidates'
import { makeMove } from './helpers'

const moves = [
  makeMove({
    name: 'しゃがみ中P（アンダートーチ）',
    category: '通常技',
    startup: '7',
    startupFrames: 7,
    onHit: '6',
    onHitFrames: 6,
    cancel: 'C',
  }),
  makeMove({
    name: '立ち弱P（ライトタッチ）',
    category: '通常技',
    startup: '4',
    startupFrames: 4,
    onHit: '5',
    onHitFrames: 5,
    cancel: 'C',
    notes: '連打キャンセル対応',
  }),
  makeMove({
    name: '立ち強P（ステラーウェーブ）',
    category: '通常技',
    startup: '12',
    startupFrames: 12,
    onHit: '3',
    onHitFrames: 3,
  }),
  makeMove({
    name: 'ジャンプ強K（サテライトアーク）',
    category: '通常技',
    input: '（ジャンプ中に）強',
    startup: '12',
    startupFrames: 12,
  }),
  makeMove({
    name: 'グロータッチ（1段目）',
    category: '特殊技',
    startup: '9',
    startupFrames: 9,
    onHit: '4',
    onHitFrames: 4,
  }),
  makeMove({
    name: 'グロータッチ（2段目）',
    category: '特殊技',
    startup: '20',
    startupFrames: 20,
  }),
  makeMove({
    name: 'ヘイローステップ',
    category: '特殊技',
    startup: '17',
    startupFrames: 17,
    notes: '※ソーラーフレア(OD版を含む)でキャンセル可能',
  }),
  makeMove({
    name: 'ソーラーフレア(Lv1)',
    category: '必殺技',
    startup: '22',
    startupFrames: 22,
  }),
  makeMove({
    name: '弱 サンライズ',
    category: '必殺技',
    startup: '8',
    startupFrames: 8,
  }),
  makeMove({
    name: 'SA3 コズミックレイ',
    category: 'スーパーアーツ',
    startup: '20',
    startupFrames: 20,
    cancel: null,
  }),
  makeMove({
    name: 'SA1 サンシャイン(Lv1)',
    category: 'スーパーアーツ',
    startup: '11',
    startupFrames: 11,
  }),
  makeMove({
    name: 'ドライブインパクト（トゥインクルキック）',
    category: '共通システム',
    startup: '26',
    startupFrames: 26,
  }),
]

describe('combo candidates', () => {
  it('shows starter categories from frame data', () => {
    const chips = starterCandidates(moves).map((item) => item.chip)
    expect(chips).toContain('屈中P')
    expect(chips).toContain('J強K')
    expect(chips).toContain('DI')
    expect(chips).toContain('DR')
    expect(chips).not.toContain('弱 サンライズ')
  })

  it('links normals whose startup fits the hit advantage', () => {
    const chips = followCandidates(moves, ['屈中P'], 'normal')
    expect(chips.some((item) => item.chip === '立弱P' && item.reason === 'リンク')).toBe(true)
    expect(chips.some((item) => item.chip === '立強P' && item.reason === 'リンク')).toBe(false)
    expect(chips.some((item) => item.chip === '弱 サンライズ' && item.reason === 'キャンセル')).toBe(true)
    expect(chips.some((item) => item.chip === 'CR' && item.reason === 'キャンセル')).toBe(true)
    expect(chips.some((item) => item.chip === 'SA3 コズミックレイ' && item.reason === 'キャンセル')).toBe(true)
  })

  it('adds counter and punish bonuses', () => {
    const counter = followCandidates(moves, ['立弱P'], 'counter')
    const punish = followCandidates(moves, ['立弱P'], 'punish')
    expect(counter.some((item) => item.chip === '屈中P' && item.reason === 'リンク')).toBe(true)
    expect(punish.some((item) => item.chip === 'グロータッチ（1段目）' && item.reason === 'リンク')).toBe(true)
  })

  it('treats the normal after CR as +4F and offers target combo follow-ups', () => {
    const afterRush = followCandidates(moves, ['CR'], 'normal')
    expect(afterRush.every((item) => item.reason === 'CR')).toBe(true)
    expect(afterRush.some((item) => item.chip === '屈中P')).toBe(true)

    const boosted = followCandidates(moves, ['CR', '屈中P'], 'normal')
    expect(boosted.some((item) => item.chip === 'グロータッチ（1段目）' && item.reason === 'リンク')).toBe(true)

    const tc = followCandidates(moves, ['グロータッチ（1段目）'], 'normal')
    expect(tc.some((item) => item.chip === 'グロータッチ（2段目）' && item.reason === '派生')).toBe(true)
  })

  it('reads cancel notes and chain cancels from frame text', () => {
    const notes = followCandidates(moves, ['ヘイローステップ'], 'normal')
    expect(notes.some((item) => item.chip === 'ソーラーフレア(Lv1)' && item.reason === '派生')).toBe(true)

    const chain = followCandidates(moves, ['立弱P'], 'normal')
    expect(chain.some((item) => item.chip === '立弱P')).toBe(true)
  })

  it('can fall back to every move', () => {
    const groups = buildCandidateGroups({
      moves,
      notation: '屈中P',
      hitState: 'normal',
      mode: 'all',
    })
    const chips = groups.flatMap((group) => group.items.map((item) => item.chip))
    expect(chips).toContain('弱 サンライズ')
    expect(chips).toContain('J強K')
  })
})
