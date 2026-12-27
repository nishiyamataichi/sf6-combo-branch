<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { Search, X } from 'lucide-vue-next'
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
          class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
        >
          <button
            v-for="character in filteredCharacters"
            :key="character.slug"
            type="button"
            class="group relative min-h-[108px] overflow-hidden rounded-2xl border bg-[linear-gradient(160deg,#17233d_0%,#0d1528_55%,#1a1408_100%)] p-3 text-left transition duration-200 hover:-translate-y-0.5 hover:scale-[1.03] hover:border-[var(--accent)] hover:shadow-[0_0_24px_rgba(245,196,81,0.28)] focus-visible:-translate-y-0.5 focus-visible:scale-[1.03] focus-visible:border-[var(--accent)] focus-visible:shadow-[0_0_24px_rgba(245,196,81,0.28)] focus-visible:outline-none"
            :class="
              character.slug === characterStore.selectedSlug
                ? 'border-[var(--accent)] shadow-[0_0_28px_rgba(245,196,81,0.35)]'
                : 'border-[var(--line)]'
            "
            @click="choose(character.slug)"
          >
            <span
              class="absolute inset-x-0 top-0 h-1"
              :class="character.slug === characterStore.selectedSlug ? 'bg-[var(--accent)]' : 'bg-[var(--accent-2)]/50'"
            />
            <span class="mt-2 block text-base font-semibold tracking-wide">
              {{ characterDisplayName(character.slug) }}
            </span>
            <span class="mt-1 block text-[11px] tracking-[0.16em] text-[var(--muted)] uppercase">
              {{ character.slug }}
            </span>
            <span
              v-if="character.slug === characterStore.selectedSlug"
              class="mt-3 inline-flex rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-semibold text-[#1a1404]"
            >
              SELECTED
            </span>
          </button>
        </div>
        <p v-else class="py-16 text-center text-sm text-[var(--muted)]">該当するキャラがいません</p>
      </div>
    </div>
  </div>
</template>
