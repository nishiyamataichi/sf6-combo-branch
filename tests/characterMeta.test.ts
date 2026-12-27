import { describe, expect, it } from 'vitest'
import { characterAccent } from '@/constants/characterColors'
import { characterDisplayName } from '@/constants/characterNames'

describe('characterDisplayName', () => {
  it('returns Japanese names and falls back to slug', () => {
    expect(characterDisplayName('chun-li')).toBe('春麗')
    expect(characterDisplayName('gouki')).toBe('豪鬼')
    expect(characterDisplayName('a.k.i')).toBe('A.K.I.')
    expect(characterDisplayName('JP')).toBe('JP')
    expect(characterDisplayName('unknown-fighter')).toBe('unknown-fighter')
  })
})

describe('characterAccent', () => {
  it('returns a color for known slugs including JP', () => {
    expect(characterAccent('arjun')).toMatch(/^#/)
    expect(characterAccent('JP')).toBe(characterAccent('jp'))
    expect(characterAccent('missing')).toBe('#7dd3fc')
  })
})
