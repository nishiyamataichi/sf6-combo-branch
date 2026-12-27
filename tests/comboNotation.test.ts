import { describe, expect, it } from 'vitest'
import {
  formatComboMove,
  formatComboMoveName,
  formatComboNotation,
  moveMatchesComboQuery,
} from '@/lib/comboNotation'
import { makeMove } from './helpers'

describe('formatComboMoveName', () => {
  it.each([
    ['立ち強P（ヘビィーパンチ）', '通常技', '立強P'],
    ['しゃがみ中P（アンダートーチ）', '通常技', '屈中P'],
    ['ジャンプ強K（シューティングスター）', '通常技', 'J強K'],
    ['垂直ジャンプ強K（鶴翼脚）', '通常技', '垂直J強K'],
    ['立ち強P（フェイスクラッシャー）（ホールド）', '通常技', '立強P（ホールド）'],
    ['[チェーンコンボ]立ち弱P（首甲殺）', '通常技', '[CC]立弱P'],
    ['[連打版]立ち弱P（ブレーンチョップ）', '通常技', '[連打]立弱P'],
  ])('%s -> %s', (name, category, expected) => {
    expect(formatComboMoveName(name, category)).toBe(expected)
  })

  it('leaves specials, supers, and throws unchanged', () => {
    expect(formatComboMoveName('弱 サンライズ', '必殺技')).toBe('弱 サンライズ')
    expect(formatComboMoveName('SA3 コズミックレイ', 'スーパーアーツ')).toBe('SA3 コズミックレイ')
    expect(formatComboMoveName('ストレンジナックル', '通常投げ')).toBe('ストレンジナックル')
    expect(formatComboMoveName('強 スパイラルアロー（ホールド）', '必殺技')).toBe('強 スパイラルアロー（ホールド）')
  })
})

describe('formatComboNotation', () => {
  const moves = [
    makeMove({ name: 'しゃがみ中P（アンダートーチ）', category: '通常技' }),
    makeMove({ name: '立ち中P（スタートーチ）', category: '通常技' }),
    makeMove({ name: '垂直ジャンプ強K（横圧殺）', category: '通常技' }),
    makeMove({ name: 'ジャンプ強K（サテライトアーク）', category: '通常技' }),
    makeMove({ name: '弱 サンライズ', category: '必殺技' }),
  ]

  it('replaces official names and abbreviated stance text', () => {
    expect(formatComboNotation('しゃがみ中P（アンダートーチ）', moves)).toBe('屈中P')
    expect(formatComboNotation('しゃがみ中P始動', moves)).toBe('屈中P始動')
    expect(formatComboNotation('CR > しゃがみ中P > 立ち中P > 強 サンフレア(Lv1)', moves)).toBe(
      'CR > 屈中P > 立中P > 強 サンフレア(Lv1)',
    )
    expect(formatComboNotation('垂直ジャンプ強K > ジャンプ強K', moves)).toBe('垂直J強K > J強K')
  })

  it('keeps special move names in combo text', () => {
    expect(formatComboNotation('弱 サンライズ', moves)).toBe('弱 サンライズ')
  })
})

describe('moveMatchesComboQuery', () => {
  const crouchMedium = makeMove({ name: 'しゃがみ中K（ミルキーウェイ）', category: '通常技' })
  const sunrise = makeMove({ name: '弱 サンライズ', category: '必殺技' })

  it('matches short names, original names, and unique names', () => {
    expect(moveMatchesComboQuery(crouchMedium, '屈中K')).toBe(true)
    expect(moveMatchesComboQuery(crouchMedium, 'しゃがみ中K')).toBe(true)
    expect(moveMatchesComboQuery(crouchMedium, 'ミルキーウェイ')).toBe(true)
    expect(moveMatchesComboQuery(crouchMedium, '立強P')).toBe(false)
  })

  it('still matches specials by official name', () => {
    expect(formatComboMove(sunrise)).toBe('弱 サンライズ')
    expect(moveMatchesComboQuery(sunrise, 'サンライズ')).toBe(true)
    expect(moveMatchesComboQuery(sunrise, '屈中P')).toBe(false)
  })
})
