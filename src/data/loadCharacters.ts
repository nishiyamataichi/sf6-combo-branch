import { characterDisplayName } from '@/constants/characterNames'
import type { Character } from '@/types'

const characterModules = import.meta.glob('./generated/*.json', {
  eager: true,
  import: 'default',
})

function isCharacter(value: unknown): value is Character {
  if (!value || typeof value !== 'object') {
    return false
  }
  const record = value as Record<string, unknown>
  return (
    typeof record.slug === 'string' &&
    typeof record.name === 'string' &&
    typeof record.officialFrameUrl === 'string' &&
    Array.isArray(record.moves)
  )
}

export function loadCharacters(): Character[] {
  const characters: Character[] = []

  for (const [path, mod] of Object.entries(characterModules)) {
    if (path.endsWith('/index.json') || path.endsWith('\\index.json')) {
      continue
    }
    if (isCharacter(mod)) {
      characters.push({
        ...mod,
        name: characterDisplayName(mod.slug),
      })
    }
  }

  return characters.sort((a, b) => a.slug.localeCompare(b.slug, 'en'))
}
