import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SAMPLE_OKI_GROUPS } from '@/data/sampleOki'
import { SAMPLE_SETUP_GROUPS } from '@/data/sampleSetups'
import { loadOkiPersist, loadSetupPersist } from '@/lib/branchSeeds'

function createMemoryStorage(): Storage {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear() {
      store.clear()
    },
    getItem(key: string) {
      return store.get(key) ?? null
    },
    key(index: number) {
      return [...store.keys()][index] ?? null
    },
    removeItem(key: string) {
      store.delete(key)
    },
    setItem(key: string, value: string) {
      store.set(key, value)
    },
  }
}

describe('branchSeeds', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('seeds setup and oki samples independently', () => {
    const setups = loadSetupPersist()
    const oki = loadOkiPersist()

    expect(setups.groups.map((group) => group.id)).toEqual(SAMPLE_SETUP_GROUPS.map((group) => group.id))
    expect(oki.groups.map((group) => group.id)).toEqual(SAMPLE_OKI_GROUPS.map((group) => group.id))
  })

  it('moves old oki samples out of setups', () => {
    localStorage.setItem(
      'sf6combo.setups',
      JSON.stringify({
        groups: SAMPLE_OKI_GROUPS,
        nodes: [],
      }),
    )
    localStorage.setItem('sf6combo.setupsSeeded', 'true')

    const setups = loadSetupPersist()
    const oki = loadOkiPersist()

    expect(oki.groups.map((group) => group.id)).toEqual(SAMPLE_OKI_GROUPS.map((group) => group.id))
    expect(setups.groups.map((group) => group.id)).toEqual(SAMPLE_SETUP_GROUPS.map((group) => group.id))
  })
})
