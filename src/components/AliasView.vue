<script setup lang="ts">
import { computed, ref } from 'vue'
import { moveMatchesNumpadQuery, numpadMoveLabel, numpadNotationText } from '@/lib/numpadNotation'
import { useCharacterStore } from '@/stores/characterStore'
import { useComboStore } from '@/stores/comboStore'

const characterStore = useCharacterStore()
const comboStore = useComboStore()

const alias = ref('')
const target = ref('')
const query = ref('')

const categoryPriority: Record<string, number> = {
  必殺技: 0,
  特殊技: 1,
  スーパーアーツ: 2,
}

function priority(category: string): number {
  return categoryPriority[category] ?? 3
}

const suggestions = computed(() => {
  const q = query.value.trim().toLowerCase()
  const moves = characterStore.selectedCharacter?.moves ?? []
  const sorted = [...moves].sort((a, b) => priority(a.category) - priority(b.category))
  if (!q) {
    const specials = sorted.filter((move) => move.category === '必殺技')
    return specials.length ? specials : sorted.slice(0, 10)
  }
  return sorted.filter((move) => moveMatchesNumpadQuery(move, q)).slice(0, 10)
})

function save(): void {
  if (!alias.value.trim() || !target.value.trim()) {
    return
  }
  comboStore.saveAlias({ alias: alias.value.trim(), target: target.value.trim() })
  alias.value = ''
  target.value = ''
}
</script>

<template>
  <section class="space-y-4">
    <div>
      <p class="text-xs text-[var(--muted)]">略称・エイリアス</p>
      <h2 class="text-xl font-semibold">{{ characterStore.selectedCharacterName }}</h2>
      <p class="text-sm text-[var(--muted)]">CR / TC / 強ビーム のように短い呼び方を登録できます。</p>
    </div>

    <div class="space-y-2 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
      <input v-model="alias" placeholder="略称" class="w-full rounded-xl border border-[var(--line)] bg-[#0d1528] px-3 py-2" />
      <input v-model="target" placeholder="対応する技名や入力" class="w-full rounded-xl border border-[var(--line)] bg-[#0d1528] px-3 py-2" />
      <input v-model="query" placeholder="フレーム表から探す" class="w-full rounded-xl border border-[var(--line)] bg-[#0d1528] px-3 py-2" />
      <p v-if="!query.trim() && suggestions[0]?.category === '必殺技'" class="text-xs text-[var(--muted)]">
        必殺技を表示中（他の技は検索できます）
      </p>
      <div class="flex max-h-80 flex-wrap gap-2 overflow-y-auto">
        <button
          v-for="move in suggestions"
          :key="move.id"
          type="button"
          class="self-start rounded-lg border border-[var(--line)] px-2 py-1 text-xs"
          @click="target = move.name"
        >
          {{ numpadMoveLabel(move) }}
        </button>
      </div>
      <button type="button" class="w-full rounded-xl bg-[var(--accent)] py-2 font-medium text-[#1a1404]" @click="save">
        略称を保存
      </button>
    </div>

    <div class="space-y-2">
      <article
        v-for="item in comboStore.characterAliases"
        :key="item.id"
        class="flex items-center justify-between rounded-2xl border border-[var(--line)] bg-[var(--panel)] px-4 py-3"
      >
        <div>
          <p class="font-semibold text-[var(--accent)]">{{ item.alias }}</p>
          <p class="text-sm text-[var(--muted)]">{{ numpadNotationText(item.target, characterStore.selectedCharacter?.moves ?? []) }}</p>
        </div>
        <button type="button" class="text-xs text-[var(--bad)]" @click="comboStore.deleteAlias(item.id)">削除</button>
      </article>
      <p v-if="!comboStore.characterAliases.length" class="text-sm text-[var(--muted)]">まだ略称がありません。</p>
    </div>

    <button type="button" class="text-xs text-[var(--muted)] underline" @click="comboStore.resetSamples()">
      サンプルデータを再読込
    </button>
  </section>
</template>
