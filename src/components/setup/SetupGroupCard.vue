<script setup lang="ts">
import { computed } from 'vue'
import { Pencil, Trash2 } from 'lucide-vue-next'
import ComboTree from '@/components/combo/ComboTree.vue'
import { branchCopy, type BranchKind } from '@/lib/branchBoard'
import { formatComboNotation } from '@/lib/comboNotation'
import { useCharacterStore } from '@/stores/characterStore'
import { useOkiStore } from '@/stores/okiStore'
import { useSetupStore } from '@/stores/setupStore'
import type { ComboGroup } from '@/types'

const props = defineProps<{
  group: ComboGroup
  kind: BranchKind
}>()

const characterStore = useCharacterStore()
const setupStore = useSetupStore()
const okiStore = useOkiStore()
const branchStore = computed(() => (props.kind === 'oki' ? okiStore : setupStore))
const copy = computed(() => branchCopy(props.kind))
const moves = computed(() => characterStore.selectedCharacter?.moves ?? [])

function displaySetupText(text: string): string {
  return formatComboNotation(text, moves.value)
}

function onDelete(): void {
  if (confirm(`「${props.group.title}」を削除しますか？`)) {
    branchStore.value.deleteGroup(props.group.id)
  }
}
</script>

<template>
  <article class="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 shadow-[0_10px_30px_rgba(0,0,0,0.18)]">
    <div class="mb-3 flex items-start justify-between gap-3">
      <div class="min-w-0">
        <h2 class="text-base font-semibold">{{ displaySetupText(group.title) }}</h2>
        <p class="text-sm text-[var(--muted)]">起点: {{ displaySetupText(group.starter) }}</p>
        <p v-if="group.situation" class="text-xs text-[var(--accent-2)]">{{ group.situation }}</p>
      </div>
      <div class="flex shrink-0 gap-1">
        <button
          type="button"
          class="rounded-lg border border-[var(--line)] p-2 text-[var(--muted)]"
          :aria-label="copy.editAria"
          @click="branchStore.openEdit(group.id)"
        >
          <Pencil class="h-4 w-4" />
        </button>
        <button
          type="button"
          class="rounded-lg border border-[var(--line)] p-2 text-[var(--bad)]"
          :aria-label="copy.deleteAria"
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
      :nodes="branchStore.nodesForGroup(group.id)"
      :selected-conditions="branchStore.selectedConditions"
    />

    <p v-if="group.notes" class="mt-3 text-xs text-[var(--muted)]">{{ group.notes }}</p>
  </article>
</template>
