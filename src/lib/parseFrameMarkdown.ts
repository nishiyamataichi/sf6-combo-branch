import type { Character, Move, NullableText } from '../types/index.ts'

const TABLE_HEADERS = [
  '技名',
  '入力/分類',
  '発生',
  '持続',
  '硬直',
  'ヒット硬直差',
  'ガード硬直差',
  'キャンセル',
  'ダメージ',
  'コンボ補正値',
  'Dゲージ増加(ヒット)',
  'Dゲージ減少(ガード)',
  'Dゲージ減少(PC)',
  'SAゲージ増加',
  '属性',
  '備考',
] as const

const OFFICIAL_URL_RE =
  /https:\/\/www\.streetfighter\.com\/6\/ja-jp\/character\/[a-z0-9._-]+\/frame/i

export interface ParseWarning {
  file: string
  line: number
  message: string
}

export interface ParseResult {
  character: Character
  warnings: ParseWarning[]
}

export function emptyToNull(value: string): NullableText {
  const trimmed = value.trim()
  if (trimmed === '' || trimmed === '-' || trimmed === '－') {
    return null
  }
  return trimmed
}

export function parseIntegerFrame(value: NullableText): number | null {
  if (value === null) {
    return null
  }
  if (/^[+-]?\d+$/.test(value)) {
    return Number(value)
  }
  return null
}

export function formatCharacterName(slug: string): string {
  if (slug.includes('.')) {
    return slug
      .split('.')
      .filter(Boolean)
      .map((part) => part.toUpperCase())
      .join('.')
  }
  return slug.charAt(0).toUpperCase() + slug.slice(1)
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim()
  const inner = trimmed.startsWith('|') ? trimmed.slice(1) : trimmed
  const withoutEnd = inner.endsWith('|') ? inner.slice(0, -1) : inner
  return withoutEnd.split('|').map((cell) => cell.trim())
}

function isSeparatorRow(cells: string[]): boolean {
  return cells.every((cell) => /^:?-{3,}:?$/.test(cell.replace(/\s/g, '')))
}

function isHeaderRow(cells: string[]): boolean {
  return cells[0] === '技名' && cells.includes('発生')
}

function makeMoveId(slug: string, category: string, index: number, name: string): string {
  const safeName = name.replace(/\s+/g, '_')
  return `${slug}::${category}::${index}::${safeName}`
}

export function parseFrameMarkdown(markdown: string, sourceFile: string): ParseResult {
  const slug = sourceFile.replace(/\.md$/i, '')
  const lines = markdown.replace(/^\uFEFF/, '').split(/\r?\n/)
  const warnings: ParseWarning[] = []
  const moves: Move[] = []
  const categories: string[] = []

  let officialFrameUrl = `https://www.streetfighter.com/6/ja-jp/character/${slug}/frame`
  let sourceNote: NullableText = null
  let category = '未分類'
  let inTable = false
  let moveIndex = 0

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? ''
    const lineNo = i + 1
    const urlMatch = line.match(OFFICIAL_URL_RE)
    if (urlMatch) {
      officialFrameUrl = urlMatch[0]
    }
    if (line.startsWith('- 備考:')) {
      sourceNote = emptyToNull(line.replace(/^- 備考:\s*/, ''))
    }

    const heading = line.match(/^##\s+(.+)$/)
    if (heading?.[1]) {
      category = heading[1].trim()
      if (!categories.includes(category)) {
        categories.push(category)
      }
      inTable = false
      continue
    }

    if (!line.trim().startsWith('|')) {
      inTable = false
      continue
    }

    const cells = splitTableRow(line)
    if (isHeaderRow(cells)) {
      inTable = true
      if (cells.length !== TABLE_HEADERS.length) {
        warnings.push({
          file: sourceFile,
          line: lineNo,
          message: `表ヘッダーの列数が ${TABLE_HEADERS.length} ではありません (${cells.length})`,
        })
      }
      continue
    }

    if (!inTable) {
      continue
    }

    if (isSeparatorRow(cells)) {
      continue
    }

    if (!line.trim().endsWith('|') || cells.length < TABLE_HEADERS.length) {
      warnings.push({
        file: sourceFile,
        line: lineNo,
        message: '途中で切れた表行のため読み飛ばしました',
      })
      continue
    }

    const name = emptyToNull(cells[0] ?? '')
    if (!name) {
      warnings.push({
        file: sourceFile,
        line: lineNo,
        message: '技名が空のため読み飛ばしました',
      })
      continue
    }

    const startup = emptyToNull(cells[2] ?? '')
    const onHit = emptyToNull(cells[5] ?? '')
    const onBlock = emptyToNull(cells[6] ?? '')

    const move: Move = {
      id: makeMoveId(slug, category, moveIndex, name),
      characterSlug: slug,
      category,
      name,
      input: emptyToNull(cells[1] ?? ''),
      startup,
      active: emptyToNull(cells[3] ?? ''),
      recovery: emptyToNull(cells[4] ?? ''),
      onHit,
      onBlock,
      cancel: emptyToNull(cells[7] ?? ''),
      damage: emptyToNull(cells[8] ?? ''),
      scaling: emptyToNull(cells[9] ?? ''),
      driveGainOnHit: emptyToNull(cells[10] ?? ''),
      driveLossOnGuard: emptyToNull(cells[11] ?? ''),
      driveLossOnPunish: emptyToNull(cells[12] ?? ''),
      saGain: emptyToNull(cells[13] ?? ''),
      attribute: emptyToNull(cells[14] ?? ''),
      notes: emptyToNull(cells[15] ?? ''),
      startupFrames: parseIntegerFrame(startup),
      onHitFrames: parseIntegerFrame(onHit),
      onBlockFrames: parseIntegerFrame(onBlock),
    }

    moves.push(move)
    moveIndex += 1
  }

  const character: Character = {
    slug,
    name: formatCharacterName(slug),
    officialFrameUrl,
    sourceFile,
    sourceNote,
    categories,
    moves,
  }

  return { character, warnings }
}
