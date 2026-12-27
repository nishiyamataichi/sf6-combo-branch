<script setup lang="ts">
import { BookOpen, GitBranch, Layers, Tags, Target } from 'lucide-vue-next'
import { useCharacterStore } from '@/stores/characterStore'
import type { AppView } from '@/types'

const characterStore = useCharacterStore()

const items: Array<{ id: AppView; label: string; icon: typeof GitBranch }> = [
  { id: 'combos', label: 'コンボ', icon: GitBranch },
  { id: 'frames', label: 'フレーム', icon: BookOpen },
  { id: 'setups', label: 'セットアップ', icon: Layers },
  { id: 'oki', label: '起き攻め', icon: Target },
  { id: 'aliases', label: '略称', icon: Tags },
]
</script>

<template>
  <nav
    class="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-[#0b1224]/95 backdrop-blur md:static md:border-t-0 md:bg-transparent"
  >
    <div class="mx-auto grid max-w-6xl grid-cols-5 gap-1 px-2 py-2 md:flex md:justify-start md:px-4 md:pt-4">
      <button
        v-for="item in items"
        :key="item.id"
        type="button"
        class="flex flex-col items-center gap-1 rounded-xl px-0.5 py-2 text-[9px] whitespace-nowrap md:flex-row md:px-3 md:text-sm"
        :class="
          characterStore.view === item.id
            ? 'bg-[var(--panel-2)] text-[var(--accent)]'
            : 'text-[var(--muted)]'
        "
        @click="characterStore.setView(item.id)"
      >
        <component :is="item.icon" class="h-4 w-4" />
        {{ item.label }}
      </button>
    </div>
  </nav>
</template>
