<script setup lang="ts">
import { computed } from 'vue'
import { ExternalLink, Swords } from 'lucide-vue-next'
import { useCharacterStore } from '@/stores/characterStore'

const characterStore = useCharacterStore()
const character = computed(() => characterStore.selectedCharacter)
</script>

<template>
  <header class="sticky top-0 z-30 border-b border-[var(--line)] bg-[#070b16]/90 backdrop-blur">
    <div class="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
      <div class="flex min-w-0 items-center gap-2">
        <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-[#1a1404]">
          <Swords class="h-5 w-5" />
        </div>
        <div class="min-w-0">
          <p class="text-[11px] tracking-[0.18em] text-[var(--muted)] uppercase">SF6 Combo Lab</p>
          <h1 class="truncate text-base font-semibold">コンボ分岐 & フレーム表</h1>
        </div>
      </div>
      <a
        v-if="character"
        :href="character.officialFrameUrl"
        target="_blank"
        rel="noreferrer"
        class="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--line)] px-3 py-1.5 text-xs text-[var(--accent-2)]"
      >
        公式表
        <ExternalLink class="h-3.5 w-3.5" />
      </a>
    </div>
    <div class="mx-auto max-w-6xl overflow-x-auto px-4 pb-3">
      <div class="flex w-max gap-2">
        <button
          v-for="item in characterStore.characters"
          :key="item.slug"
          type="button"
          class="rounded-full border px-3 py-1.5 text-sm whitespace-nowrap transition"
          :class="
            item.slug === characterStore.selectedSlug
              ? 'border-[var(--accent)] bg-[var(--accent)] text-[#1a1404]'
              : 'border-[var(--line)] bg-[var(--panel)] text-[var(--text)]'
          "
          @click="characterStore.selectCharacter(item.slug)"
        >
          {{ item.name }}
        </button>
      </div>
    </div>
  </header>
</template>
