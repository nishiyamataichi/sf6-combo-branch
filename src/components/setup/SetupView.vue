<script setup lang="ts">
import { computed } from 'vue'
import { Plus } from 'lucide-vue-next'
import ConditionChips from '@/components/combo/ConditionChips.vue'
import { branchCopy, type BranchKind } from '@/lib/branchBoard'
import { useCharacterStore } from '@/stores/characterStore'
import { useOkiStore } from '@/stores/okiStore'
import { useSetupStore } from '@/stores/setupStore'
import SetupEditorModal from './SetupEditorModal.vue'
import SetupGroupCard from './SetupGroupCard.vue'

const props = defineProps<{
  kind: BranchKind
}>()

const characterStore = useCharacterStore()
const setupStore = useSetupStore()
const okiStore = useOkiStore()
const branchStore = computed(() => (props.kind === 'oki' ? okiStore : setupStore))
const copy = computed(() => branchCopy(props.kind))
</script>

<template>
  <section class="space-y-4">
    <div class="flex items-end justify-between gap-3">
      <div>
        <p class="text-xs text-[var(--muted)]">選択中</p>
        <h2 class="text-xl font-semibold">{{ characterStore.selectedCharacterName }} {{ copy.headingSuffix }}</h2>
      </div>
      <button
        type="button"
        class="inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-3 py-2 text-sm font-medium text-[#1a1404]"
        @click="branchStore.openCreate()"
      >
        <Plus class="h-4 w-4" />
        追加
      </button>
    </div>

    <ConditionChips
      :chips="branchStore.conditionChips"
      :selected="branchStore.selectedConditions"
      @toggle="branchStore.toggleCondition"
      @clear="branchStore.clearConditions"
    />

    <div v-if="branchStore.visibleGroups.length" class="grid gap-3 lg:grid-cols-2">
      <SetupGroupCard
        v-for="group in branchStore.visibleGroups"
        :key="group.id"
        :group="group"
        :kind="kind"
      />
    </div>
    <div
      v-else
      class="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--panel)] px-4 py-10 text-center text-sm text-[var(--muted)]"
    >
      {{ copy.empty }}
    </div>

    <SetupEditorModal v-if="branchStore.editorOpen" :kind="kind" />
  </section>
</template>
