<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue'
import { Plus, X } from 'lucide-vue-next'
import { parseComboNotation, serializeComboChips } from '@/lib/comboChips'
import { numpadChipLabel, numpadNotationText } from '@/lib/numpadNotation'
import { useCharacterStore } from '@/stores/characterStore'
import { useComboStore } from '@/stores/comboStore'
import { DEFAULT_CONDITION_CHIPS, type ComboNode, type Setup } from '@/types'
import ComboBuilder from './ComboBuilder.vue'

interface DraftNode {
  id: string
  parentId: string | null
  order: number
  notation: string
  label: string
  conditions: string[]
  damage: string
  notes: string
}

interface DraftSetup {
  id: string
  nodeId: string | null
  title: string
  notation: string
  conditions: string[]
  notes: string
}

const characterStore = useCharacterStore()
const comboStore = useComboStore()

const group = comboStore.editingGroup
const existingNodes = group ? comboStore.nodesForGroup(group.id) : []
const existingSetups = group ? comboStore.setupsForGroup(group.id) : []
const currentMoves = characterStore.selectedCharacter?.moves ?? []

function displayComboText(text: string): string {
  return numpadNotationText(text, currentMoves)
}

function displayComboRoute(text: string): string {
  const chips = parseComboNotation(text, currentMoves)
  return chips.length
    ? serializeComboChips(chips.map((chip) => numpadChipLabel(chip, currentMoves)))
    : displayComboText(text)
}

const starterDisplay = computed(() => {
  const first = parseComboNotation(rootNode.value?.notation ?? form.starter, currentMoves)[0]
  return first ? numpadChipLabel(first, currentMoves) : 'ルートの1手目から自動で入ります'
})

const form = reactive({
  title: displayComboText(group?.title ?? ''),
  starter: displayComboText(group?.starter ?? ''),
  situation: group?.situation ?? '',
  notes: group?.notes ?? '',
  tags: [...(group?.tags ?? [])] as string[],
})

const nodes = ref<DraftNode[]>(
  existingNodes.length
    ? existingNodes.map((node) => toDraftNode(node))
    : [
        {
          id: tempId('node'),
          parentId: null,
          order: 0,
          notation: '',
          label: '始動',
          conditions: [],
          damage: '',
          notes: '',
        },
      ],
)

const setups = ref<DraftSetup[]>(existingSetups.map((setup) => toDraftSetup(setup)))
const customTag = ref('')
const editorScroll = ref<HTMLElement | null>(null)

function tempId(prefix: string): string {
  return `draft_${prefix}_${crypto.randomUUID()}`
}

function toDraftNode(node: ComboNode): DraftNode {
  return {
    id: node.id,
    parentId: node.parentId,
    order: node.order,
    notation: node.notation,
    label: node.label ?? '',
    conditions: [...node.conditions],
    damage: node.damage ?? '',
    notes: node.notes ?? '',
  }
}

function toDraftSetup(setup: Setup): DraftSetup {
  return {
    id: setup.id,
    nodeId: setup.nodeId,
    title: setup.title,
    notation: setup.notation,
    conditions: [...setup.conditions],
    notes: setup.notes ?? '',
  }
}

function toggleTag(list: string[], tag: string): string[] {
  return list.includes(tag) ? list.filter((item) => item !== tag) : [...list, tag]
}

function addCustomTag(): void {
  const tag = customTag.value.trim()
  if (!tag) {
    return
  }
  if (!form.tags.includes(tag)) {
    form.tags.push(tag)
  }
  customTag.value = ''
}

async function addNode(parentId: string | null): Promise<void> {
  const siblings = nodes.value.filter((node) => node.parentId === parentId)
  const node: DraftNode = {
    id: tempId('node'),
    parentId,
    order: siblings.length,
    notation: '',
    label: parentId ? '分岐' : '始動',
    conditions: [],
    damage: '',
    notes: '',
  }
  nodes.value.push(node)
  await nextTick()
  const container = editorScroll.value
  if (!container) {
    return
  }
  const added = [...container.querySelectorAll<HTMLElement>('[data-node-id]')].find(
    (element) => element.dataset.nodeId === node.id,
  )
  if (!added) {
    return
  }
  const top =
    container.scrollTop + added.getBoundingClientRect().top - container.getBoundingClientRect().top - 12
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  container.scrollTo({ top, behavior: reduceMotion ? 'auto' : 'smooth' })
}

