import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { characterDisplayName } from '@/constants/characterNames'
import { loadCharacters } from '@/data/loadCharacters'
import { numpadMoveLabel } from '@/lib/numpadNotation'
import { readStorage, writeStorage } from '@/lib/storage'
import type { AppView, Character, Move } from '@/types'

const STORAGE_KEY = 'sf6combo.character'

interface CharacterPersist {
  selectedSlug: string | null
  view: AppView
}

export const useCharacterStore = defineStore('character', () => {
  const characters = ref<Character[]>(loadCharacters())
  const persisted = readStorage<CharacterPersist>(STORAGE_KEY, {
    selectedSlug: null,
    view: 'combos',
  })

  const selectedSlug = ref<string>(
    persisted.selectedSlug && characters.value.some((c) => c.slug === persisted.selectedSlug)
      ? persisted.selectedSlug
      : (characters.value[0]?.slug ?? ''),
  )
  const views: AppView[] = ['combos', 'frames', 'setups', 'oki', 'notes', 'aliases', 'quiz']
  const view = ref<AppView>(views.includes(persisted.view) ? persisted.view : 'combos')
  const categoryFilter = ref<string>('all')
  const searchQuery = ref('')
  const punishAdvantage = ref(0)
  const selectedMoveId = ref<string | null>(null)

  const selectedCharacter = computed(() =>
    characters.value.find((character) => character.slug === selectedSlug.value) ?? null,
  )

  const selectedCharacterName = computed(() =>
    selectedCharacter.value ? characterDisplayName(selectedCharacter.value.slug) : '',
  )

  const categories = computed(() => selectedCharacter.value?.categories ?? [])

  const filteredMoves = computed(() => {
    const character = selectedCharacter.value
    if (!character) {
      return [] as Move[]
    }

    const query = searchQuery.value.trim().toLowerCase()
    return character.moves.filter((move) => {
      if (categoryFilter.value !== 'all' && move.category !== categoryFilter.value) {
        return false
      }
      if (!query) {
        return true
      }
      const haystack = [
        move.name,
        numpadMoveLabel(move),
        move.input,
        move.notes,
        move.category,
        move.cancel,
        character.slug,
        characterDisplayName(character.slug),
      ]
        .filter((value): value is string => Boolean(value))
        .join(' ')
        .toLowerCase()
      return haystack.includes(query)
    })
  })

  const selectedMove = computed(() => {
    const character = selectedCharacter.value
    if (!character || !selectedMoveId.value) {
      return null
    }
    return character.moves.find((move) => move.id === selectedMoveId.value) ?? null
  })

  function isPunishHighlight(move: Move): boolean {
    if (punishAdvantage.value <= 0 || move.startupFrames === null) {
      return false
    }
    return move.startupFrames <= punishAdvantage.value
  }

  function selectCharacter(slug: string): void {
    if (!characters.value.some((character) => character.slug === slug)) {
      return
    }
    selectedSlug.value = slug
    categoryFilter.value = 'all'
    selectedMoveId.value = null
  }

  function setView(next: AppView): void {
    view.value = next
  }

  watch(
    [selectedSlug, view],
    () => {
      writeStorage(STORAGE_KEY, {
        selectedSlug: selectedSlug.value,
        view: view.value,
      } satisfies CharacterPersist)
    },
    { immediate: true },
  )

  return {
    characters,
    selectedSlug,
    selectedCharacter,
    selectedCharacterName,
    view,
    categoryFilter,
    searchQuery,
    punishAdvantage,
    selectedMoveId,
    selectedMove,
    categories,
    filteredMoves,
    isPunishHighlight,
    selectCharacter,
    setView,
  }
})
