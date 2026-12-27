<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { Plus, X } from 'lucide-vue-next'
import { formatComboMove, formatComboNotation, moveMatchesComboQuery } from '@/lib/comboNotation'
import { useCharacterStore } from '@/stores/characterStore'
import { useComboStore } from '@/stores/comboStore'
import { DEFAULT_CONDITION_CHIPS, type ComboNode, type Setup } from '@/types'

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
  return formatComboNotation(text, currentMoves)
}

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
const moveQuery = ref('')
const newAlias = ref('')
const newAliasTarget = ref('')
const activeNodeId = ref(nodes.value[0]?.id ?? '')

function tempId(prefix: string): string {
  return `draft_${prefix}_${crypto.randomUUID()}`
}

function toDraftNode(node: ComboNode): DraftNode {
  return {
    id: node.id,
    parentId: node.parentId,
    order: node.order,
    notation: displayComboText(node.notation),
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
    notation: displayComboText(setup.notation),
    conditions: [...setup.conditions],
    notes: setup.notes ?? '',
  }
}

const moveSuggestions = computed(() => {
  const query = moveQuery.value.trim().toLowerCase()
  const moves = characterStore.selectedCharacter?.moves ?? []
  if (!query) {
    return moves.slice(0, 8)
  }
  return moves.filter((move) => moveMatchesComboQuery(move, query)).slice(0, 8)
})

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

function addNode(parentId: string | null): void {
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
  activeNodeId.value = node.id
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

function insertIntoActive(text: string): void {
  const node = nodes.value.find((item) => item.id === activeNodeId.value) ?? nodes.value[0]
  if (!node) {
    return
  }
  node.notation = node.notation ? `${node.notation} > ${text}` : text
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

function registerAlias(): void {
  const alias = newAlias.value.trim()
  const target = newAliasTarget.value.trim()
  if (!alias || !target) {
    return
  }
  comboStore.saveAlias({ alias, target })
  newAlias.value = ''
  newAliasTarget.value = ''
}

function emptyToNull(value: string): string | null {
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

function save(): void {
  if (!form.title.trim() || !form.starter.trim()) {
    alert('タイトルと始動を入力してください')
    return
  }
  if (nodes.value.some((node) => !node.notation.trim())) {
    alert('すべての分岐に技表記を入力してください')
    return
  }

  comboStore.saveGroup({
    group: {
      id: group?.id,
      title: form.title.trim(),
      starter: form.starter.trim(),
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
    <div class="flex max-h-[92vh] w-full max-w-3xl flex-col rounded-t-3xl border border-[var(--line)] bg-[#0d1528] md:rounded-3xl">
      <div class="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
        <h2 class="text-base font-semibold">{{ group ? 'コンボを編集' : 'コンボを追加' }}</h2>
        <button type="button" class="rounded-lg p-2 text-[var(--muted)]" @click="comboStore.closeEditor()">
          <X class="h-5 w-5" />
        </button>
      </div>

      <div class="space-y-4 overflow-y-auto px-4 py-4">
        <label class="block space-y-1 text-sm">
          <span class="text-[var(--muted)]">タイトル</span>
          <input v-model="form.title" class="w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2" />
        </label>
        <label class="block space-y-1 text-sm">
          <span class="text-[var(--muted)]">始動</span>
          <input v-model="form.starter" class="w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2" />
        </label>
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

        <div class="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-3">
          <p class="mb-2 text-sm text-[var(--muted)]">略称を選んで挿入 / その場で登録</p>
          <div class="mb-2 flex flex-wrap gap-2">
            <button
              v-for="alias in comboStore.characterAliases"
              :key="alias.id"
              type="button"
              class="rounded-full bg-[var(--panel-2)] px-3 py-1 text-xs"
              :title="alias.target"
              @click="insertIntoActive(alias.alias)"
            >
              {{ alias.alias }}
            </button>
          </div>
          <div class="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
            <input v-model="newAlias" placeholder="略称 例: CR / TC / 強ビーム" class="rounded-xl border border-[var(--line)] bg-[#0d1528] px-3 py-2 text-sm" />
            <input v-model="newAliasTarget" placeholder="正式名称や入力" class="rounded-xl border border-[var(--line)] bg-[#0d1528] px-3 py-2 text-sm" />
            <button type="button" class="rounded-xl border border-[var(--line)] px-3 py-2 text-sm" @click="registerAlias">略称登録</button>
          </div>
          <input
            v-model="moveQuery"
            placeholder="技名で検索（屈中K / しゃがみ中K など）"
            class="mt-2 w-full rounded-xl border border-[var(--line)] bg-[#0d1528] px-3 py-2 text-sm"
          />
          <div class="mt-2 flex flex-wrap gap-2">
            <button
              v-for="move in moveSuggestions"
              :key="move.id"
              type="button"
              class="rounded-lg border border-[var(--line)] px-2 py-1 text-left text-xs"
              @click="insertIntoActive(formatComboMove(move))"
            >
              {{ formatComboMove(move) }}
            </button>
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
            class="space-y-2 rounded-2xl border p-3"
            :class="activeNodeId === node.id ? 'border-[var(--accent)]' : 'border-[var(--line)]'"
            @click="activeNodeId = node.id"
          >
            <div class="grid gap-2 md:grid-cols-2">
              <input v-model="node.label" placeholder="ラベル" class="rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-sm" />
              <select v-model="node.parentId" class="rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-sm">
                <option :value="null">親なし（ルート）</option>
                <option v-for="parent in nodes.filter((item) => item.id !== node.id)" :key="parent.id" :value="parent.id">
                  親: {{ displayComboText(parent.notation) || parent.label || parent.id }}
                </option>
              </select>
            </div>
            <input v-model="node.notation" placeholder="技表記。略称可" class="w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-sm" />
            <div class="flex flex-wrap gap-2">
              <button
                v-for="chip in DEFAULT_CONDITION_CHIPS"
                :key="chip"
                type="button"
                class="rounded-full border px-2 py-0.5 text-[11px]"
                :class="node.conditions.includes(chip) ? 'border-[var(--accent-2)] text-[var(--accent-2)]' : 'border-[var(--line)]'"
                @click.stop="node.conditions = toggleTag(node.conditions, chip)"
              >
                {{ chip }}
              </button>
            </div>
            <input v-model="node.notes" placeholder="メモ" class="w-full rounded-xl border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-sm" />
            <div class="flex gap-2">
              <button type="button" class="text-xs text-[var(--accent-2)]" @click.stop="addNode(node.id)">子分岐を追加</button>
              <button type="button" class="text-xs text-[var(--bad)]" @click.stop="removeNode(node.id)">削除</button>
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
