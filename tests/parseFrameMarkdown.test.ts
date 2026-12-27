import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { formatComboMoveName } from '@/lib/comboNotation'
import { emptyToNull, parseFrameMarkdown, parseIntegerFrame } from '@/lib/parseFrameMarkdown'
import { characterDisplayName } from '@/constants/characterNames'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const frameDataDir = path.join(rootDir, 'frameData')

const TABLE_HEADER =
  '| 技名 | 入力/分類 | 発生 | 持続 | 硬直 | ヒット硬直差 | ガード硬直差 | キャンセル | ダメージ | コンボ補正値 | Dゲージ増加(ヒット) | Dゲージ減少(ガード) | Dゲージ減少(PC) | SAゲージ増加 | 属性 | 備考 |'
const TABLE_SEP =
  '| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |'

describe('emptyToNull / parseIntegerFrame', () => {
  it('treats blank and dash as null', () => {
    expect(emptyToNull('')).toBeNull()
    expect(emptyToNull('  ')).toBeNull()
    expect(emptyToNull('-')).toBeNull()
    expect(emptyToNull('－')).toBeNull()
    expect(emptyToNull('4')).toBe('4')
  })

  it('parses only pure integers and does not guess other cells', () => {
    expect(parseIntegerFrame('4')).toBe(4)
    expect(parseIntegerFrame('-3')).toBe(-3)
    expect(parseIntegerFrame('+5')).toBe(5)
    expect(parseIntegerFrame(null)).toBeNull()
    expect(parseIntegerFrame('D')).toBeNull()
    expect(parseIntegerFrame('着地後3')).toBeNull()
    expect(parseIntegerFrame('5-6')).toBeNull()
    expect(parseIntegerFrame('全体 46')).toBeNull()
  })
})

describe('parseFrameMarkdown', () => {
  it('keeps official names, converts dashes to null, and uses the source URL', () => {
    const markdown = [
      '# a.k.i（フレームデータ）',
      '',
      '- 出典: カプコン公式フレーム表（`https://www.streetfighter.com/6/ja-jp/character/aki/frame`）',
      '- 備考: 空欄は原文通り `-`（未記載）としています。',
      '',
      '## 通常技',
      '',
      TABLE_HEADER,
      TABLE_SEP,
      '| 立ち弱P（蛇突） | 弱 | 5 | 5-6 | 7 | 4 | -1 | C | 300 | 始動補正20% | 250 | -500 | -2000 | 300 | 上 | 連打キャンセル対応 |',
      '| ジャンプ強K（騰空双蹴蛇） | （ジャンプ中に）強 | 8 | 8-15 | 着地後3 | - | - | - | 800 | - | 2000 | -4000 | -5000 | 1000 | 中 | - |',
      '| 途中で切れた行 | 弱 | 5',
      '',
    ].join('\n')

    const { character, warnings } = parseFrameMarkdown(markdown, 'a.k.i.md')

    expect(character.slug).toBe('a.k.i')
    expect(character.name).toBe('A.K.I.')
    expect(character.officialFrameUrl).toBe('https://www.streetfighter.com/6/ja-jp/character/aki/frame')
    expect(character.moves).toHaveLength(2)
    expect(character.moves[0]?.name).toBe('立ち弱P（蛇突）')
    expect(character.moves[0]?.startupFrames).toBe(5)
    expect(character.moves[0]?.onHitFrames).toBe(4)
    expect(character.moves[0]?.onBlockFrames).toBe(-1)
    expect(character.moves[1]?.onHit).toBeNull()
    expect(character.moves[1]?.onBlock).toBeNull()
    expect(character.moves[1]?.onHitFrames).toBeNull()
    expect(character.moves[1]?.notes).toBeNull()
    expect(warnings.some((warning) => warning.message.includes('途中で切れた表行'))).toBe(true)
  })

  it('parses every frameData markdown file without inventing frame numbers', async () => {
    const files = (await readdir(frameDataDir)).filter((file) => file.toLowerCase().endsWith('.md')).sort()
    expect(files.length).toBe(32)

    for (const file of files) {
      const markdown = await readFile(path.join(frameDataDir, file), 'utf8')
      const { character } = parseFrameMarkdown(markdown, file)
      const slug = file.replace(/\.md$/i, '')

      expect(character.slug).toBe(slug)
      expect(character.name).toBe(characterDisplayName(slug))
      expect(character.officialFrameUrl).toMatch(
        /^https:\/\/www\.streetfighter\.com\/6\/ja-jp\/character\/[a-z0-9._-]+\/frame$/,
      )
      expect(character.moves.length).toBeGreaterThan(0)

      for (const move of character.moves) {
        expect(move.name.length).toBeGreaterThan(0)
        if (move.startup !== null && !/^[+-]?\d+$/.test(move.startup)) {
          expect(move.startupFrames).toBeNull()
        }
        if (move.onHit !== null && !/^[+-]?\d+$/.test(move.onHit)) {
          expect(move.onHitFrames).toBeNull()
        }
        if (move.onBlock !== null && !/^[+-]?\d+$/.test(move.onBlock)) {
          expect(move.onBlockFrames).toBeNull()
        }
        if (move.category === '通常技') {
          expect(formatComboMoveName(move.name, move.category)).not.toBe(move.name)
        }
      }
    }
  })

  it('skips truncated rows in alex.md and ingrid.md', async () => {
    for (const file of ['alex.md', 'ingrid.md']) {
      const markdown = await readFile(path.join(frameDataDir, file), 'utf8')
      const { warnings } = parseFrameMarkdown(markdown, file)
      expect(warnings.some((warning) => warning.message.includes('途中で切れた表行'))).toBe(true)
    }
  })
})
