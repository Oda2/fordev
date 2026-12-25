import type { Tool } from './data/tools'
import { categoryMap } from './categories'

/** Removes accents and lowercases text for accent-insensitive search. */
export function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/** Splits the query into terms (AND): "fonte mono" -> ["fonte", "mono"]. */
export function tokenize(query: string): string[] {
  return normalize(query).split(/\s+/).filter(Boolean)
}

/** Normalized text used to match name, description and category. */
export function buildHaystack(tool: Tool): string {
  return normalize(
    `${tool.name} ${tool.description} ${tool.category} ${tool.subcategory} ${tool.type}`,
  )
}

/**
 * Checks that every term appears in the text and computes a simple relevance
 * score (name weighs more than description).
 */
export function scoreTool(tool: Tool, tokens: string[]): number {
  if (tokens.length === 0) return 0
  const name = normalize(tool.name)
  const description = normalize(tool.description)
  const category = normalize(tool.category)
  const subcategory = normalize(tool.subcategory)
  const haystack = buildHaystack(tool)

  if (!tokens.every((token) => haystack.includes(token))) return -1

  let score = 0
  for (const token of tokens) {
    if (name.startsWith(token)) score += 8
    else if (name.includes(token)) score += 5

    if (description.includes(token)) score += 2
    if (category.includes(token)) score += 1
    if (subcategory.includes(token)) score += 1
  }
  return score
}

/** Free-text search used by the need-based guide. */
export function matchesText(tool: Tool, query: string): boolean {
  const tokens = tokenize(query)
  if (tokens.length === 0) return true
  const haystack = buildHaystack(tool)
  return tokens.every((token) => haystack.includes(token))
}

export interface TextSegment {
  text: string
  match: boolean
}

/**
 * Splits text into segments, highlighting chunks that match the terms
 * while ignoring case and accents.
 */
export function highlightSegments(text: string, tokens: string[]): TextSegment[] {
  if (!text || tokens.length === 0) return [{ text, match: false }]

  const normalizedChars: string[] = []
  const originalIndexes: number[] = []

  for (let i = 0; i < text.length; i++) {
    const normalized = normalize(text[i])
    for (const char of normalized) {
      normalizedChars.push(char)
      originalIndexes.push(i)
    }
  }

  const normalizedText = normalizedChars.join('')
  const mask: boolean[] = Array.from({ length: text.length }, () => false)

  for (const token of tokens) {
    if (!token) continue
    let from = 0
    while (from <= normalizedText.length - token.length) {
      const found = normalizedText.indexOf(token, from)
      if (found === -1) break
      const start = originalIndexes[found]
      const end = originalIndexes[found + token.length - 1]
      for (let i = start; i <= end; i++) mask[i] = true
      from = found + token.length
    }
  }

  if (!mask.some(Boolean)) return [{ text, match: false }]

  const segments: TextSegment[] = []
  let currentMatch = mask[0]
  let start = 0

  for (let i = 1; i <= text.length; i++) {
    if (i === text.length || mask[i] !== currentMatch) {
      segments.push({ text: text.slice(start, i), match: currentMatch })
      start = i
      currentMatch = mask[i] ?? false
    }
  }
  return segments
}

/** Category description, for placeholders/SEO if needed. */
export function categoryDescription(categoryName: string): string {
  return categoryMap[categoryName]?.description ?? ''
}
