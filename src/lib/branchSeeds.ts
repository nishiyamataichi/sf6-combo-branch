import { SAMPLE_OKI_GROUPS, SAMPLE_OKI_NODES } from '@/data/sampleOki'
import { SAMPLE_SETUP_GROUPS, SAMPLE_SETUP_NODES } from '@/data/sampleSetups'
import { readStorage, writeStorage } from '@/lib/storage'
import type { ComboGroup, ComboNode } from '@/types'

export interface BranchPersist {
  groups: ComboGroup[]
  nodes: ComboNode[]
}

const SETUP_KEY = 'sf6combo.setups'
const SETUP_SEEDED_KEY = 'sf6combo.setupsSeeded'
const OKI_KEY = 'sf6combo.oki'
const OKI_SEEDED_KEY = 'sf6combo.okiSeeded'
const MIGRATED_KEY = 'sf6combo.okiMigratedFromSetups'

const OLD_OKI_SAMPLE_IDS = new Set(['sample_ingrid_oki_sunrise', 'sample_cammy_oki_arrow'])

function readBranch(key: string): BranchPersist | null {
  const stored = readStorage<BranchPersist | null>(key, null)
  if (!stored || !Array.isArray(stored.groups)) {
    return null
  }
  return {
    groups: stored.groups ?? [],
    nodes: stored.nodes ?? [],
  }
}

function seedIfNeeded(key: string, seededKey: string, sample: BranchPersist): BranchPersist {
  const stored = readBranch(key)
  if (stored) {
    return stored
  }
  if (!readStorage<boolean>(seededKey, false)) {
    writeStorage(seededKey, true)
    writeStorage(key, sample)
    return sample
  }
  return { groups: [], nodes: [] }
}

export function ensureBranchSeeds(): void {
  if (readStorage<boolean>(MIGRATED_KEY, false)) {
    return
  }

  const setups = seedIfNeeded(SETUP_KEY, SETUP_SEEDED_KEY, {
    groups: SAMPLE_SETUP_GROUPS,
    nodes: SAMPLE_SETUP_NODES,
  })

  const migratedGroups = setups.groups.filter((group) => OLD_OKI_SAMPLE_IDS.has(group.id))
  const migratedIds = new Set(migratedGroups.map((group) => group.id))
  const remainingSetups: BranchPersist = {
    groups: setups.groups.filter((group) => !migratedIds.has(group.id)),
    nodes: setups.nodes.filter((node) => !migratedIds.has(node.groupId)),
  }

  if (migratedGroups.length > 0) {
    const nextSetups =
      remainingSetups.groups.length === 0
        ? { groups: SAMPLE_SETUP_GROUPS, nodes: SAMPLE_SETUP_NODES }
        : remainingSetups
    writeStorage(SETUP_KEY, nextSetups)
    writeStorage(SETUP_SEEDED_KEY, true)
  }

  const existingOki = readBranch(OKI_KEY)
  if (!existingOki) {
    const oki =
      migratedGroups.length > 0
        ? {
            groups: migratedGroups,
            nodes: setups.nodes.filter((node) => migratedIds.has(node.groupId)),
          }
        : { groups: SAMPLE_OKI_GROUPS, nodes: SAMPLE_OKI_NODES }
    writeStorage(OKI_KEY, oki)
    writeStorage(OKI_SEEDED_KEY, true)
  }

  writeStorage(MIGRATED_KEY, true)
}

export function loadSetupPersist(): BranchPersist {
  ensureBranchSeeds()
  return seedIfNeeded(SETUP_KEY, SETUP_SEEDED_KEY, {
    groups: SAMPLE_SETUP_GROUPS,
    nodes: SAMPLE_SETUP_NODES,
  })
}

export function loadOkiPersist(): BranchPersist {
  ensureBranchSeeds()
  return seedIfNeeded(OKI_KEY, OKI_SEEDED_KEY, {
    groups: SAMPLE_OKI_GROUPS,
    nodes: SAMPLE_OKI_NODES,
  })
}
