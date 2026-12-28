<script setup lang="ts">
import { computed } from 'vue'
import { characterDisplayName } from '@/constants/characterNames'
import {
  PUNISH_DIFFICULTY_OPTIONS,
  excerptNotes,
  formatPunishGroups,
  formatSignedFrames,
  judgePunishChoice,
} from '@/lib/punishQuiz'
import { numpadMoveLabel, numpadNotationText } from '@/lib/numpadNotation'
import type { PunishQuizMistake } from '@/lib/punishQuiz'
import { useCharacterStore } from '@/stores/characterStore'
import { usePunishQuizStore } from '@/stores/punishQuizStore'

const characterStore = useCharacterStore()
const quizStore = usePunishQuizStore()

const question = computed(() => quizStore.question)
const notesExcerpt = computed(() => excerptNotes(question.value?.moveNotes ?? null))
const punishList = computed(() => formatPunishGroups(question.value?.punishGroups ?? []))
const judgement = computed(() => {
  if (!question.value || !quizStore.selectedChoice) {
    return null
  }
  return judgePunishChoice(question.value, quizStore.selectedChoice)
})

function mistakeMoveName(mistake: PunishQuizMistake): string {
  const moves = characterStore.characters.find((character) => character.slug === mistake.opponentSlug)?.moves ?? []
  const move = moves.find((item) => item.id === mistake.moveId) ?? moves.find((item) => item.name === mistake.moveName)
  return move ? numpadMoveLabel(move) : numpadNotationText(mistake.moveName, moves)
}

function choiceClass(moveId: string): string {
  const current = question.value
  if (!current || !quizStore.answered) {
    return 'border-[var(--line)] bg-[var(--panel)]'
  }
  const isCorrect = current.correctMoveIds.includes(moveId)
  const isSelected = quizStore.selectedMoveId === moveId
  if (isCorrect) {
    return 'border-[var(--good)] bg-[rgba(74,222,128,0.12)]'
  }
  if (isSelected) {
    return 'border-[var(--bad)] bg-[rgba(251,113,133,0.12)]'
  }
  return 'border-[var(--line)] bg-[var(--panel)] opacity-70'
}
</script>

