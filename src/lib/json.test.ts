import { describe, expect, it } from 'vitest'
import {
  buildJsonRows,
  collectContainerIds,
  formatJson,
  getJsonKind,
  parseJson,
} from './json'

describe('json parsing and formatting', () => {
  it('parses valid JSON including primitives', () => {
    const result = parseJson('{"nome":"ForDev","itens":[1,true,null]}')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value).toEqual({ nome: 'ForDev', itens: [1, true, null] })
    }
    expect(parseJson('"texto"').ok).toBe(true)
    expect(parseJson('42').ok).toBe(true)
  })

  it('reports line and column for invalid JSON', () => {
    const result = parseJson('{\n  "nome": "ForDev",\n  "itens": [1, 2,\n}')
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error.message).not.toBe('')
      expect(result.error.line).toBeGreaterThan(0)
      expect(result.error.column).toBeGreaterThan(0)
    }
  })

  it('rejects empty input', () => {
    const result = parseJson('   ')
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error.message).toContain('vazio')
  })

  it('formats with indentation and minifies', () => {
    const value = { a: 1, b: [true, null] }
    expect(formatJson(value, 2)).toBe('{\n  "a": 1,\n  "b": [\n    true,\n    null\n  ]\n}')
    expect(formatJson(value, 4)).toContain('\n    "a": 1')
    expect(formatJson(value, '\t')).toContain('\n\t"a": 1')
    expect(formatJson(value, 2, true)).toBe('{"a":1,"b":[true,null]}')
  })
})

describe('json viewer tree', () => {
  const value = { nome: 'ForDev', itens: [1, { ativo: true }], vazio: [] }

  it('identifies JSON value kinds', () => {
    expect(getJsonKind(null)).toBe('null')
    expect(getJsonKind([])).toBe('array')
    expect(getJsonKind({})).toBe('object')
    expect(getJsonKind('x')).toBe('string')
    expect(getJsonKind(1)).toBe('number')
    expect(getJsonKind(false)).toBe('boolean')
  })

  it('keeps collapsed containers as a single row', () => {
    const { rows } = buildJsonRows(value, new Set())
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      kind: 'object',
      expandable: true,
      expanded: false,
      childCount: 3,
    })
  })

  it('expands containers and emits closing rows', () => {
    const { rows } = buildJsonRows(value, new Set(['$', '$/itens', '$/itens#1']))
    expect(rows[0]).toMatchObject({ kind: 'object', expanded: true })
    expect(rows.some((row) => row.key === 'nome' && row.value === 'ForDev')).toBe(true)
    expect(rows.some((row) => row.key === 'ativo' && row.value === true)).toBe(true)
    expect(rows.filter((row) => row.kind === 'close')).toHaveLength(3)
    expect(rows.find((row) => row.key === 'vazio')).toMatchObject({
      kind: 'array',
      expandable: false,
      childCount: 0,
    })
  })

  it('collects all expandable container ids', () => {
    expect(collectContainerIds(value).sort()).toEqual(
      ['$', '$/itens', '$/itens#1'].sort(),
    )
  })
})
