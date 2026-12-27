import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { characterDisplayName } from '@/constants/characterNames'
import {
  PUNISH_QUIZ_STORAGE_KEY,
  accuracyPercent,
  charactersWithFrameData,
  defaultPunishQuizPersist,
  generatePunishQuestion,
  judgePunishChoice,
  normalizePunishQuizPersist,
  recordPunishMistake,
  type OpponentMode,
  type PunishDifficulty,
  type PunishQuizChoice,
  type PunishQuizQuestion,
} from '@/lib/punishQuiz'
import { nowIso, readStorage, writeStorage } from '@/lib/storage'
import { useCharacterStore } from './characterStore'

export const usePunishQuizStore = defineStore('punishQuiz', () => {
  const characterStore = useCharacterStore()
  const persisted = normalizePunishQuizPersist(readStorage<unknown>(PUNISH_QUIZ_STORAGE_KEY, defaultPunishQuizPersist()))

  const highScore = ref(persisted.highScore)
  const currentStreak = ref(persisted.currentStreak)
  const totalAnswered = ref(persisted.totalAnswered)
  const totalCorrect = ref(persisted.totalCorrect)
  const mistakes = ref(persisted.mistakes)
  const opponentMode = ref<OpponentMode>(persisted.opponentMode)
  const opponentSlug = ref(persisted.opponentSlug)
  const difficulty = ref<PunishDifficulty>(persisted.difficulty)

  const question = ref<PunishQuizQuestion | null>(null)
  const selectedMoveId = ref<string | null>(null)

  const quizCharacters = computed(() => charactersWithFrameData(characterStore.characters))

  const selectedChoice = computed(() =>
    question.value?.choices.find((choice) => choice.moveId === selectedMoveId.value) ?? null,
  )

  const answered = computed(() => selectedMoveId.value !== null)

  const accuracy = computed(() => accuracyPercent(totalCorrect.value, totalAnswered.value))

  const selfName = computed(() => characterDisplayName(characterStore.selectedSlug))

  function persist(): void {
    writeStorage(PUNISH_QUIZ_STORAGE_KEY, {
      highScore: highScore.value,
      currentStreak: currentStreak.value,
      totalAnswered: totalAnswered.value,
      totalCorrect: totalCorrect.value,
      mistakes: mistakes.value,
      opponentMode: opponentMode.value,
      opponentSlug: opponentSlug.value,
      difficulty: difficulty.value,
    })
  }

  function nextQuestion(): void {
    selectedMoveId.value = null
    question.value = generatePunishQuestion({
      characters: characterStore.characters,
      selfSlug: characterStore.selectedSlug,
      opponentMode: opponentMode.value,
      opponentSlug: opponentSlug.value || characterStore.selectedSlug,
      difficulty: difficulty.value,
    })
  }

  function setOpponentMode(mode: OpponentMode): void {
    opponentMode.value = mode
    if (mode === 'specific' && !opponentSlug.value) {
      opponentSlug.value = quizCharacters.value.find((character) => character.slug !== characterStore.selectedSlug)?.slug
        ?? characterStore.selectedSlug
    }
    nextQuestion()
  }

  function setOpponentSlug(slug: string): void {
    opponentMode.value = 'specific'
    opponentSlug.value = slug
    nextQuestion()
  }

  function setDifficulty(next: PunishDifficulty): void {
    difficulty.value = next
    nextQuestion()
  }

  function answer(choice: PunishQuizChoice): void {
    if (!question.value || selectedMoveId.value) {
      return
    }
    selectedMoveId.value = choice.moveId
    const result = judgePunishChoice(question.value, choice)
    totalAnswered.value += 1
    if (result.correct) {
      totalCorrect.value += 1
      currentStreak.value += 1
      highScore.value = Math.max(highScore.value, currentStreak.value)
    } else {
      currentStreak.value = 0
      mistakes.value = recordPunishMistake(mistakes.value, {
        opponentSlug: question.value.opponentSlug,
        moveId: question.value.moveId,
        moveName: question.value.moveName,
        selfSlug: question.value.selfSlug,
        lastAt: nowIso(),
      })
    }
    persist()
  }

  function resetStats(): void {
    highScore.value = 0
    currentStreak.value = 0
    totalAnswered.value = 0
    totalCorrect.value = 0
    mistakes.value = []
    persist()
  }

  watch(
    [highScore, currentStreak, totalAnswered, totalCorrect, mistakes, opponentMode, opponentSlug, difficulty],
    () => {
      persist()
    },
  )

  watch(
    () => characterStore.selectedSlug,
    () => {
      nextQuestion()
    },
  )

  if (opponentMode.value === 'specific' && !quizCharacters.value.some((character) => character.slug === opponentSlug.value)) {
    opponentMode.value = 'random'
    opponentSlug.value = ''
  }

  nextQuestion()

  return {
    quizCharacters,
    highScore,
    currentStreak,
    totalAnswered,
    totalCorrect,
    mistakes,
    opponentMode,
    opponentSlug,
    difficulty,
    question,
    selectedMoveId,
    selectedChoice,
    answered,
    accuracy,
    selfName,
    nextQuestion,
    setOpponentMode,
    setOpponentSlug,
    setDifficulty,
    answer,
    resetStats,
  }
})
