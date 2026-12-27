import { describe, expect, it } from 'vitest'
import { parseComboNotation, serializeComboChips } from '@/lib/comboChips'
import { makeMove } from './helpers'

const moves = [
  makeMove({ name: 'しゃがみ中P（アンダートーチ）', category: '通常技' }),
  makeMove({ name: 'しゃがみ中K（ミルキーウェイ）', category: '通常技' }),
  makeMove({ name: 'しゃがみ強P（ステラーリング）', category: '通常技' }),
  makeMove({ name: 'キャンセルドライブラッシュ', category: '共通システム' }),
  makeMove({ name: 'パリィドライブラッシュ', category: '共通システム' }),
  makeMove({ name: '中 スパイラルアロー', category: '必殺技' }),
]

describe('combo chips', () => {
  it('parses legacy notation into unified chips', () => {
    expect(parseComboNotation('しゃがみ中K > CR > しゃがみ強P > 中 スパイラルアロー', moves)).toEqual([
      '屈中K',
      'CR',
      '屈強P',
      '中 スパイラルアロー',
    ])
    expect(parseComboNotation('キャンセルドライブラッシュ ＞ 屈中P', moves)).toEqual(['CR', '屈中P'])
  })

  it('serializes chips with a stable separator', () => {
    expect(serializeComboChips(['屈中K', 'CR', '屈強P', '中アロー'])).toBe('屈中K > CR > 屈強P > 中アロー')
  })

  it('keeps unknown legacy tokens so old notes still display', () => {
    expect(parseComboNotation('画面端セットプレイへ', moves)).toEqual(['画面端セットプレイへ'])
  })

  it('maps legacy special names that include extra strength prefixes', () => {
    const withFlare = [...moves, makeMove({ name: 'サンフレア(Lv1)', category: '必殺技' })]
    expect(parseComboNotation('強 サンフレア(Lv1)', withFlare)).toEqual(['サンフレア(Lv1)'])
  })
})
