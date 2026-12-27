import type { ComboNode, Move } from '@/types'

export function makeMove(overrides: Partial<Move> & Pick<Move, 'name' | 'category'>): Move {
  return {
    id: overrides.id ?? overrides.name,
    characterSlug: overrides.characterSlug ?? 'test',
    input: null,
    startup: null,
    active: null,
    recovery: null,
    onHit: null,
    onBlock: null,
    cancel: null,
    damage: null,
    scaling: null,
    driveGainOnHit: null,
    driveLossOnGuard: null,
    driveLossOnPunish: null,
    saGain: null,
    attribute: null,
    notes: null,
    startupFrames: null,
    onHitFrames: null,
    onBlockFrames: null,
    ...overrides,
  }
}

export function makeNode(overrides: Partial<ComboNode> & Pick<ComboNode, 'id'>): ComboNode {
  return {
    groupId: 'group',
    parentId: null,
    order: 0,
    notation: overrides.id,
    label: null,
    conditions: [],
    damage: null,
    notes: null,
    ...overrides,
  }
}