<template>
  <section class="space-y-3">
    <div>
      <p class="text-xs text-[var(--muted)]">ミニゲーム</p>
      <h2 class="text-xl font-semibold">確反クイズ</h2>
      <p class="hidden text-sm text-[var(--muted)] sm:block">
        相手の技をガードしたあと、{{ quizStore.selfName }} でいちばんリターンが高い確定反撃を選びます。
      </p>
    </div>

    <div class="space-y-2 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-3">
      <div class="grid grid-cols-2 gap-2">
        <label class="block space-y-1 text-sm">
          <span class="text-[var(--muted)]">自キャラ（確反を返す側）</span>
          <select
            class="w-full rounded-xl border border-[var(--line)] bg-[#0d1528] px-3 py-2"
            :value="characterStore.selectedSlug"
            @change="characterStore.selectCharacter(($event.target as HTMLSelectElement).value)"
          >
            <option v-for="character in quizStore.quizCharacters" :key="character.slug" :value="character.slug">
              {{ characterDisplayName(character.slug) }}
            </option>
          </select>
        </label>
        <label class="block space-y-1 text-sm">
          <span class="text-[var(--muted)]">相手キャラ（問題に出す側）</span>
          <select
            class="w-full rounded-xl border border-[var(--line)] bg-[#0d1528] px-3 py-2"
            :value="quizStore.opponentMode === 'random' ? 'random' : quizStore.opponentSlug"
            @change="
              ($event.target as HTMLSelectElement).value === 'random'
                ? quizStore.setOpponentMode('random')
                : quizStore.setOpponentSlug(($event.target as HTMLSelectElement).value)
            "
          >
            <option value="random">全キャラランダム</option>
            <option v-for="character in quizStore.quizCharacters" :key="character.slug" :value="character.slug">
              {{ characterDisplayName(character.slug) }}
            </option>
          </select>
        </label>
      </div>

      <div>
        <p class="mb-1.5 text-sm text-[var(--muted)]">難易度フィルタ</p>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="option in PUNISH_DIFFICULTY_OPTIONS"
            :key="option.id"
            type="button"
            class="rounded-full border px-3 py-1.5 text-xs whitespace-nowrap"
            :class="quizStore.difficulty === option.id ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--line)]'"
            @click="quizStore.setDifficulty(option.id)"
          >
            {{ option.label }}
          </button>
        </div>
      </div>
    </div>

    <article v-if="question" class="space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-3">
      <div>
        <p class="text-xs text-[var(--accent-2)]">{{ question.opponentName }} の技をガード</p>
        <h3 class="mt-1 text-xl font-semibold leading-tight sm:text-2xl">{{ question.moveName }}</h3>
        <p class="mt-1 text-sm text-[var(--muted)]">
          {{ question.moveCategory }}
          <template v-if="question.moveInput"> / {{ question.moveInput }}</template>
        </p>
        <p v-if="quizStore.answered" class="mt-2 text-sm text-[var(--punish)]">
          ガード硬直差 {{ formatSignedFrames(question.onBlockFrames) }}
        </p>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <button
          v-for="choice in question.choices"
          :key="choice.moveId"
          type="button"
          class="min-h-16 rounded-2xl border px-3 py-3 text-center text-lg font-semibold sm:min-h-20 sm:py-4"
          :class="choiceClass(choice.moveId)"
          :disabled="quizStore.answered"
          @click="quizStore.answer(choice)"
        >
          <span class="block">{{ choice.label }}</span>
          <span v-if="quizStore.answered" class="mt-1 block text-xs font-normal text-[var(--muted)]">
            発生 {{ choice.startupFrames }}F
          </span>
        </button>
      </div>

      <div v-if="judgement" class="space-y-3">
        <p class="text-lg font-semibold" :class="judgement.correct ? 'text-[var(--good)]' : 'text-[var(--bad)]'">
          {{ judgement.correct ? '正解！' : '不正解…' }}
        </p>
        <div class="space-y-2 rounded-2xl border border-[var(--line)] bg-[#0d1528] p-3 text-sm">
          <p>
            {{ question.opponentName }} {{ question.moveName }} のガード硬直差は
            <span class="text-[var(--bad)]">{{ formatSignedFrames(question.onBlockFrames) }}</span>
            です。
          </p>
          <p v-if="notesExcerpt" class="text-[var(--muted)]">備考: {{ notesExcerpt }}</p>
          <p>選んだ技: {{ quizStore.selectedChoice?.label }} / {{ judgement.verdict }}</p>
          <p>他にも確定する主な技: {{ punishList }}</p>
        </div>
        <button
          type="button"
          class="w-full rounded-xl bg-[var(--accent)] py-3 font-medium text-[#1a1404]"
          @click="quizStore.nextQuestion()"
        >
          次の問題へ
        </button>
        <p class="text-center text-xs text-[var(--muted)]">
          連続正解 {{ quizStore.currentStreak }} / 正答率 {{ quizStore.accuracy }}%
          （{{ quizStore.totalCorrect }} / {{ quizStore.totalAnswered }}）
        </p>
      </div>
    </article>

    <div
      v-else
      class="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--panel)] px-4 py-10 text-center text-sm text-[var(--muted)]"
    >
      この条件で出せる確反問題がありません。相手キャラか難易度を変えてください。
    </div>

    <div class="grid grid-cols-3 gap-2 text-center">
      <div class="rounded-2xl border border-[var(--line)] bg-[var(--panel)] px-2 py-2">
        <p class="text-[11px] text-[var(--muted)]">連続正解</p>
        <p class="text-lg font-semibold text-[var(--accent)]">{{ quizStore.currentStreak }}</p>
      </div>
      <div class="rounded-2xl border border-[var(--line)] bg-[var(--panel)] px-2 py-2">
        <p class="text-[11px] text-[var(--muted)]">ハイスコア</p>
        <p class="text-lg font-semibold">{{ quizStore.highScore }}</p>
      </div>
      <div class="rounded-2xl border border-[var(--line)] bg-[var(--panel)] px-2 py-2">
        <p class="text-[11px] text-[var(--muted)]">正答率</p>
        <p class="text-lg font-semibold">{{ quizStore.accuracy }}%</p>
      </div>
    </div>

    <div class="space-y-2 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-3">
      <div class="flex items-center justify-between gap-2">
        <p class="text-sm font-medium">苦手問題</p>
        <button
          v-if="quizStore.totalAnswered || quizStore.mistakes.length"
          type="button"
          class="text-xs text-[var(--accent-2)]"
          @click="quizStore.resetStats()"
        >
          記録をリセット
        </button>
      </div>
      <p v-if="!quizStore.mistakes.length" class="text-sm text-[var(--muted)]">
        間違えた技はここに残ります。保存先はこの端末の localStorage です。
      </p>
      <ul v-else class="space-y-2">
        <li
          v-for="mistake in quizStore.mistakes.slice(0, 8)"
          :key="`${mistake.selfSlug}-${mistake.moveId}`"
          class="flex items-start justify-between gap-3 text-sm"
        >
          <span>
            {{ characterDisplayName(mistake.opponentSlug) }} / {{ mistakeMoveName(mistake) }}
            <span class="block text-[11px] text-[var(--muted)]">自キャラ {{ characterDisplayName(mistake.selfSlug) }}</span>
          </span>
          <span class="shrink-0 text-[var(--bad)]">{{ mistake.count }}回</span>
        </li>
      </ul>
    </div>
  </section>
</template>
