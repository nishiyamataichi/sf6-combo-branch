<script setup lang="ts">
import { computed } from 'vue'
import { Pencil, Trash2 } from 'lucide-vue-next'
import { formatComboNotation } from '@/lib/comboNotation'
import { useCharacterStore } from '@/stores/characterStore'
import { useComboStore } from '@/stores/comboStore'
import type { ComboGroup } from '@/types'
import ComboTree from './ComboTree.vue'

const props = defineProps<{
  group: ComboGroup
}>()

const characterStore = useCharacterStore()
const comboStore = useComboStore()
const moves = computed(() => characterStore.selectedCharacter?.moves ?? [])

function displayComboText(text: string): string {
  return formatComboNotation(text, moves.value)
}

const visibleSetups = computed(() => {
  const setups = comboStore.setupsForGroup(props.group.id)
  const selected = comboStore.selectedConditions
  if (selected.length === 0) {
    return setups
  }
  return setups.filter(
    (setup) => setup.conditions.length === 0 || selected.some((condition) => setup.conditions.includes(condition)),
  )
})

function onDelete(): void {
  if (confirm(`「${props.group.title}」を削除しますか？`)) {
    comboStore.deleteGroup(props.group.id)
  }
}
</script>

<template>
  <article class="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 shadow-[0_10px_30px_rgba(0,0,0,0.18)]">
    <div class="mb-3 flex items-start justify-between gap-3">
      <div class="min-w-0">
        <h2 class="text-base font-semibold">{{ displayComboText(group.title) }}</h2>
        <p class="text-sm text-[var(--muted)]">始動: {{ displayComboText(group.starter) }}</p>
        <p v-if="group.situation" class="text-xs text-[var(--accent-2)]">{{ group.situation }}</p>
      </div>
      <div class="flex shrink-0 gap-1">
        <button
          type="button"
          class="rounded-lg border border-[var(--line)] p-2 text-[var(--muted)]"
          aria-label="コンボを編集"
          @click="comboStore.openEdit(group.id)"
        >
          <Pencil class="h-4 w-4" />
        </button>
        <button
          type="button"
          class="rounded-lg border border-[var(--line)] p-2 text-[var(--bad)]"
          aria-label="コンボを削除"
          @click="onDelete"
        >
          <Trash2 class="h-4 w-4" />
        </button>
      </div>
    </div>

    <div class="mb-3 flex flex-wrap gap-1.5">
      <span
        v-for="tag in group.tags"
        :key="tag"
        class="rounded-full bg-[var(--panel-2)] px-2 py-0.5 text-[11px] text-[var(--muted)]"
      >
        {{ tag }}
      </span>
    </div>

    <ComboTree
      :nodes="comboStore.nodesForGroup(group.id)"
      :selected-conditions="comboStore.selectedConditions"
    />

    <div v-if="visibleSetups.length" class="mt-3 space-y-2 border-t border-[var(--line)] pt-3">
      <p class="text-xs tracking-wide text-[var(--muted)]">セットプレイ</p>
      <div
        v-for="setup in visibleSetups"
        :key="setup.id"
        class="rounded-xl bg-[var(--panel-2)] px-3 py-2"
      >
        <p class="text-sm font-medium">{{ setup.title }}</p>
        <p class="font-mono text-xs text-[var(--accent)]">{{ displayComboText(setup.notation) }}</p>
        <p v-if="setup.notes" class="text-xs text-[var(--muted)]">{{ setup.notes }}</p>
      </div>
    </div>

    <p v-if="group.notes" class="mt-3 text-xs text-[var(--muted)]">{{ group.notes }}</p>
  </article>
</template>
