import { describe, expect, it } from 'vitest'
import { loadCharacters } from '@/data/loadCharacters'
import { buildCandidateGroups } from '@/lib/comboCandidates'
import { comboChipLabel, parseComboNotation } from '@/lib/comboChips'
import { chipStrength } from '@/lib/moveStrength'
import { numpadChipLabel, numpadMoveLabel, numpadNotationText } from '@/lib/numpadNotation'
import { makeMove } from './helpers'

const characters = loadCharacters()

function movesOf(slug: string) {
  const character = characters.find((item) => item.slug === slug)
  if (!character) {
    throw new Error(`Missing character: ${slug}`)
  }
  return character.moves
}

function label(slug: string, name: string): string {
  const move = movesOf(slug).find((item) => item.name === name)
  if (!move) {
    throw new Error(`Missing move: ${slug} / ${name}`)
  }
  return numpadMoveLabel(move)
}

describe('numpad notation', () => {
  it('converts normal moves to numpad notation', () => {
    expect(numpadMoveLabel(makeMove({ name: '立ち弱P', category: '通常技' }))).toBe('弱P')
    expect(numpadMoveLabel(makeMove({ name: 'しゃがみ中K', category: '通常技' }))).toBe('2中K')
    expect(numpadMoveLabel(makeMove({ name: 'ジャンプ強P', category: '通常技' }))).toBe('J強P')
    expect(numpadMoveLabel(makeMove({ name: '垂直ジャンプ強K', category: '通常技' }))).toBe('8J強K')
    expect(numpadNotationText('立弱P > 屈中K > 引き強P')).toBe('弱P > 2中K > 4強P')
    expect(numpadNotationText('5弱P > 5強PTC > 2中K')).toBe('弱P > 強PTC > 2中K')
  })

  it('shows directional unique moves as inputs and keeps motion-input names', () => {
    expect(label('ryu', '鎖骨割り')).toBe('6中P')
    expect(label('ryu', '上げ突き')).toBe('4強P')
    expect(label('ingrid', 'サンブライト')).toBe('6中P')
    expect(label('chun-li', '行雲流水')).toBe('行雲流水')
    expect(label('deejay', 'マラカスビート')).toBe('マラカスビート')
  })

  it('labels every target combo stage with its first move and TC', () => {
    expect(label('ingrid', 'グロータッチ（1段目）')).toBe('4中KTC')
    expect(label('ingrid', 'グロータッチ（2段目）')).toBe('4中KTC')
    expect(label('ryu', '上段二連撃')).toBe('強PTC')
    const ingrid = movesOf('ingrid')
    expect(chipStrength('グロータッチ（2段目）', ingrid)).toBe('medium')
    expect(parseComboNotation('グロータッチ（1段目） > グロータッチ（2段目）', ingrid)).toEqual([
      'グロータッチ（1段目）',
      'グロータッチ（2段目）',
    ])
  })

  it('preserves longer special move names in free text', () => {
    const ryu = movesOf('ryu')
    expect(numpadNotationText('立弱P > 鎖骨割り > 弱 竜巻旋風脚', ryu)).toBe('弱P > 6中P > 弱 竜巻旋風脚')
    expect(numpadNotationText('旋風脚', ryu)).toBe('6強K')
  })

  it('resolves manually entered numpad notation and finds matching candidates', () => {
    const ryu = movesOf('ryu')
    expect(parseComboNotation('2中K > 6中P > CR', ryu)).toEqual(['屈中K', '鎖骨割り', 'CR'])
    expect(parseComboNotation('弱P > 5中K > 強PTC > 5強PTC', ryu)).toEqual([
      '立弱P',
      '立中K',
      '上段二連撃',
      '上段二連撃',
    ])
    const groups = buildCandidateGroups({ moves: ryu, notation: '', mode: 'all', query: '６中P' })
    expect(groups.flatMap((group) => group.items.map((item) => item.chip))).toContain('鎖骨割り')
  })

  it('displays every saved move without legacy standing or crouching notation', () => {
    for (const character of characters) {
      for (const move of character.moves) {
        const chip = comboChipLabel(move)
        const displayed = numpadChipLabel(chip, character.moves)
        expect(displayed, `${character.slug}: ${move.name}`).not.toMatch(/(?:立ち|立|しゃがみ|屈)[弱中強][PK]/)
        expect(parseComboNotation(chip, character.moves), `${character.slug}: ${move.name}`).toEqual([chip])
      }
    }
  })
})
