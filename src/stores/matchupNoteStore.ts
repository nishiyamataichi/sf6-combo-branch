import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import {
  MATCHUP_NOTES_STORAGE_KEY,
  filterMatchupNotes,
  normalizeMatchupNotes,
  notesForCharacter,
} from '@/lib/matchupNotes'
import { createId, nowIso, readStorage, writeStorage } from '@/lib/storage'
import {
  MATCHUP_NOTE_CATEGORIES,
  type MatchupNote,
  type MatchupNoteCategory,
  type MatchupNotesByCharacter,
} from '@/types'
import { useCharacterStore } from './characterStore'

export const useMatchupNoteStore = defineStore('matchupNotes', () => {
  const characterStore = useCharacterStore()
  const notesByCharacter = ref<MatchupNotesByCharacter>(
    normalizeMatchupNotes(readStorage<unknown>(MATCHUP_NOTES_STORAGE_KEY, {})),
  )
  const categoryFilter = ref<MatchupNoteCategory | 'all'>('all')
  const searchQuery = ref('')
  const editingId = ref<string | null>(null)

  const characterNotes = computed(() => notesForCharacter(notesByCharacter.value, characterStore.selectedSlug))

  const visibleNotes = computed(() =>
    filterMatchupNotes(characterNotes.value, {
      category: categoryFilter.value,
      query: searchQuery.value,
    }),
  )

  const editingNote = computed(() => characterNotes.value.find((note) => note.id === editingId.value) ?? null)

  function persist(): void {
    writeStorage(MATCHUP_NOTES_STORAGE_KEY, notesByCharacter.value)
  }

  function setCategoryFilter(category: MatchupNoteCategory | 'all'): void {
    categoryFilter.value = category
  }

  function clearFilters(): void {
    categoryFilter.value = 'all'
    searchQuery.value = ''
  }

  function startEdit(id: string): void {
    editingId.value = id
  }

  function cancelEdit(): void {
    editingId.value = null
  }

  function saveNote(input: { category: MatchupNoteCategory; title: string; body: string }): MatchupNote | null {
    const slug = characterStore.selectedSlug
    const title = input.title.trim()
    const body = input.body.trim()
    if (!slug || !title || !body) {
      return null
    }

    const current = [...(notesByCharacter.value[slug] ?? [])]
    const now = nowIso()
    let saved: MatchupNote

    if (editingId.value) {
      const index = current.findIndex((note) => note.id === editingId.value)
      if (index < 0) {
        editingId.value = null
        return null
      }
      saved = {
        ...current[index],
        category: input.category,
        title,
        body,
        updatedAt: now,
      }
      current[index] = saved
    } else {
      saved = {
        id: createId('note'),
        characterSlug: slug,
        category: input.category,
        title,
        body,
        createdAt: now,
        updatedAt: now,
      }
      current.unshift(saved)
    }

    notesByCharacter.value = {
      ...notesByCharacter.value,
      [slug]: current,
    }
    persist()
    editingId.value = null
    return saved
  }

  function deleteNote(id: string): void {
    const slug = characterStore.selectedSlug
    const current = notesByCharacter.value[slug] ?? []
    notesByCharacter.value = {
      ...notesByCharacter.value,
      [slug]: current.filter((note) => note.id !== id),
    }
    if (editingId.value === id) {
      editingId.value = null
    }
    persist()
  }

  watch(
    () => characterStore.selectedSlug,
    () => {
      clearFilters()
      editingId.value = null
    },
  )

  return {
    categories: MATCHUP_NOTE_CATEGORIES,
    notesByCharacter,
    characterNotes,
    visibleNotes,
    categoryFilter,
    searchQuery,
    editingId,
    editingNote,
    setCategoryFilter,
    clearFilters,
    startEdit,
    cancelEdit,
    saveNote,
    deleteNote,
  }
})
