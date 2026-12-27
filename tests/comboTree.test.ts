import { describe, expect, it } from 'vitest'
import {
  buildComboTree,
  filterTree,
  groupMatchesConditions,
  nodeMatchesConditions,
} from '@/lib/comboTree'
import { makeNode } from './helpers'

const nodes = [
  makeNode({ id: 'root', notation: '屈中P', order: 0 }),
  makeNode({ id: 'link', parentId: 'root', notation: '屈中K', order: 0 }),
  makeNode({ id: 'nogauge', parentId: 'link', notation: '弱 サンライズ', order: 0, conditions: ['ノーゲージ'] }),
  makeNode({ id: 'cr', parentId: 'link', notation: 'CR > 屈中P', order: 1, conditions: ['CR'] }),
  makeNode({ id: 'sa3', parentId: 'link', notation: 'SA3', order: 2, conditions: ['SA3'] }),
]

describe('buildComboTree', () => {
  it('builds a shared trunk and branches after the common route', () => {
    const tree = buildComboTree(nodes)
    expect(tree).toHaveLength(1)
    expect(tree[0]?.node.id).toBe('root')
    expect(tree[0]?.shared).toBe(true)
    expect(tree[0]?.children[0]?.node.id).toBe('link')
    expect(tree[0]?.children[0]?.shared).toBe(true)
    expect(tree[0]?.children[0]?.children.map((child) => child.node.id)).toEqual(['nogauge', 'cr', 'sa3'])
    expect(tree[0]?.children[0]?.children.every((child) => child.shared)).toBe(false)
  })
})

describe('condition filtering', () => {
  it('keeps unconditional nodes and matching branches', () => {
    expect(nodeMatchesConditions(nodes[0]!, ['CR'])).toBe(true)
    expect(nodeMatchesConditions(nodes[3]!, ['CR'])).toBe(true)
    expect(nodeMatchesConditions(nodes[2]!, ['CR'])).toBe(false)

    const filtered = filterTree(buildComboTree(nodes), ['CR'])
    expect(filtered[0]?.children[0]?.children.map((child) => child.node.id)).toEqual(['cr'])
  })

  it('shows a group when a tag or node condition matches', () => {
    expect(groupMatchesConditions(['ノーゲージ', 'CR'], nodes, ['CR'])).toBe(true)
    expect(groupMatchesConditions(['ノーゲージ'], nodes, ['画面端'])).toBe(false)
    expect(groupMatchesConditions([], nodes, [])).toBe(true)
  })
})
