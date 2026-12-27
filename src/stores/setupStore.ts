import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { SAMPLE_SETUP_GROUPS, SAMPLE_SETUP_NODES } from '@/data/sampleSetups'
import { collectConditions, groupMatchesConditions } from '@/lib/comboTree'
import { createId, nowIso, readStorage, writeStorage } from '@/lib/storage'
import { DEFAULT_CONDITION_CHIPS, type ComboGroup, type ComboNode } from '@/types'
import { useCharacterStore } from './characterStore'

const STORAGE_KEY = 'sf6combo.setups'
const SEEDED_KEY = 'sf6combo.setupsSeeded'

interface SetupPersist {
  groups: ComboGroup[]
  nodes: ComboNode[]
}

function loadInitial(): SetupPersist {
  const seeded = readStorage<boolean>(SEEDED_KEY, false)
  const stored = readStorage<SetupPersist | null>(STORAGE_KEY, null)

  if (stored && Array.isArray(stored.groups)) {
    return {
      groups: stored.groups ?? [],
      nodes: stored.nodes ?? [],
    }
  }

  if (!seeded) {
    writeStorage(SEEDED_KEY, true)
    return {
      groups: SAMPLE_SETUP_GROUPS,
      nodes: SAMPLE_SETUP_NODES,
    }
  }

  return { groups: [], nodes: [] }
}

export const useSetupStore = defineStore('setup', () => {
  const characterStore = useCharacterStore()
  const initial = loadInitial()

  const groups = ref<ComboGroup[]>(initial.groups)
  const nodes = ref<ComboNode[]>(initial.nodes)
  const selectedConditions = ref<string[]>([])
  const editorOpen = ref(false)
  const editingGroupId = ref<string | null>(null)

  const characterGroups = computed(() =>
    groups.value.filter((group) => group.characterSlug === characterStore.selectedSlug),
  )

  const characterNodes = computed(() => {
    const ids = new Set(characterGroups.value.map((group) => group.id))
    return nodes.value.filter((node) => ids.has(node.groupId))
  })

  const conditionChips = computed(() =>
    collectConditions(characterGroups.value, characterNodes.value, [...DEFAULT_CONDITION_CHIPS, '安全飛び']),
  )

  const visibleGroups = computed(() =>
    characterGroups.value.filter((group) => {
      const groupNodes = nodes.value.filter((node) => node.groupId === group.id)
      return groupMatchesConditions(group.tags, groupNodes, selectedConditions.value)
    }),
  )

  const editingGroup = computed(() =>
    groups.value.find((group) => group.id === editingGroupId.value) ?? null,
  )

  function persist(): void {
    writeStorage(STORAGE_KEY, {
      groups: groups.value,
      nodes: nodes.value,
    } satisfies SetupPersist)
  }

  watch([groups, nodes], persist, { deep: true })

  function nodesForGroup(groupId: string): ComboNode[] {
    return nodes.value.filter((node) => node.groupId === groupId)
  }

  function toggleCondition(condition: string): void {
    if (selectedConditions.value.includes(condition)) {
      selectedConditions.value = selectedConditions.value.filter((item) => item !== condition)
    } else {
      selectedConditions.value = [...selectedConditions.value, condition]
    }
  }

  function clearConditions(): void {
    selectedConditions.value = []
  }

  function openCreate(): void {
    editingGroupId.value = null
    editorOpen.value = true
  }

  function openEdit(groupId: string): void {
    editingGroupId.value = groupId
    editorOpen.value = true
  }

  function closeEditor(): void {
    editorOpen.value = false
    editingGroupId.value = null
  }

  function saveGroup(payload: {
    group: Omit<ComboGroup, 'id' | 'createdAt' | 'updatedAt' | 'characterSlug'> & { id?: string }
    nodes: Array<Omit<ComboNode, 'groupId'> & { id?: string }>
  }): void {
    const timestamp = nowIso()
    const slug = characterStore.selectedSlug
    let groupId = payload.group.id ?? editingGroupId.value

    if (groupId && groups.value.some((group) => group.id === groupId)) {
      groups.value = groups.value.map((group) =>
        group.id === groupId
          ? {
              ...group,
              title: payload.group.title,
              starter: payload.group.starter,
              situation: payload.group.situation,
              tags: payload.group.tags,
              notes: payload.group.notes,
              updatedAt: timestamp,
            }
          : group,
      )
    } else {
      groupId = createId('setup')
      groups.value = [
        ...groups.value,
        {
          id: groupId,
          characterSlug: slug,
          title: payload.group.title,
          starter: payload.group.starter,
          situation: payload.group.situation,
          tags: payload.group.tags,
          notes: payload.group.notes,
          createdAt: timestamp,
          updatedAt: timestamp,
        },
      ]
    }

    const previousNodeIds = new Set(nodesForGroup(groupId).map((node) => node.id))
    const nextNodes: ComboNode[] = payload.nodes.map((node, index) => ({
      id: node.id && previousNodeIds.has(node.id) ? node.id : createId('setup_node'),
      groupId,
      parentId: node.parentId,
      order: node.order ?? index,
      notation: node.notation,
      label: node.label,
      conditions: node.conditions,
      damage: node.damage,
      notes: node.notes,
    }))

    const idMap = new Map<string, string>()
    payload.nodes.forEach((node, index) => {
      if (node.id) {
        idMap.set(node.id, nextNodes[index]?.id ?? node.id)
      }
    })

    const remappedNodes = nextNodes.map((node) => ({
      ...node,
      parentId: node.parentId ? (idMap.get(node.parentId) ?? node.parentId) : null,
    }))

    nodes.value = [...nodes.value.filter((node) => node.groupId !== groupId), ...remappedNodes]
    persist()
    closeEditor()
  }

  function deleteGroup(groupId: string): void {
    groups.value = groups.value.filter((group) => group.id !== groupId)
    nodes.value = nodes.value.filter((node) => node.groupId !== groupId)
    persist()
  }

  return {
    groups,
    nodes,
    selectedConditions,
    editorOpen,
    editingGroupId,
    editingGroup,
    characterGroups,
    characterNodes,
    conditionChips,
    visibleGroups,
    nodesForGroup,
    toggleCondition,
    clearConditions,
    openCreate,
    openEdit,
    closeEditor,
    saveGroup,
    deleteGroup,
  }
})
