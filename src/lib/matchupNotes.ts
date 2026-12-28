import { findMoveByNumpadLabel } from '@/lib/numpadNotation'
import { MATCHUP_NOTE_CATEGORIES, type MatchupNote, type MatchupNoteCategory, type MatchupNotesByCharacter, type Move } from '@/types'

export const MATCHUP_NOTES_STORAGE_KEY = 'sf6_matchup_notes_v1'

export function isMatchupNoteCategory(value: string): value is MatchupNoteCategory {
  return (MATCHUP_NOTE_CATEGORIES as readonly string[]).includes(value)
}

function isMatchupNote(value: unknown): value is MatchupNote {
  if (!value || typeof value !== 'object') {
    return false
  }
  const note = value as Partial<MatchupNote>
  return (
    typeof note.id === 'string' &&
    typeof note.characterSlug === 'string' &&
    typeof note.category === 'string' &&
    isMatchupNoteCategory(note.category) &&
    typeof note.title === 'string' &&
    typeof note.body === 'string' &&
    typeof note.createdAt === 'string' &&
    typeof note.updatedAt === 'string'
  )
}

export function normalizeMatchupNotes(raw: unknown): MatchupNotesByCharacter {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {}
  }

  const result: MatchupNotesByCharacter = {}
  for (const [slug, notes] of Object.entries(raw as Record<string, unknown>)) {
    if (!slug || !Array.isArray(notes)) {
      continue
    }
    result[slug] = notes.filter(isMatchupNote).map((note) => ({
      ...note,
      characterSlug: slug,
    }))
  }
  return result
}

export function notesForCharacter(store: MatchupNotesByCharacter, slug: string): MatchupNote[] {
  return [...(store[slug] ?? [])].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export function filterMatchupNotes(
  notes: MatchupNote[],
  options: { category: MatchupNoteCategory | 'all'; query: string },
): MatchupNote[] {
  const needle = options.query.trim().toLowerCase()
  return notes.filter((note) => {
    if (options.category !== 'all' && note.category !== options.category) {
      return false
    }
    if (!needle) {
      return true
    }
    return [note.title, note.body, note.category].join(' ').toLowerCase().includes(needle)
  })
}

export function findMoveForNote(moves: Move[], title: string): Move | null {
  const needle = title.trim()
  if (!needle) {
    return null
  }
  return moves.find((move) => move.name === needle) ?? findMoveByNumpadLabel(needle, moves)
}