function removeNode(id: string): void {
  const descendants = new Set<string>([id])
  let changed = true
  while (changed) {
    changed = false
    for (const node of nodes.value) {
      if (node.parentId && descendants.has(node.parentId) && !descendants.has(node.id)) {
        descendants.add(node.id)
        changed = true
      }
    }
  }
  nodes.value = nodes.value.filter((node) => !descendants.has(node.id))
  setups.value = setups.value.map((setup) =>
    setup.nodeId && descendants.has(setup.nodeId) ? { ...setup, nodeId: null } : setup,
  )
}

function parentNotation(node: DraftNode): string {
  const chips: string[] = []
  let currentId = node.parentId
  const seen = new Set<string>()
  const chain: DraftNode[] = []
  while (currentId && !seen.has(currentId)) {
    seen.add(currentId)
    const parent = nodes.value.find((item) => item.id === currentId)
    if (!parent) {
      break
    }
    chain.push(parent)
    currentId = parent.parentId
  }
  for (const parent of chain.reverse()) {
    chips.push(...parseComboNotation(parent.notation, currentMoves))
  }
  return serializeComboChips(chips)
}

function addSetup(): void {
  setups.value.push({
    id: tempId('setup'),
    nodeId: nodes.value[0]?.id ?? null,
    title: '',
    notation: '',
    conditions: [],
    notes: '',
  })
}

function emptyToNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

const rootNode = computed(() => nodes.value.find((node) => node.parentId === null) ?? nodes.value[0] ?? null)

function save(): void {
  const starterChip = parseComboNotation(rootNode.value?.notation ?? '', currentMoves)[0] ?? form.starter.trim()
  if (!form.title.trim() || !starterChip) {
    alert('タイトルを入力し、始動技を選んでください')
    return
  }
  if (nodes.value.some((node) => !parseComboNotation(node.notation, currentMoves).length)) {
    alert('すべての分岐で技を選んでください')
    return
  }

  comboStore.saveGroup({
    group: {
      id: group?.id,
      title: form.title.trim(),
      starter: starterChip,
      situation: emptyToNull(form.situation),
      tags: form.tags,
      notes: emptyToNull(form.notes),
    },
    nodes: nodes.value.map((node, index) => ({
      id: node.id,
      parentId: node.parentId,
      order: node.order ?? index,
      notation: node.notation.trim(),
      label: emptyToNull(node.label),
      conditions: node.conditions,
      damage: emptyToNull(node.damage),
      notes: emptyToNull(node.notes),
    })),
    setups: setups.value
      .filter((setup) => setup.title.trim() && setup.notation.trim())
      .map((setup) => ({
        id: setup.id.startsWith('draft_') ? undefined : setup.id,
        nodeId: setup.nodeId,
        title: setup.title.trim(),
        notation: setup.notation.trim(),
        conditions: setup.conditions,
        notes: emptyToNull(setup.notes),
      })) as Array<Omit<Setup, 'characterSlug' | 'groupId'> & { id?: string }>,
  })
}
</script>

