<script setup lang="ts">
import { Plus } from 'lucide-vue-next'
import ConditionChips from '@/components/combo/ConditionChips.vue'
import { useCharacterStore } from '@/stores/characterStore'
import { useSetupStore } from '@/stores/setupStore'
import SetupEditorModal from './SetupEditorModal.vue'
import SetupGroupCard from './SetupGroupCard.vue'

const characterStore = useCharacterStore()
const setupStore = useSetupStore()
</script>

<template>
  <section class="space-y-4">
    <div class="flex items-end justify-between gap-3">
      <div>
        <p class="text-xs text-[var(--muted)]">選択中</p>
        <h2 class="text-xl font-semibold">{{ characterStore.selectedCharacterName }} のセットアップ</h2>
      </div>
      <button
        type="button"
        class="inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-3 py-2 text-sm font-medium text-[#1a1404]"
        @click="setupStore.openCreate()"
      >
        <Plus class="h-4 w-4" />
        追加
      </button>
    </div>

    <ConditionChips
      :chips="setupStore.conditionChips"
      :selected="setupStore.selectedConditions"
      @toggle="setupStore.toggleCondition"
      @clear="setupStore.clearConditions"
    />

    <div v-if="setupStore.visibleGroups.length" class="grid gap-3 lg:grid-cols-2">
      <SetupGroupCard
        v-for="group in setupStore.visibleGroups"
        :key="group.id"
        :group="group"
      />
    </div>
    <div
      v-else
      class="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--panel)] px-4 py-10 text-center text-sm text-[var(--muted)]"
    >
      この条件に合うセットアップがありません。追加するか、条件チップを外してください。
    </div>

    <SetupEditorModal v-if="setupStore.editorOpen" />
  </section>
</template>
