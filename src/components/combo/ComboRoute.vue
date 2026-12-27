<script setup lang="ts">
import { computed } from 'vue'
import { parseComboNotation } from '@/lib/comboChips'
import type { Move } from '@/types'

const props = defineProps<{
  notation: string
  moves: Move[]
}>()

const chips = computed(() => parseComboNotation(props.notation, props.moves))
</script>

<template>
  <div class="flex flex-wrap items-center gap-x-1 gap-y-1 text-left">
    <template v-for="(chip, index) in chips" :key="`${chip}-${index}`">
      <span v-if="index > 0" class="text-[var(--muted)]">></span>
      <span class="rounded-md bg-[var(--panel-2)] px-1.5 py-0.5 text-[12px] text-[var(--text)]">{{ chip }}</span>
    </template>
  </div>
</template>
