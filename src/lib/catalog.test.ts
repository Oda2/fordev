import { describe, expect, it } from 'vitest'
import { categoryOrder, subcategoryOrder, tools } from './data/tools'
import {
  categories,
  categoryCounts,
  categoryMap,
  groupToolsBySubcategory,
  TOTAL_CATEGORIES,
  TOTAL_TOOLS,
  toolsByCategory,
} from './categories'

describe('tool catalog', () => {
  it('loads all 458 tools across 10 categories', () => {
    expect(TOTAL_TOOLS).toBe(458)
    expect(TOTAL_CATEGORIES).toBe(10)
    expect(tools).toHaveLength(TOTAL_TOOLS)
    expect(categories.map((category) => category.name)).toEqual([...categoryOrder])
  })

  it('has unique ids and subcategory groups', () => {
    expect(new Set(tools.map((tool) => tool.id)).size).toBe(tools.length)
    expect(subcategoryOrder['IA']).toContain('Código')
    expect(groupToolsBySubcategory('IA', toolsByCategory['IA']).length).toBeGreaterThan(1)
  })

  it('every tool has valid data', () => {
    for (const tool of tools) {
      expect(tool.name.trim()).not.toBe('')
      expect(tool.description.trim()).not.toBe('')
      expect(tool.category).toBeTruthy()
      expect(tool.subcategory).toBeTruthy()
      expect(tool.url).toMatch(/^https?:\/\//)
      expect(categoryMap[tool.category]).toBeDefined()
      expect(subcategoryOrder[tool.category]).toContain(tool.subcategory)
      expect(tool.id).toMatch(/^[a-z0-9-]+$/)
    }
  })

  it('keeps category counts and metadata consistent', () => {
    const total = Object.values(categoryCounts).reduce((sum, count) => sum + count, 0)
    expect(total).toBe(TOTAL_TOOLS)

    for (const category of categories) {
      const list = toolsByCategory[category.name]
      expect(list.length).toBe(categoryCounts[category.name])
      expect(list.every((tool) => tool.category === category.name)).toBe(true)
      expect(category.description.trim()).not.toBe('')
      expect(category.icon).toBeTruthy()
      expect(category.color).toMatch(/^#[0-9a-f]{6}$/i)
    }
  })
})