<template>
  <div class="fixed inset-0 z-40 flex items-end justify-center bg-black/60 p-0 md:items-center md:p-6">
    <div class="flex max-h-[92vh] w-full max-w-4xl flex-col rounded-t-3xl border border-[var(--line)] bg-[#0d1528] md:rounded-3xl">
      <div class="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
        <h2 class="text-base font-semibold">{{ group ? 'コンボを編集' : 'コンボを追加' }}</h2>
        <button type="button" class="rounded-lg p-2 text-[var(--muted)]" @click="comboStore.closeEditor()">
          <X class="h-5 w-5" />
        </button>
      </div>

      <div ref="editorScroll" class="space-y-4 overflow-y-auto px-4 py-4">
        <label class="block space-y-1 text-sm">
          <span class="text-[var(--muted)]">タイトル</span>
          <input v-model="form.title" class="w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2" />
        </label>
        <p class="text-sm text-[var(--muted)]">
          始動:
          {{ starterDisplay }}
        </p>
        <label class="block space-y-1 text-sm">
          <span class="text-[var(--muted)]">状況</span>
          <input v-model="form.situation" class="w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2" />
        </label>

        <div class="space-y-2">
          <p class="text-sm text-[var(--muted)]">条件タグ</p>
          <div class="flex flex-wrap gap-2">
            <button
              v-for="chip in DEFAULT_CONDITION_CHIPS"
              :key="chip"
              type="button"
              class="rounded-full border px-3 py-1 text-xs"
              :class="form.tags.includes(chip) ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-[var(--line)]'"
              @click="form.tags = toggleTag(form.tags, chip)"
            >
              {{ chip }}
            </button>
          </div>
          <div class="flex gap-2">
            <input
              v-model="customTag"
              placeholder="独自タグ"
              class="flex-1 rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-sm"
              @keydown.enter.prevent="addCustomTag"
            />
            <button type="button" class="rounded-xl border border-[var(--line)] px-3 text-sm" @click="addCustomTag">追加</button>
          </div>
        </div>

        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <p class="text-sm text-[var(--muted)]">分岐ノード</p>
            <button type="button" class="inline-flex items-center gap-1 text-xs text-[var(--accent-2)]" @click="addNode(null)">
              <Plus class="h-3.5 w-3.5" /> ルート追加
            </button>
          </div>
          <div
            v-for="node in nodes"
            :key="node.id"
            :data-node-id="node.id"
            class="space-y-2 rounded-2xl border border-[var(--line)] p-3"
          >
            <div class="grid gap-2 md:grid-cols-2">
              <input v-model="node.label" placeholder="ラベル" class="rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-sm" />
              <select v-model="node.parentId" class="rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-sm">
                <option :value="null">親なし（ルート）</option>
                <option v-for="parent in nodes.filter((item) => item.id !== node.id)" :key="parent.id" :value="parent.id">
                  親: {{ displayComboRoute(parent.notation) || parent.label || parent.id }}
                </option>
              </select>
            </div>
            <ComboBuilder
              :notation="node.notation"
              :previous-notation="parentNotation(node)"
              :moves="currentMoves"
              @update:notation="node.notation = $event"
            />
            <div class="flex flex-wrap gap-2">
              <button
                v-for="chip in DEFAULT_CONDITION_CHIPS"
                :key="chip"
                type="button"
                class="rounded-full border px-2 py-0.5 text-[11px]"
                :class="node.conditions.includes(chip) ? 'border-[var(--accent-2)] text-[var(--accent-2)]' : 'border-[var(--line)]'"
                @click="node.conditions = toggleTag(node.conditions, chip)"
              >
                {{ chip }}
              </button>
            </div>
            <input v-model="node.notes" placeholder="メモ" class="w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-sm" />
            <div class="flex gap-2">
              <button type="button" class="text-xs text-[var(--accent-2)]" @click="addNode(node.id)">子分岐を追加</button>
              <button type="button" class="text-xs text-[var(--bad)]" @click="removeNode(node.id)">削除</button>
            </div>
          </div>
        </div>

        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <p class="text-sm text-[var(--muted)]">セットプレイ</p>
            <button type="button" class="text-xs text-[var(--accent-2)]" @click="addSetup">追加</button>
          </div>
          <div v-for="setup in setups" :key="setup.id" class="space-y-2 rounded-2xl border border-[var(--line)] p-3">
            <input v-model="setup.title" placeholder="セットプレイ名" class="w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-sm" />
            <input v-model="setup.notation" placeholder="内容" class="w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-sm" />
            <input v-model="setup.notes" placeholder="メモ" class="w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-sm" />
          </div>
        </div>

        <label class="block space-y-1 text-sm">
          <span class="text-[var(--muted)]">メモ</span>
          <textarea v-model="form.notes" rows="3" class="w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2" />
        </label>
      </div>

      <div class="flex gap-2 border-t border-[var(--line)] p-4">
        <button type="button" class="flex-1 rounded-xl border border-[var(--line)] py-2" @click="comboStore.closeEditor()">キャンセル</button>
        <button type="button" class="flex-1 rounded-xl bg-[var(--accent)] py-2 font-medium text-[#1a1404]" @click="save">保存</button>
      </div>
    </div>
  </div>
</template>
