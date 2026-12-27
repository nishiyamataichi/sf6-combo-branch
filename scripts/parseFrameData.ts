import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseFrameMarkdown } from '../src/lib/parseFrameMarkdown.ts'
import type { Character } from '../src/types/index.ts'

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const frameDataDir = path.join(rootDir, 'frameData')
const outputDir = path.join(rootDir, 'src', 'data', 'generated')

async function main(): Promise<void> {
  await mkdir(outputDir, { recursive: true })

  const files = (await readdir(frameDataDir))
    .filter((file) => file.toLowerCase().endsWith('.md'))
    .sort((a, b) => a.localeCompare(b, 'en'))

  if (files.length === 0) {
    throw new Error(`frameData に .md ファイルがありません: ${frameDataDir}`)
  }

  const index: Array<Pick<Character, 'slug' | 'name' | 'officialFrameUrl' | 'sourceFile' | 'categories'> & { moveCount: number }> = []
  let warningCount = 0

  for (const file of files) {
    const markdown = await readFile(path.join(frameDataDir, file), 'utf8')
    const { character, warnings } = parseFrameMarkdown(markdown, file)

    for (const warning of warnings) {
      warningCount += 1
      console.warn(`[parse] ${warning.file}:${warning.line} ${warning.message}`)
    }

    await writeFile(
      path.join(outputDir, `${character.slug}.json`),
      `${JSON.stringify(character, null, 2)}\n`,
      'utf8',
    )

    index.push({
      slug: character.slug,
      name: character.name,
      officialFrameUrl: character.officialFrameUrl,
      sourceFile: character.sourceFile,
      categories: character.categories,
      moveCount: character.moves.length,
    })

    console.log(`[parse] ${character.slug}: ${character.moves.length} moves`)
  }

  await writeFile(
    path.join(outputDir, 'index.json'),
    `${JSON.stringify({ generatedAt: new Date().toISOString(), characters: index }, null, 2)}\n`,
    'utf8',
  )

  console.log(`[parse] ${index.length} characters written to src/data/generated (${warningCount} warnings)`)
}

await main()
