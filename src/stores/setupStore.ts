import { defineStore } from 'pinia'
import { loadSetupPersist } from '@/lib/branchSeeds'
import { DEFAULT_CONDITION_CHIPS } from '@/types'
import { createBranchStoreState } from './createBranchStore'

export const useSetupStore = defineStore('setup', () =>
  createBranchStoreState({
    storageKey: 'sf6combo.setups',
    loadInitial: loadSetupPersist,
    extraChips: [...DEFAULT_CONDITION_CHIPS, '安全飛び'],
    groupIdPrefix: 'setup',
    nodeIdPrefix: 'setup_node',
  }),
)
