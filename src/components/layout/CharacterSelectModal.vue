<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { Search, X } from 'lucide-vue-next'
import { characterAccent } from '@/constants/characterColors'
import { characterDisplayName } from '@/constants/characterNames'
import { useCharacterStore } from '@/stores/characterStore'

const emit = defineEmits<{
  close: []
}>()

const characterStore = useCharacterStore()
const query = ref('')
const searchInput = ref<HTMLInputElement | null>(null)

const filteredCharacters = computed(() => {
  const needle = query.value.trim().toLowerCase()
  if (!needle) {
    return characterStore.characters
  }
  return characterStore.characters.filter((character) => {
    const jaName = characterDisplayName(character.slug).toLowerCase()
    const slug = character.slug.toLowerCase()
    return jaName.includes(needle) || slug.includes(needle)
  })
})

function close(): void {
  emit('close')
}

function isSelected(slug: string): boolean {
  return slug === characterStore.selectedSlug
}

function cardStyle(slug: string): Record<string, string> {
  const color = characterAccent(slug)
  const selected = isSelected(slug)
  return {
    borderColor: color,
    boxShadow: selected ? `0 0 20px ${color}66` : `inset 0 0 0 1px ${color}33`,
  }
}

function choose(slug: string): void {
  characterStore.selectCharacter(slug)
  close()
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
  }
}

onMounted(async () => {
  document.body.style.overflow = 'hidden'
  window.addEventListener('keydown', onKeydown)
  await nextTick()
  searchInput.value?.focus()
})

onUnmounted(() => {
  document.body.style.overflow = ''
  window.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-stretch justify-center bg-[#050814]/80 p-0 backdrop-blur-md md:items-center md:p-6"
    role="dialog"
    aria-modal="true"
    aria-label="キャラ選択"
    @click.self="close"
  >
    <div
      class="flex h-full w-full max-w-6xl flex-col overflow-hidden border-[var(--line)] bg-[#0b1222]/95 shadow-[0_0_80px_rgba(245,196,81,0.12)] md:h-[min(88vh,860px)] md:rounded-3xl md:border"
      @click.stop
    >
      <div class="flex items-start justify-between gap-3 border-b border-[var(--line)] px-4 py-4 md:px-6">
        <div>
          <p class="text-[11px] tracking-[0.22em] text-[var(--accent)] uppercase">Character Select</p>
          <h2 class="text-xl font-semibold">キャラ選択</h2>
          <p class="text-xs text-[var(--muted)]">日本語名または slug で検索できます</p>
        </div>
        <button
          type="button"
          class="rounded-xl border border-[var(--line)] p-2 text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          aria-label="キャラ選択を閉じる"
          @click="close"
        >
          <X class="h-5 w-5" />
        </button>
      </div>

      <div class="border-b border-[var(--line)] px-4 py-3 md:px-6">
        <label class="relative block">
          <Search class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            ref="searchInput"
            v-model="query"
            type="search"
            placeholder="キャラ名 / slug で検索"
            class="w-full rounded-2xl border border-[var(--line)] bg-[var(--panel)] py-3 pr-3 pl-10 text-sm outline-none focus:border-[var(--accent)]"
          />
        </label>
      </div>

      <div class="flex-1 overflow-y-auto px-4 py-4 md:px-6">
        <div
          v-if="filteredCharacters.length"
          class="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
        >
          <button
            v-for="character in filteredCharacters"
            :key="character.slug"
            type="button"
            class="group relative overflow-hidden rounded-xl border-2 bg-[linear-gradient(160deg,#17233d_0%,#0d1528_55%,#1a1408_100%)] px-2.5 py-2 text-left transition duration-200 hover:-translate-y-0.5 hover:scale-[1.02] hover:brightness-110 focus-visible:-translate-y-0.5 focus-visible:scale-[1.02] focus-visible:outline-none"
            :style="cardStyle(character.slug)"
            @click="choose(character.slug)"
          >
            <span
              class="absolute inset-x-0 top-0 h-0.5"
              :style="{ background: characterAccent(character.slug) }"
            />
            <span class="flex items-start justify-between gap-2">
              <span class="min-w-0">
                <span class="block truncate text-sm font-semibold tracking-wide leading-tight">
                  {{ characterDisplayName(character.slug) }}
                </span>
                <span class="mt-0.5 block truncate text-[10px] tracking-[0.14em] text-[var(--muted)] uppercase leading-none">
                  {{ character.slug }}
                </span>
              </span>
              <span
                v-if="isSelected(character.slug)"
                class="mt-0.5 shrink-0 rounded-full bg-[var(--accent)] px-1.5 py-px text-[9px] font-semibold text-[#1a1404]"
              >
                SELECTED
              </span>
            </span>
          </button>
        </div>
        <p v-else class="py-16 text-center text-sm text-[var(--muted)]">該当するキャラがいません</p>
      </div>
    </div>
  </div>
</template>
