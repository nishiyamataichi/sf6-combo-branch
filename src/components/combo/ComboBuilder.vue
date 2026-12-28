<script setup lang="ts">
import { computed, ref } from 'vue'
import { buildCandidateGroups, type CandidateMode, type HitState } from '@/lib/comboCandidates'
import { parseComboNotation, serializeComboChips } from '@/lib/comboChips'
import { chipStrengthMap } from '@/lib/moveStrength'
import { moveForDisplayChip, numpadChipLabel } from '@/lib/numpadNotation'
import type { Move } from '@/types'
import ComboRoute from './ComboRoute.vue'

const props = defineProps<{
  notation: string
  moves: Move[]
  previousNotation?: string
}>()

const emit = defineEmits<{
  'update:notation': [value: string]
}>()

const hitState = ref<HitState>('normal')
const mode = ref<CandidateMode>('links')
const query = ref('')

const chips = computed(() => parseComboNotation(props.notation, props.moves))
const groups = computed(() =>
  buildCandidateGroups({
    moves: props.moves,
    notation: props.notation,
    previousNotation: props.previousNotation,
    hitState: hitState.value,
    mode: mode.value,
    query: mode.value === 'all' ? query.value : '',
  }),
)

const strengths = computed(() =>
  chipStrengthMap(
    groups.value.flatMap((group) => group.items.map((item) => item.chip)),
    props.moves,
  ),
)

const displayLabels = computed(() => {
  const labels = new Map<string, string>()
  for (const group of groups.value) {
    for (const item of group.items) {
      labels.set(item.chip, numpadChipLabel(item.chip, props.moves))
    }
  }
  return labels
})

const duplicateLabels = computed(() => {
  const counts = new Map<string, number>()
  for (const label of displayLabels.value.values()) {
    counts.set(label, (counts.get(label) ?? 0) + 1)
  }
  return new Set([...counts].filter(([, count]) => count > 1).map(([label]) => label))
})

function originalName(chip: string): string | undefined {
  const move = moveForDisplayChip(chip, props.moves)
  if (!move || move.category === '通常技') {
    return undefined
  }
  return move.name !== numpadChipLabel(chip, props.moves) ? move.name : undefined
}

function setChips(next: string[]): void {
  emit('update:notation', serializeComboChips(next))
}

function addChip(chip: string): void {
  setChips([...chips.value, chip])
}

function undoChip(): void {
  setChips(chips.value.slice(0, -1))
}

function clearChips(): void {
  setChips([])
}
</script>

<template>
  <div class="space-y-3 rounded-2xl border border-[var(--line)] bg-[#0d1528] p-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <p class="text-xs text-[var(--muted)]">コンボルート</p>
      <div class="flex flex-wrap gap-1">
        <button type="button" class="rounded-lg border border-[var(--line)] px-2 py-1 text-[11px]" :disabled="!chips.length" @click="undoChip">
          1つ戻す
        </button>
        <button type="button" class="rounded-lg border border-[var(--line)] px-2 py-1 text-[11px]" :disabled="!chips.length" @click="undoChip">
          末尾削除
        </button>
        <button type="button" class="rounded-lg border border-[var(--line)] px-2 py-1 text-[11px]" :disabled="!chips.length" @click="clearChips">
          クリア
        </button>
      </div>
    </div>

    <div class="min-h-10 rounded-xl border border-[var(--line)] bg-[var(--panel)] px-2 py-2">
      <ComboRoute v-if="chips.length" :notation="serializeComboChips(chips)" :moves="moves" />
      <p v-else class="text-xs text-[var(--muted)]">下の候補から技を選んでルートを組みます</p>
    </div>

    <div class="flex flex-wrap gap-1">
      <button
        v-for="item in [
          { id: 'normal', label: '通常ヒット' },
          { id: 'counter', label: 'カウンター +2F' },
          { id: 'punish', label: 'パニカン +4F' },
        ]"
        :key="item.id"
        type="button"
        class="rounded-full border px-2 py-1 text-[11px]"
        :class="hitState === item.id ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--line)]'"
        @click="hitState = item.id as HitState"
      >
        {{ item.label }}
      </button>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        class="rounded-full border px-3 py-1 text-[11px]"
        :class="mode === 'links' ? 'border-[var(--accent-2)] text-[var(--accent-2)]' : 'border-[var(--line)]'"
        @click="mode = 'links'"
      >
        繋がる候補のみ
      </button>
      <button
        type="button"
        class="rounded-full border px-3 py-1 text-[11px]"
        :class="mode === 'all' ? 'border-[var(--accent-2)] text-[var(--accent-2)]' : 'border-[var(--line)]'"
        @click="mode = 'all'"
      >
        全技表示
      </button>
    </div>

    <input
      v-if="mode === 'all'"
      v-model="query"
      placeholder="全技表示の絞り込み"
      class="w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-sm"
    />

    <div v-if="groups.length" class="space-y-2">
      <div v-for="group in groups" :key="group.category">
        <p class="mb-1 text-[11px] text-[var(--muted)]">{{ group.category }}</p>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="item in group.items"
            :key="`${group.category}-${item.chip}-${item.reason}`"
            type="button"
            class="candidate-button rounded-lg border border-[var(--line)] bg-[var(--panel)] px-2 py-1 text-left"
            :data-strength="strengths[item.chip] ?? undefined"
            :title="originalName(item.chip)"
            @click="addChip(item.chip)"
          >
            <span class="candidate-label block text-xs font-medium text-[var(--text)]">{{ displayLabels.get(item.chip) ?? item.chip }}</span>
            <span
              v-if="duplicateLabels.has(displayLabels.get(item.chip) ?? item.chip) && originalName(item.chip)"
              class="block text-[10px] text-[var(--muted)]"
            >{{ originalName(item.chip) }}</span>
            <span class="block text-[10px] text-[var(--muted)]">
              {{ item.reason }}
              <template v-if="item.startup"> / 発生 {{ item.startup }}</template>
            </span>
          </button>
        </div>
      </div>
    </div>
    <p v-else class="text-xs text-[var(--muted)]">繋がる候補がありません。全技表示に切り替えてください。</p>
  </div>
</template>

<style scoped>
.candidate-button[data-strength='light'] {
  --strength-color: #60a5fa;
  --strength-bg: rgba(59, 130, 246, 0.16);
}
.candidate-button[data-strength='medium'] {
  --strength-color: #facc15;
  --strength-bg: rgba(250, 204, 21, 0.14);
}
.candidate-button[data-strength='heavy'] {
  --strength-color: #f87171;
  --strength-bg: rgba(239, 68, 68, 0.16);
}
.candidate-button[data-strength] {
  border-color: var(--strength-color);
  background-color: var(--strength-bg);
}
.candidate-button[data-strength] .candidate-label {
  color: var(--strength-color);
}
.candidate-button[data-strength]:hover,
.candidate-button[data-strength]:focus-visible {
  box-shadow: inset 0 0 0 1px var(--strength-color);
}
</style>
