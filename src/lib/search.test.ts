import { describe, expect, it } from 'vitest'
import { tools } from './data/tools'
import {
  buildHaystack,
  highlightSegments,
  matchesText,
  normalize,
  scoreTool,
  tokenize,
} from './search'

function toolByName(name: string) {
  const tool = tools.find((item) => item.name === name)
  if (!tool) throw new Error(`Tool not found: ${name}`)
  return tool
}

describe('normalization and tokens', () => {
  it('ignores accents and case', () => {
    expect(normalize('Fontes Monoespaçadas')).toBe('fontes monoespacadas')
    expect(normalize('Extensão Chrome')).toBe('extensao chrome')
  })

  it('splits the query into terms and drops extra whitespace', () => {
    expect(tokenize('  Fonte   Mono ')).toEqual(['fonte', 'mono'])
    expect(tokenize('   ')).toEqual([])
  })
})

describe('search scoring and filtering', () => {
  it('matches by name, description and category', () => {
    const gerador = toolByName('Gerador.dev.br')

    expect(scoreTool(gerador, tokenize('gerador'))).toBeGreaterThan(0)
    expect(scoreTool(gerador, tokenize('cpf'))).toBeGreaterThan(0)
    expect(scoreTool(gerador, tokenize('documentos'))).toBeGreaterThan(0)
    expect(buildHaystack(gerador)).toContain('gerador.dev.br')
  })

  it('requires every term to match', () => {
    const gerador = toolByName('Gerador.dev.br')

    expect(scoreTool(gerador, tokenize('gerador cpf'))).toBeGreaterThan(0)
    expect(scoreTool(gerador, tokenize('gerador termo-inexistente'))).toBe(-1)
    expect(scoreTool(gerador, tokenize('xyz'))).toBe(-1)
  })

  it('prioritizes name matches over description matches', () => {
    const fontSquirrel = toolByName('Font Squirrel')
    const nerdFonts = toolByName('Nerd Fonts')

    expect(scoreTool(fontSquirrel, tokenize('font'))).toBeGreaterThan(
      scoreTool(nerdFonts, tokenize('font')),
    )
  })

  it('finds CPF/CNPJ generators and monospaced font tools', () => {
    const cpfResults = tools.filter((tool) => scoreTool(tool, tokenize('cpf')) >= 0)
    expect(cpfResults.map((tool) => tool.name)).toEqual(
      expect.arrayContaining(['Gerador.dev.br', 'GeraDev', 'Faker BR (Extensão Chrome)']),
    )

    const monoResults = tools.filter(
      (tool) => scoreTool(tool, tokenize('fonte monoespacada')) >= 0,
    )
    expect(monoResults.length).toBeGreaterThan(0)
    expect(monoResults.every((tool) => tool.category === 'Fontes')).toBe(true)
  })

  it('matches free text for the need-based guide', () => {
    const bestJson = toolByName('BestJSON')

    expect(matchesText(bestJson, 'json')).toBe(true)
    expect(matchesText(bestJson, 'formatação')).toBe(true)
    expect(matchesText(bestJson, 'json api')).toBe(false)
    expect(matchesText(bestJson, '')).toBe(true)
  })
})

describe('search term highlighting', () => {
  it('highlights the right chunk ignoring accents', () => {
    expect(highlightSegments('Extensão Chrome', ['extensao'])).toEqual([
      { text: 'Extensão', match: true },
      { text: ' Chrome', match: false },
    ])
  })

  it('highlights multiple terms and preserves the original text', () => {
    const segments = highlightSegments('Fonte monoespaçada', ['fonte', 'mono'])
    expect(segments.filter((segment) => segment.match).map((segment) => segment.text)).toEqual([
      'Fonte',
      'mono',
    ])
    expect(segments.map((segment) => segment.text).join('')).toBe('Fonte monoespaçada')
  })

  it('returns the text untouched when nothing matches', () => {
    expect(highlightSegments('Cursor', ['fonte'])).toEqual([{ text: 'Cursor', match: false }])
    expect(highlightSegments('Cursor', [])).toEqual([{ text: 'Cursor', match: false }])
    expect(highlightSegments('', ['fonte'])).toEqual([{ text: '', match: false }])
  })
})
