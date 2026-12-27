<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCharacterStore } from '@/stores/characterStore'
import { useComboStore } from '@/stores/comboStore'

const characterStore = useCharacterStore()
const comboStore = useComboStore()

const alias = ref('')
const target = ref('')
const query = ref('')

const suggestions = computed(() => {
  const q = query.value.trim().toLowerCase()
  const moves = characterStore.selectedCharacter?.moves ?? []
  if (!q) {
    return moves.slice(0, 10)
  }
  return moves.filter((move) => move.name.toLowerCase().includes(q)).slice(0, 10)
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
      <h2 class="text-xl font-semibold">{{ characterStore.selectedCharacter?.name }}</h2>
      <p class="text-sm text-[var(--muted)]">CR / TC / 強ビーム のように短い呼び方を登録できます。</p>
    </div>

    <div class="space-y-2 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4">
      <input v-model="alias" placeholder="略称" class="w-full rounded-xl border border-[var(--line)] bg-[#0d1528] px-3 py-2" />
      <input v-model="target" placeholder="対応する技名や入力" class="w-full rounded-xl border border-[var(--line)] bg-[#0d1528] px-3 py-2" />
      <input v-model="query" placeholder="フレーム表から探す" class="w-full rounded-xl border border-[var(--line)] bg-[#0d1528] px-3 py-2" />
      <div class="flex flex-wrap gap-2">
        <button
          v-for="move in suggestions"
          :key="move.id"
          type="button"
          class="rounded-lg border border-[var(--line)] px-2 py-1 text-xs"
          @click="target = move.name"
        >
          {{ move.name }}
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
          <p class="text-sm text-[var(--muted)]">{{ item.target }}</p>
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
