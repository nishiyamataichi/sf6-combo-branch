<script setup lang="ts">
import { Plus } from 'lucide-vue-next'
import { useCharacterStore } from '@/stores/characterStore'
import { useComboStore } from '@/stores/comboStore'
import ComboEditorModal from './ComboEditorModal.vue'
import ComboGroupCard from './ComboGroupCard.vue'
import ConditionChips from './ConditionChips.vue'

const characterStore = useCharacterStore()
const comboStore = useComboStore()
</script>

<template>
  <section class="space-y-4">
    <div class="flex items-end justify-between gap-3">
      <div>
        <p class="text-xs text-[var(--muted)]">選択中</p>
        <h2 class="text-xl font-semibold">{{ characterStore.selectedCharacterName }} の分岐</h2>
      </div>
      <button
        type="button"
        class="inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-3 py-2 text-sm font-medium text-[#1a1404]"
        @click="comboStore.openCreate()"
      >
        <Plus class="h-4 w-4" />
        追加
      </button>
    </div>

    <ConditionChips
      :chips="comboStore.conditionChips"
      :selected="comboStore.selectedConditions"
      @toggle="comboStore.toggleCondition"
      @clear="comboStore.clearConditions"
    />

    <div v-if="comboStore.visibleGroups.length" class="grid gap-3 lg:grid-cols-2">
      <ComboGroupCard
        v-for="group in comboStore.visibleGroups"
        :key="group.id"
        :group="group"
      />
    </div>
    <div
      v-else
      class="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--panel)] px-4 py-10 text-center text-sm text-[var(--muted)]"
    >
      この条件に合うコンボがありません。追加するか、条件チップを外してください。
    </div>

    <ComboEditorModal v-if="comboStore.editorOpen" />
  </section>
</template>
