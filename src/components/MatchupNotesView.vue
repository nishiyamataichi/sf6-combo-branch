<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Pencil, Trash2 } from 'lucide-vue-next'
import { findMoveForNote } from '@/lib/matchupNotes'
import { moveMatchesNumpadQuery, numpadMoveLabel, numpadNotationText } from '@/lib/numpadNotation'
import { useCharacterStore } from '@/stores/characterStore'
import { useMatchupNoteStore } from '@/stores/matchupNoteStore'
import type { MatchupNote, MatchupNoteCategory } from '@/types'

const characterStore = useCharacterStore()
const noteStore = useMatchupNoteStore()

const category = ref<MatchupNoteCategory>('メモ')
const title = ref('')
const body = ref('')
const moveQuery = ref('')

const moveSuggestions = computed(() => {
  const moves = characterStore.selectedCharacter?.moves ?? []
  const q = moveQuery.value.trim().toLowerCase()
  if (!q) {
    return []
  }
  return moves.filter((move) => moveMatchesNumpadQuery(move, q) || (move.input ?? '').toLowerCase().includes(q)).slice(0, 8)
})

const canSave = computed(() => Boolean(title.value.trim() && body.value.trim()))

watch(
  () => noteStore.editingNote,
  (note) => {
    if (!note) {
      return
    }
    category.value = note.category
    title.value = note.title
    body.value = note.body
    moveQuery.value = ''
  },
)

watch(
  () => characterStore.selectedSlug,
  () => {
    resetForm()
  },
)

function resetForm(): void {
  category.value = 'メモ'
  title.value = ''
  body.value = ''
  moveQuery.value = ''
}

function save(): void {
  const saved = noteStore.saveNote({
    category: category.value,
    title: title.value,
    body: body.value,
  })
  if (saved) {
    resetForm()
  }
}

function edit(note: MatchupNote): void {
  noteStore.startEdit(note.id)
}

function cancelEdit(): void {
  noteStore.cancelEdit()
  resetForm()
}

function linkedMove(note: MatchupNote) {
  return findMoveForNote(characterStore.selectedCharacter?.moves ?? [], note.title)
}

function displayFrame(value: string | null | undefined): string {
  return value ?? '—'
}
</script>

