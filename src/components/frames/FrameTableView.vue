<script setup lang="ts">
import { computed } from 'vue'
import { moveStrength } from '@/lib/moveStrength'
import { numpadMoveLabel } from '@/lib/numpadNotation'
import { useCharacterStore } from '@/stores/characterStore'
import type { Move } from '@/types'

const characterStore = useCharacterStore()

const character = computed(() => characterStore.selectedCharacter)

function display(value: string | null): string {
  return value ?? '—'
}

function frameClass(value: number | null): string {
  if (value === null) {
    return 'text-[var(--muted)]'
  }
  if (value > 0) {
    return 'text-[var(--good)]'
  }
  if (value < 0) {
    return 'text-[var(--bad)]'
  }
  return 'text-[var(--text)]'
}

function rowClass(move: Move): string {
  return characterStore.isPunishHighlight(move)
    ? 'bg-[rgba(251,191,36,0.12)]'
    : 'bg-transparent'
}
</script>

<template>
  <section v-if="character" class="space-y-4">
    <div>
      <p class="text-xs text-[var(--muted)]">公式フレーム表</p>
      <h2 class="text-xl font-semibold">{{ characterStore.selectedCharacterName }}</h2>
      <p class="text-xs text-[var(--muted)]">{{ character.moves.length }} 技 / {{ character.sourceFile }}</p>
    </div>

    <div class="grid gap-3 md:grid-cols-2">
      <label class="block space-y-1 text-sm">
        <span class="text-[var(--muted)]">技名検索</span>
        <input
          v-model="characterStore.searchQuery"
          class="w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2"
          placeholder="技名・備考・キャンセル"
        />
      </label>
      <label class="block space-y-1 text-sm">
        <span class="text-[var(--muted)]">有利フレーム {{ characterStore.punishAdvantage }}F</span>
        <input
          v-model.number="characterStore.punishAdvantage"
          type="range"
          min="0"
          max="20"
          class="w-full accent-[var(--accent)]"
        />
        <span class="block text-xs text-[var(--muted)]">発生がこの値以下の技を確定反撃候補としてハイライトします</span>
      </label>
    </div>

    <div class="flex gap-2 overflow-x-auto pb-1">
      <button
        type="button"
        class="rounded-full border px-3 py-1.5 text-xs whitespace-nowrap"
        :class="characterStore.categoryFilter === 'all' ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--line)]'"
        @click="characterStore.categoryFilter = 'all'"
      >
        すべて
      </button>
      <button
        v-for="category in characterStore.categories"
        :key="category"
        type="button"
        class="rounded-full border px-3 py-1.5 text-xs whitespace-nowrap"
        :class="characterStore.categoryFilter === category ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--line)]'"
        @click="characterStore.categoryFilter = category"
      >
        {{ category }}
      </button>
    </div>

    <div class="space-y-2 md:hidden">
      <button
        v-for="move in characterStore.filteredMoves"
        :key="move.id"
        type="button"
        class="w-full rounded-2xl border border-[var(--line)] p-3 text-left"
        :class="rowClass(move)"
        @click="characterStore.selectedMoveId = move.id"
      >
        <div class="flex items-start justify-between gap-2">
          <div>
            <p class="text-sm font-medium" :data-strength="moveStrength(move) ?? undefined">{{ numpadMoveLabel(move) }}</p>
            <p v-if="move.category !== '通常技' && numpadMoveLabel(move) !== move.name" class="text-[11px] text-[var(--muted)]">{{ move.name }}</p>
            <p class="text-[11px] text-[var(--muted)]">{{ move.category }} / {{ display(move.input) }}</p>
          </div>
          <p class="text-xs" :class="frameClass(move.onBlockFrames)">G {{ display(move.onBlock) }}</p>
        </div>
        <div class="mt-2 grid grid-cols-4 gap-2 text-center text-[11px]">
          <div><p class="text-[var(--muted)]">発生</p><p>{{ display(move.startup) }}</p></div>
          <div><p class="text-[var(--muted)]">持続</p><p>{{ display(move.active) }}</p></div>
          <div><p class="text-[var(--muted)]">ヒット</p><p :class="frameClass(move.onHitFrames)">{{ display(move.onHit) }}</p></div>
          <div><p class="text-[var(--muted)]">ダメ</p><p>{{ display(move.damage) }}</p></div>
        </div>
      </button>
    </div>

    <div class="hidden overflow-x-auto rounded-2xl border border-[var(--line)] md:block">
      <table class="min-w-[1100px] w-full text-left text-xs">
        <thead class="bg-[var(--panel-2)] text-[var(--muted)]">
          <tr>
            <th class="px-3 py-2">技名</th>
            <th class="px-3 py-2">入力</th>
            <th class="px-3 py-2">発生</th>
            <th class="px-3 py-2">持続</th>
            <th class="px-3 py-2">硬直</th>
            <th class="px-3 py-2">ヒット</th>
            <th class="px-3 py-2">ガード</th>
            <th class="px-3 py-2">Cancel</th>
            <th class="px-3 py-2">ダメ</th>
            <th class="px-3 py-2">属性</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="move in characterStore.filteredMoves"
            :key="move.id"
            class="cursor-pointer border-t border-[var(--line)]"
            :class="rowClass(move)"
            @click="characterStore.selectedMoveId = move.id"
          >
            <td class="px-3 py-2">
              <p :data-strength="moveStrength(move) ?? undefined">{{ numpadMoveLabel(move) }}</p>
              <p v-if="move.category !== '通常技' && numpadMoveLabel(move) !== move.name" class="text-[10px] text-[var(--muted)]">{{ move.name }}</p>
              <p class="text-[10px] text-[var(--muted)]">{{ move.category }}</p>
            </td>
            <td class="px-3 py-2">{{ display(move.input) }}</td>
            <td class="px-3 py-2">{{ display(move.startup) }}</td>
            <td class="px-3 py-2">{{ display(move.active) }}</td>
            <td class="px-3 py-2">{{ display(move.recovery) }}</td>
            <td class="px-3 py-2" :class="frameClass(move.onHitFrames)">{{ display(move.onHit) }}</td>
            <td class="px-3 py-2" :class="frameClass(move.onBlockFrames)">{{ display(move.onBlock) }}</td>
            <td class="px-3 py-2">{{ display(move.cancel) }}</td>
            <td class="px-3 py-2">{{ display(move.damage) }}</td>
            <td class="px-3 py-2">{{ display(move.attribute) }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div
      v-if="characterStore.selectedMove"
      class="fixed inset-x-0 bottom-16 z-20 mx-auto max-w-6xl px-4 md:bottom-6"
    >
      <div class="rounded-2xl border border-[var(--line)] bg-[#10182b] p-4 shadow-2xl">
        <div class="mb-2 flex items-start justify-between gap-3">
          <div>
            <p class="text-xs text-[var(--muted)]">{{ characterStore.selectedMove.category }}</p>
            <h3 class="font-semibold">
              <span :data-strength="moveStrength(characterStore.selectedMove) ?? undefined">{{ numpadMoveLabel(characterStore.selectedMove) }}</span>
              <span
                v-if="characterStore.selectedMove.category !== '通常技' && numpadMoveLabel(characterStore.selectedMove) !== characterStore.selectedMove.name"
                class="text-xs font-normal text-[var(--muted)]"
              >{{ characterStore.selectedMove.name }}</span>
            </h3>
          </div>
          <button type="button" class="text-xs text-[var(--muted)]" @click="characterStore.selectedMoveId = null">閉じる</button>
        </div>
        <dl class="grid grid-cols-2 gap-2 text-xs md:grid-cols-4">
          <div><dt class="text-[var(--muted)]">入力</dt><dd>{{ display(characterStore.selectedMove.input) }}</dd></div>
          <div><dt class="text-[var(--muted)]">発生</dt><dd>{{ display(characterStore.selectedMove.startup) }}</dd></div>
          <div><dt class="text-[var(--muted)]">持続</dt><dd>{{ display(characterStore.selectedMove.active) }}</dd></div>
          <div><dt class="text-[var(--muted)]">硬直</dt><dd>{{ display(characterStore.selectedMove.recovery) }}</dd></div>
          <div><dt class="text-[var(--muted)]">ヒット硬直差</dt><dd>{{ display(characterStore.selectedMove.onHit) }}</dd></div>
          <div><dt class="text-[var(--muted)]">ガード硬直差</dt><dd>{{ display(characterStore.selectedMove.onBlock) }}</dd></div>
          <div><dt class="text-[var(--muted)]">キャンセル</dt><dd>{{ display(characterStore.selectedMove.cancel) }}</dd></div>
          <div><dt class="text-[var(--muted)]">ダメージ</dt><dd>{{ display(characterStore.selectedMove.damage) }}</dd></div>
          <div><dt class="text-[var(--muted)]">補正</dt><dd>{{ display(characterStore.selectedMove.scaling) }}</dd></div>
          <div><dt class="text-[var(--muted)]">D増加(ヒット)</dt><dd>{{ display(characterStore.selectedMove.driveGainOnHit) }}</dd></div>
          <div><dt class="text-[var(--muted)]">D減少(ガード)</dt><dd>{{ display(characterStore.selectedMove.driveLossOnGuard) }}</dd></div>
          <div><dt class="text-[var(--muted)]">D減少(PC)</dt><dd>{{ display(characterStore.selectedMove.driveLossOnPunish) }}</dd></div>
          <div><dt class="text-[var(--muted)]">SA増加</dt><dd>{{ display(characterStore.selectedMove.saGain) }}</dd></div>
          <div><dt class="text-[var(--muted)]">属性</dt><dd>{{ display(characterStore.selectedMove.attribute) }}</dd></div>
        </dl>
        <p class="mt-2 text-xs text-[var(--muted)]">備考: {{ display(characterStore.selectedMove.notes) }}</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
[data-strength='light'] {
  color: #60a5fa;
}
[data-strength='medium'] {
  color: #facc15;
}
[data-strength='heavy'] {
  color: #f87171;
}
</style>
