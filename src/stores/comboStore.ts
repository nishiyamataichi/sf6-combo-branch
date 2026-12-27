import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { SAMPLE_ALIASES, SAMPLE_GROUPS, SAMPLE_NODES, SAMPLE_SETUPS } from '@/data/sampleCombos'
import { collectConditions, groupMatchesConditions } from '@/lib/comboTree'
import { createId, nowIso, readStorage, writeStorage } from '@/lib/storage'
import { DEFAULT_CONDITION_CHIPS, type ComboGroup, type ComboNode, type MoveAlias, type Setup } from '@/types'
import { useCharacterStore } from './characterStore'

const STORAGE_KEY = 'sf6combo.combos'
const SEEDED_KEY = 'sf6combo.seeded'

interface ComboPersist {
  groups: ComboGroup[]
  nodes: ComboNode[]
  setups: Setup[]
  aliases: MoveAlias[]
}

function loadInitial(): ComboPersist {
  const seeded = readStorage<boolean>(SEEDED_KEY, false)
  const stored = readStorage<ComboPersist | null>(STORAGE_KEY, null)

  if (stored && Array.isArray(stored.groups)) {
    return {
      groups: stored.groups ?? [],
      nodes: stored.nodes ?? [],
      setups: stored.setups ?? [],
      aliases: stored.aliases ?? [],
    }
  }

  if (!seeded) {
    writeStorage(SEEDED_KEY, true)
    return {
      groups: SAMPLE_GROUPS,
      nodes: SAMPLE_NODES,
      setups: SAMPLE_SETUPS,
      aliases: SAMPLE_ALIASES,
    }
  }

  return { groups: [], nodes: [], setups: [], aliases: [] }
}

export const useComboStore = defineStore('combo', () => {
  const characterStore = useCharacterStore()
  const initial = loadInitial()

  const groups = ref<ComboGroup[]>(initial.groups)
  const nodes = ref<ComboNode[]>(initial.nodes)
  const setups = ref<Setup[]>(initial.setups)
  const aliases = ref<MoveAlias[]>(initial.aliases)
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

  const characterSetups = computed(() =>
    setups.value.filter((setup) => setup.characterSlug === characterStore.selectedSlug),
  )

  const characterAliases = computed(() =>
    aliases.value.filter((alias) => alias.characterSlug === characterStore.selectedSlug),
  )

  const conditionChips = computed(() =>
    collectConditions(characterGroups.value, characterNodes.value, [...DEFAULT_CONDITION_CHIPS]),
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
      setups: setups.value,
      aliases: aliases.value,
    } satisfies ComboPersist)
  }

  watch([groups, nodes, setups, aliases], persist, { deep: true })

  function nodesForGroup(groupId: string): ComboNode[] {
    return nodes.value.filter((node) => node.groupId === groupId)
  }

  function setupsForGroup(groupId: string): Setup[] {
    return setups.value.filter((setup) => setup.groupId === groupId)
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
    setups: Array<Omit<Setup, 'characterSlug' | 'groupId'> & { id?: string }>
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
      groupId = createId('group')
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
      id: node.id && previousNodeIds.has(node.id) ? node.id : createId('node'),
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

    const nextSetups: Setup[] = payload.setups.map((setup) => ({
      id: setup.id ?? createId('setup'),
      characterSlug: slug,
      groupId,
      nodeId: setup.nodeId ? (idMap.get(setup.nodeId) ?? setup.nodeId) : null,
      title: setup.title,
      notation: setup.notation,
      conditions: setup.conditions,
      notes: setup.notes,
    }))

    setups.value = [...setups.value.filter((setup) => setup.groupId !== groupId), ...nextSetups]
    persist()
    closeEditor()
  }

  function deleteGroup(groupId: string): void {
    groups.value = groups.value.filter((group) => group.id !== groupId)
    nodes.value = nodes.value.filter((node) => node.groupId !== groupId)
    setups.value = setups.value.filter((setup) => setup.groupId !== groupId)
    persist()
  }

  function saveAlias(payload: { id?: string; alias: string; target: string }): void {
    const slug = characterStore.selectedSlug
    if (payload.id) {
      aliases.value = aliases.value.map((item) =>
        item.id === payload.id ? { ...item, alias: payload.alias, target: payload.target } : item,
      )
    } else {
      aliases.value = [
        ...aliases.value,
        {
          id: createId('alias'),
          characterSlug: slug,
          alias: payload.alias,
          target: payload.target,
        },
      ]
    }
    persist()
  }

  function deleteAlias(aliasId: string): void {
    aliases.value = aliases.value.filter((alias) => alias.id !== aliasId)
    persist()
  }

  function resetSamples(): void {
    groups.value = SAMPLE_GROUPS
    nodes.value = SAMPLE_NODES
    setups.value = SAMPLE_SETUPS
    aliases.value = SAMPLE_ALIASES
    writeStorage(SEEDED_KEY, true)
    persist()
  }

  return {
    groups,
    nodes,
    setups,
    aliases,
    selectedConditions,
    editorOpen,
    editingGroupId,
    editingGroup,
    characterGroups,
    characterNodes,
    characterSetups,
    characterAliases,
    conditionChips,
    visibleGroups,
    nodesForGroup,
    setupsForGroup,
    toggleCondition,
    clearConditions,
    openCreate,
    openEdit,
    closeEditor,
    saveGroup,
    deleteGroup,
    saveAlias,
    deleteAlias,
    resetSamples,
  }
})
