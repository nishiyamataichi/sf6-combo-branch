import { defineStore } from 'pinia'
import { loadOkiPersist } from '@/lib/branchSeeds'
import { DEFAULT_CONDITION_CHIPS } from '@/types'
import { createBranchStoreState } from './createBranchStore'

export const useOkiStore = defineStore('oki', () =>
  createBranchStoreState({
    storageKey: 'sf6combo.oki',
    loadInitial: loadOkiPersist,
    extraChips: [...DEFAULT_CONDITION_CHIPS, '安全飛び', 'リバーサル'],
    groupIdPrefix: 'oki',
    nodeIdPrefix: 'oki_node',
  }),
)
