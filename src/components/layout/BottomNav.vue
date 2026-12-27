<script setup lang="ts">
import { BookOpen, Gamepad2, GitBranch, Layers, NotebookPen, Tags, Target } from 'lucide-vue-next'
import { useCharacterStore } from '@/stores/characterStore'
import type { AppView } from '@/types'

const characterStore = useCharacterStore()

const items: Array<{ id: AppView; label: string; icon: typeof GitBranch }> = [
  { id: 'combos', label: 'コンボ', icon: GitBranch },
  { id: 'frames', label: 'フレーム', icon: BookOpen },
  { id: 'setups', label: 'セットアップ', icon: Layers },
  { id: 'oki', label: '起き攻め', icon: Target },
  { id: 'quiz', label: '確反クイズ', icon: Gamepad2 },
  { id: 'notes', label: '対策', icon: NotebookPen },
  { id: 'aliases', label: '略称', icon: Tags },
]
</script>

<template>
  <nav
    class="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-[#0b1224]/95 backdrop-blur md:static md:border-t-0 md:bg-transparent"
  >
    <div class="mx-auto grid max-w-6xl grid-cols-4 gap-1 px-2 py-2 md:flex md:flex-wrap md:justify-start md:gap-1 md:px-4 md:pt-4">
      <button
        v-for="item in items"
        :key="item.id"
        type="button"
        class="nav-item flex min-w-0 flex-col items-center gap-1 rounded-xl px-1 py-2 md:flex-row md:px-3"
        :class="
          characterStore.view === item.id
            ? 'bg-[var(--panel-2)] text-[var(--accent)]'
            : 'text-[var(--muted)]'
        "
        @click="characterStore.setView(item.id)"
      >
        <component :is="item.icon" class="h-4 w-4 shrink-0" />
        <span class="nav-label">{{ item.label }}</span>
      </button>
    </div>
  </nav>
</template>

<style scoped>
.nav-label {
  max-width: 100%;
  font-size: 11px;
  line-height: 1.2;
  white-space: nowrap;
}

@media (min-width: 768px) {
  .nav-label {
    font-size: 0.875rem;
  }
}
</style>
