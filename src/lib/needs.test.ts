import { describe, expect, it } from 'vitest'
import { categoryMap } from './categories'
import { tools } from './data/tools'
import { getNeedCount, getNeedTools, needs } from './needs'

describe('need-based guide', () => {
  it('has unique, well-described goals', () => {
    expect(needs.length).toBeGreaterThan(0)
    expect(new Set(needs.map((need) => need.id)).size).toBe(needs.length)

    for (const need of needs) {
      expect(need.title.trim()).not.toBe('')
      expect(need.description.trim()).not.toBe('')
      expect(need.icon).toBeTruthy()
      expect(categoryMap[need.category]).toBeDefined()
    }
  })

  it('recommends at least one tool for every need', () => {
    for (const need of needs) {
      const recommended = getNeedTools(need)
      expect(recommended.length).toBeGreaterThan(0)
      expect(getNeedCount(need)).toBe(recommended.length)
      expect(new Set(recommended.map((tool) => tool.id)).size).toBe(recommended.length)
    }
  })

  it('curated lists only reference existing tools', () => {
    const names = new Set(tools.map((tool) => tool.name))

    for (const need of needs) {
      if (!need.toolNames) continue
      for (const name of need.toolNames) {
        expect(names.has(name), `${need.id} references "${name}"`).toBe(true)
      }
      expect(getNeedCount(need)).toBe(need.toolNames.length)
    }
  })
})