<template>
  <section class="space-y-4">
    <div>
      <p class="text-xs text-[var(--muted)]">対策ノート</p>
      <h2 class="text-xl font-semibold">{{ characterStore.selectedCharacterName }} の対策</h2>
      <p class="text-sm text-[var(--muted)]">試合の合間に、相手キャラへの対策をカードで残せます。</p>
    </div>

    <form class="space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4" @submit.prevent="save">
      <p class="text-sm text-[var(--muted)]">{{ noteStore.editingId ? 'メモを編集' : 'メモを追加' }}</p>
      <div class="flex flex-wrap gap-2">
        <button
          v-for="chip in noteStore.categories"
          :key="chip"
          type="button"
          class="rounded-full border px-3 py-1.5 text-xs whitespace-nowrap"
          :class="category === chip ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--line)]'"
          @click="category = chip"
        >
          {{ chip }}
        </button>
      </div>
      <input
        v-model="title"
        placeholder="タイトル / 技名"
        class="w-full rounded-xl border border-[var(--line)] bg-[#0d1528] px-3 py-2"
      />
      <input
        v-model="moveQuery"
        placeholder="フレーム表から技名を探す"
        class="w-full rounded-xl border border-[var(--line)] bg-[#0d1528] px-3 py-2"
      />
      <div v-if="moveSuggestions.length" class="flex flex-wrap gap-2">
        <button
          v-for="move in moveSuggestions"
          :key="move.id"
          type="button"
          class="rounded-lg border border-[var(--line)] px-2 py-1 text-xs"
          @click="title = move.name; moveQuery = ''"
        >
          {{ numpadMoveLabel(move) }}
        </button>
      </div>
      <textarea
        v-model="body"
        rows="4"
        placeholder="対策メモ。確定反撃、見てから対応、距離感など"
        class="w-full rounded-xl border border-[var(--line)] bg-[#0d1528] px-3 py-2"
      />
      <div class="flex gap-2">
        <button
          type="submit"
          class="flex-1 rounded-xl bg-[var(--accent)] py-2 font-medium text-[#1a1404] disabled:opacity-40"
          :disabled="!canSave"
        >
          保存
        </button>
        <button
          v-if="noteStore.editingId"
          type="button"
          class="rounded-xl border border-[var(--line)] px-4 py-2 text-sm"
          @click="cancelEdit"
        >
          キャンセル
        </button>
      </div>
    </form>

    <div class="space-y-2">
      <input
        v-model="noteStore.searchQuery"
        placeholder="メモを検索"
        class="w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2"
      />
      <div class="flex items-center justify-between gap-2">
        <p class="text-xs text-[var(--muted)]">カテゴリで絞り込み</p>
        <button
          v-if="noteStore.categoryFilter !== 'all' || noteStore.searchQuery"
          type="button"
          class="text-xs text-[var(--accent-2)]"
          @click="noteStore.clearFilters()"
        >
          クリア
        </button>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="rounded-full border px-3 py-1.5 text-xs whitespace-nowrap"
          :class="noteStore.categoryFilter === 'all' ? 'border-[var(--accent-2)] text-[var(--accent-2)]' : 'border-[var(--line)]'"
          @click="noteStore.setCategoryFilter('all')"
        >
          すべて
        </button>
        <button
          v-for="chip in noteStore.categories"
          :key="chip"
          type="button"
          class="rounded-full border px-3 py-1.5 text-xs whitespace-nowrap"
          :class="noteStore.categoryFilter === chip ? 'border-[var(--accent-2)] text-[var(--accent-2)]' : 'border-[var(--line)]'"
          @click="noteStore.setCategoryFilter(chip)"
        >
          {{ chip }}
        </button>
      </div>
    </div>

    <div v-if="noteStore.visibleNotes.length" class="grid gap-3 lg:grid-cols-2">
      <article
        v-for="note in noteStore.visibleNotes"
        :key="note.id"
        class="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="text-[11px] text-[var(--accent)]">{{ note.category }}</p>
            <h3 class="truncate text-base font-semibold">{{ numpadNotationText(note.title, characterStore.selectedCharacter?.moves ?? []) }}</h3>
          </div>
          <div class="flex shrink-0 gap-1">
            <button
              type="button"
              class="rounded-lg border border-[var(--line)] p-2 text-[var(--muted)]"
              aria-label="対策メモを編集"
              @click="edit(note)"
            >
              <Pencil class="h-4 w-4" />
            </button>
            <button
              type="button"
              class="rounded-lg border border-[var(--line)] p-2 text-[var(--bad)]"
              aria-label="対策メモを削除"
              @click="noteStore.deleteNote(note.id)"
            >
              <Trash2 class="h-4 w-4" />
            </button>
          </div>
        </div>
        <p class="mt-2 whitespace-pre-wrap text-sm">{{ note.body }}</p>
        <p v-if="linkedMove(note)" class="mt-2 text-xs text-[var(--muted)]">
          フレーム: 発生 {{ displayFrame(linkedMove(note)?.startup) }} /
          ヒット {{ displayFrame(linkedMove(note)?.onHit) }} /
          ガード {{ displayFrame(linkedMove(note)?.onBlock) }}
        </p>
      </article>
    </div>
    <div
      v-else-if="!noteStore.characterNotes.length"
      class="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--panel)] px-4 py-10 text-center text-sm text-[var(--muted)]"
    >
      まだ対策メモがありません。カテゴリを選んで、タイトルとメモを書いて保存してください。保存内容はこの端末の localStorage に残ります。
    </div>
    <div
      v-else
      class="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--panel)] px-4 py-10 text-center text-sm text-[var(--muted)]"
    >
      この条件に合うメモがありません。検索語かカテゴリを外してください。
    </div>
  </section>
</template>
