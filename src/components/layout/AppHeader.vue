<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronDown, ExternalLink, Swords } from 'lucide-vue-next'
import CharacterSelectModal from '@/components/layout/CharacterSelectModal.vue'
import { useCharacterStore } from '@/stores/characterStore'

const characterStore = useCharacterStore()
const character = computed(() => characterStore.selectedCharacter)
const selectOpen = ref(false)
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
      <div class="flex shrink-0 items-center gap-2">
        <button
          type="button"
          class="inline-flex max-w-[46vw] items-center gap-2 rounded-full border border-[var(--accent)] bg-[rgba(245,196,81,0.12)] px-3 py-1.5 text-left text-sm text-[var(--accent)] md:max-w-none"
          @click="selectOpen = true"
        >
          <span class="truncate font-semibold">{{ characterStore.selectedCharacterName }}</span>
          <span class="hidden text-xs text-[var(--muted)] sm:inline">キャラ変更</span>
          <ChevronDown class="h-4 w-4 shrink-0" />
        </button>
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
    </div>
  </header>

  <CharacterSelectModal v-if="selectOpen" @close="selectOpen = false" />
</template>
