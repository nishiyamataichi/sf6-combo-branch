<script setup lang="ts">
import { computed } from 'vue'
import { buildComboTree, filterTree } from '@/lib/comboTree'
import type { ComboNode, ComboTreeNode } from '@/types'
import ComboTreeItem from './ComboTreeItem.vue'

const props = defineProps<{
  nodes: ComboNode[]
  selectedConditions: string[]
}>()

const tree = computed(() => filterTree(buildComboTree(props.nodes), props.selectedConditions))

function isLast(list: ComboTreeNode[], index: number): boolean {
  return index === list.length - 1
}
</script>

<template>
  <div class="font-mono text-[13px] leading-6">
    <ComboTreeItem
      v-for="(item, index) in tree"
      :key="item.node.id"
      :item="item"
      :depth="0"
      :is-last="isLast(tree, index)"
    />
  </div>
</template>
