<script setup lang="ts">
import { useComboStore } from '@/stores/comboStore'

const comboStore = useComboStore()
</script>

<template>
  <div class="space-y-2">
    <div class="flex items-center justify-between gap-2">
      <p class="text-xs text-[var(--muted)]">条件チップで絞り込み</p>
      <button
        v-if="comboStore.selectedConditions.length"
        type="button"
        class="text-xs text-[var(--accent-2)]"
        @click="comboStore.clearConditions()"
      >
        クリア
      </button>
    </div>
    <div class="flex gap-2 overflow-x-auto pb-1">
      <button
        v-for="chip in comboStore.conditionChips"
        :key="chip"
        type="button"
        class="rounded-full border px-3 py-1.5 text-xs whitespace-nowrap"
        :class="
          comboStore.selectedConditions.includes(chip)
            ? 'border-[var(--accent-2)] bg-[rgba(125,211,252,0.16)] text-[var(--accent-2)]'
            : 'border-[var(--line)] bg-[var(--panel)] text-[var(--text)]'
        "
        @click="comboStore.toggleCondition(chip)"
      >
        {{ chip }}
      </button>
    </div>
  </div>
</template>
