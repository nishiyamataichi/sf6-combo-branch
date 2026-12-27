import type { ComboNode, ComboTreeNode } from '@/types'

export function buildComboTree(nodes: ComboNode[]): ComboTreeNode[] {
  const byParent = new Map<string | null, ComboNode[]>()

  for (const node of nodes) {
    const key = node.parentId
    const list = byParent.get(key) ?? []
    list.push(node)
    byParent.set(key, list)
  }

  for (const list of byParent.values()) {
    list.sort((a, b) => a.order - b.order || a.notation.localeCompare(b.notation, 'ja'))
  }

  const walk = (parentId: string | null, sharedChain: boolean): ComboTreeNode[] => {
    const children = byParent.get(parentId) ?? []
    return children.map((node) => {
      const nested = byParent.get(node.id) ?? []
      const shared = sharedChain && children.length === 1
      return {
        node,
        shared,
        children: walk(node.id, shared && nested.length === 1),
      }
    })
  }

  return walk(null, true)
}

export function collectConditions(groups: { tags: string[] }[], nodes: ComboNode[], extra: string[] = []): string[] {
  const set = new Set<string>(extra)
  for (const group of groups) {
    for (const tag of group.tags) {
      set.add(tag)
    }
  }
  for (const node of nodes) {
    for (const condition of node.conditions) {
      set.add(condition)
    }
  }
  return [...set]
}

export function nodeMatchesConditions(node: ComboNode, selected: string[]): boolean {
  if (selected.length === 0) {
    return true
  }
  if (node.conditions.length === 0) {
    return true
  }
  return selected.some((condition) => node.conditions.includes(condition))
}

export function filterTree(nodes: ComboTreeNode[], selected: string[]): ComboTreeNode[] {
  if (selected.length === 0) {
    return nodes
  }

  const visit = (items: ComboTreeNode[]): ComboTreeNode[] => {
    const kept: ComboTreeNode[] = []
    for (const item of items) {
      const children = visit(item.children)
      const selfMatch = nodeMatchesConditions(item.node, selected)
      if (selfMatch || children.length > 0) {
        kept.push({ ...item, children })
      }
    }
    return kept
  }

  return visit(nodes)
}

export function groupMatchesConditions(
  tags: string[],
  nodes: ComboNode[],
  selected: string[],
): boolean {
  if (selected.length === 0) {
    return true
  }
  if (selected.some((condition) => tags.includes(condition))) {
    return true
  }
  return nodes.some((node) => selected.some((condition) => node.conditions.includes(condition)))
}
