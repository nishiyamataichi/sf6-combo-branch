<script setup lang="ts">
import { computed } from 'vue'
import { parseComboNotation } from '@/lib/comboChips'
import { chipStrengthMap } from '@/lib/moveStrength'
import { moveForDisplayChip, numpadChipLabel } from '@/lib/numpadNotation'
import type { Move } from '@/types'

const props = defineProps<{
  notation: string
  moves: Move[]
}>()

const chips = computed(() => parseComboNotation(props.notation, props.moves))
const strengths = computed(() => chipStrengthMap(chips.value, props.moves))

function originalName(chip: string): string | undefined {
  const move = moveForDisplayChip(chip, props.moves)
  if (move && move.category !== '通常技' && move.name !== numpadChipLabel(chip, props.moves)) {
    return move.name
  }
  return undefined
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-x-1 gap-y-1 text-left">
    <template v-for="(chip, index) in chips" :key="`${chip}-${index}`">
      <span v-if="index > 0" class="text-[var(--muted)]">></span>
      <span
        class="route-chip rounded-md bg-[var(--panel-2)] px-1.5 py-0.5 text-[12px] text-[var(--text)]"
        :data-strength="strengths[chip] ?? undefined"
        :title="originalName(chip)"
      >{{ numpadChipLabel(chip, moves) }}</span>
    </template>
  </div>
</template>

<style scoped>
.route-chip[data-strength='light'] {
  color: #60a5fa;
  background-color: rgba(59, 130, 246, 0.16);
}
.route-chip[data-strength='medium'] {
  color: #facc15;
  background-color: rgba(250, 204, 21, 0.14);
}
.route-chip[data-strength='heavy'] {
  color: #f87171;
  background-color: rgba(239, 68, 68, 0.16);
}
</style>
