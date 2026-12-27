<script setup lang="ts">
import { computed } from 'vue'
import { formatComboNotation } from '@/lib/comboNotation'
import { useCharacterStore } from '@/stores/characterStore'
import type { ComboTreeNode } from '@/types'

const props = defineProps<{
  item: ComboTreeNode
  depth: number
  isLast: boolean
}>()

const characterStore = useCharacterStore()
const displayNotation = computed(() =>
  formatComboNotation(props.item.node.notation, characterStore.selectedCharacter?.moves ?? []),
)
</script>

<template>
  <div>
    <div class="flex items-start gap-2 py-0.5">
      <span class="w-5 shrink-0 text-[var(--muted)]">
        <template v-if="depth === 0">●</template>
        <template v-else>{{ isLast ? '└' : '├' }}</template>
      </span>
      <div class="min-w-0 flex-1">
        <div class="flex flex-wrap items-center gap-1.5">
          <span v-if="item.node.label" class="rounded bg-[var(--panel-2)] px-1.5 py-0.5 text-[10px] text-[var(--accent)]">
            {{ item.node.label }}
          </span>
          <span class="break-all text-[var(--text)]">{{ displayNotation }}</span>
          <span
            v-for="condition in item.node.conditions"
            :key="condition"
            class="rounded-full border border-[var(--line)] px-1.5 text-[10px] text-[var(--accent-2)]"
          >
            {{ condition }}
          </span>
        </div>
        <p v-if="item.node.notes" class="text-[11px] text-[var(--muted)]">{{ item.node.notes }}</p>
      </div>
    </div>
    <div v-if="item.children.length" class="ml-3 border-l border-[var(--line)] pl-2">
      <ComboTreeItem
        v-for="(child, index) in item.children"
        :key="child.node.id"
        :item="child"
        :depth="depth + 1"
        :is-last="index === item.children.length - 1"
      />
    </div>
  </div>
</template>
