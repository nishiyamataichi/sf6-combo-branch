import { describe, expect, it } from 'vitest'
import {
  MATCHUP_NOTES_STORAGE_KEY,
  filterMatchupNotes,
  findMoveForNote,
  normalizeMatchupNotes,
  notesForCharacter,
} from '@/lib/matchupNotes'
import type { MatchupNote } from '@/types'
import { makeMove } from './helpers'

function note(overrides: Partial<MatchupNote> & Pick<MatchupNote, 'id' | 'title'>): MatchupNote {
  return {
    characterSlug: 'ingrid',
    category: 'メモ',
    body: '本文',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('matchup notes helpers', () => {
  it('uses a dedicated storage key', () => {
    expect(MATCHUP_NOTES_STORAGE_KEY).toBe('sf6_matchup_notes_v1')
  })

  it('keeps notes keyed by character slug and drops invalid records', () => {
    const normalized = normalizeMatchupNotes({
      ingrid: [
        note({ id: 'a', title: '大ゴス' }),
        { id: 'broken' },
      ],
      ryu: 'nope',
    })

    expect(normalized.ingrid).toHaveLength(1)
    expect(normalized.ingrid[0]?.characterSlug).toBe('ingrid')
    expect(normalized.ryu).toBeUndefined()
  })

  it('filters by category and keyword', () => {
    const notes = [
      note({ id: '1', title: '大ゴスパン', body: '-8なので屈中P', category: '確定反撃', updatedAt: '2026-01-02T00:00:00.000Z' }),
      note({ id: '2', title: '弾抜け', body: '様子見', category: '飛び道具', updatedAt: '2026-01-03T00:00:00.000Z' }),
    ]

    expect(notesForCharacter({ ingrid: notes }, 'ingrid').map((item) => item.id)).toEqual(['2', '1'])
    expect(filterMatchupNotes(notes, { category: '確定反撃', query: '' }).map((item) => item.id)).toEqual(['1'])
    expect(filterMatchupNotes(notes, { category: 'all', query: '屈中P' }).map((item) => item.id)).toEqual(['1'])
  })

  it('finds a frame-table move from the note title', () => {
    const moves = [makeMove({ name: '立ち強P（ステラーウェーブ）', category: '通常技', onBlock: '-5', onBlockFrames: -5 })]
    expect(findMoveForNote(moves, '立ち強P（ステラーウェーブ）')?.onBlock).toBe('-5')
    expect(findMoveForNote(moves, '存在しない技')).toBeNull()
  })
})
