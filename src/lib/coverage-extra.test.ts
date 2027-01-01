import { describe, expect, it, vi } from 'vitest'
import { icons } from './icons'
import { internalTools, internalSubTools, getInternalSubTool } from './tools'
import { groupToolsBySubcategory } from './categories'
import { categoryDescription, highlightSegments, matchesText, scoreTool } from './search'
import { buildJsonRows, collectContainerIds, parseJson } from './json'
import { describePdfError, formatFileSize } from './pdf'
import {
  buildEmailPayload, buildPhonePayload, buildPixPayload, buildTelegramPayload,
  buildWhatsAppPayload, buildWifiPayload, crc16, escapeWifi, fixPixCrc,
  normalizePixRaw, normalizeUrl, validatePixPayload,
} from './qr'
import type { Tool } from './data/tools'

const tool = (over: Partial<Tool> = {}): Tool => ({
  id: 'x', category: 'IA', subcategory: 'Código', type: 'App',
  name: 'ForDev AI', url: 'https://example.com', description: 'Assistente de código',
  ...over,
})

describe('icons and internal tools', () => {
  it('every icon is non-empty svg path markup', () => {
    const entries = Object.entries(icons)
    expect(entries.length).toBeGreaterThan(30)
    for (const [, svg] of entries) expect(svg).toMatch(/<(path|circle|rect|line|polyline|polygon|ellipse)/)
  })
  it('internal tools are consistent and lookup works', () => {
    expect(internalTools.map((t) => t.id)).toEqual(['base64', 'json', 'qrcode', 'pdf'])
    expect(internalSubTools).toHaveLength(7)
    for (const sub of internalSubTools) {
      expect(sub.parent.subtools).toContainEqual(expect.objectContaining({ id: sub.id }))
      expect(getInternalSubTool(sub.id)).toBe(sub)
      expect(sub.keywords.length).toBeGreaterThan(0)
    }
    expect(getInternalSubTool('nope' as never)).toBeUndefined()
  })
})

describe('categories grouping', () => {
  it('orders known subcategories first, unknown after, empty list ok', () => {
    const list = [
      tool({ subcategory: 'Zzz Desconhecida' }),
      tool({ subcategory: 'Código' }),
      tool({ subcategory: 'Código' }),
      tool({ subcategory: 'Vídeo' }),
    ]
    const groups = groupToolsBySubcategory('IA', list)
    expect(groups.map((g) => g.name)).toEqual(['Código', 'Vídeo', 'Zzz Desconhecida'])
    expect(groups[0].tools).toHaveLength(2)
    expect(groupToolsBySubcategory('Categoria Inexistente', list).length).toBe(3)
    expect(groupToolsBySubcategory('IA', [])).toEqual([])
  })
})

describe('search extras', () => {
  it('scores, matches and describes', () => {
    expect(scoreTool(tool(), [])).toBe(0)
    expect(scoreTool(tool(), ['fordev'])).toBe(8)
    expect(scoreTool(tool(), ['codigo'])).toBeGreaterThan(0)
    expect(scoreTool(tool(), ['inexistente'])).toBe(-1)
    expect(scoreTool(tool({ name: 'XForDev' }), ['fordev'])).toBeGreaterThan(0)
    expect(matchesText(tool(), '')).toBe(true)
    expect(matchesText(tool(), 'assistente codigo')).toBe(true)
    expect(matchesText(tool(), 'assistente banana')).toBe(false)
    expect(categoryDescription('IA')).not.toBe('')
    expect(categoryDescription('Nada')).toBe('')
  })
  it('highlight segments edge cases', () => {
    expect(highlightSegments('', ['a'])).toEqual([{ text: '', match: false }])
    expect(highlightSegments('abc', [])).toEqual([{ text: 'abc', match: false }])
    expect(highlightSegments('abc', [''])).toEqual([{ text: 'abc', match: false }])
    expect(highlightSegments('abc', ['zzz'])).toEqual([{ text: 'abc', match: false }])
    const segs = highlightSegments('Código código', ['codigo'])
    expect(segs.filter((s) => s.match).map((s) => s.text)).toEqual(['Código', 'código'])
    expect(segs.map((s) => s.text).join('')).toBe('Código código')
  })
})

describe('json error paths', () => {
  const bad = [
    '{', '[', '{"a"}', '{"a":}', '{"a":1', '{"a":1,}', '{a:1}', '[1,]', '[1',
    '"abc', '"a\\x"', '"a\\u12zz"', '"a\\', '"a\nb"', 'tru', 'nul', 'fals',
    '-', '-x', '01x', '{"a":1} extra', '[1] [2]', '@', '', '   ',
    '{"a" 1}', '[1 2]', '{"a":1 "b":2}', '"\\u0041" x',
  ]
  it.each(bad)('rejects %j with message/line/column', (input) => {
    const r = parseJson(input)
    expect(r.ok).toBe(false)
    if (!r.ok) {
      expect(r.error.message).not.toBe('')
      if (input.trim()) {
        expect(r.error.line).toBeGreaterThan(0)
        expect(r.error.column).toBeGreaterThan(0)
      }
    }
  })
  it('accepts escapes, numbers, literals, nested empties', () => {
    for (const ok of ['"a\\n\\u0041\\/"', '-0.5e+10', 'true', 'false', 'null', '{}', '[]', '{"a":{},"b":[[]]}', ' 123 ']) {
      expect(parseJson(ok).ok, ok).toBe(true)
    }
  })
  it('custom translate is used', () => {
    const r = parseJson('', (k) => `T:${k}`)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error.message).toBe('T:json.errorEmpty')
    const r2 = parseJson('{', (k) => `T:${k}`)
    if (!r2.ok) expect(r2.error.message).toContain('T:')
  })
  it('rows truncation and limits', () => {
    const big = { a: [1, 2, 3, 4, 5], b: { c: 1 } }
    const all = buildJsonRows(big, new Set(['$', '$/a', '$/b']), 2000)
    expect(all.truncated).toBe(false)
    const limited = buildJsonRows(big, new Set(['$', '$/a', '$/b']), 3)
    expect(limited.truncated).toBe(true)
    expect(limited.rows.length).toBeLessThanOrEqual(3)
    expect(buildJsonRows(42, new Set()).rows[0]).toMatchObject({ kind: 'number', value: 42 })
    expect(buildJsonRows([], new Set()).rows[0]).toMatchObject({ kind: 'array', childCount: 0 })
    expect(buildJsonRows({}, new Set(['$'])).rows).toHaveLength(1)
    expect(collectContainerIds(42)).toEqual([])
    expect(collectContainerIds({ a: {} })).toEqual(['$'])
    expect(collectContainerIds({ a: { b: { c: {} } } }, 2)).toHaveLength(2)
    expect(collectContainerIds([[{ x: 1 }]])).toContain('$#0#0')
  })
})

describe('pdf extras', () => {
  it('sizes and errors', () => {
    expect(formatFileSize(-1)).toBe('—')
    expect(formatFileSize(Number.NaN)).toBe('—')
    expect(formatFileSize(Number.POSITIVE_INFINITY)).toBe('—')
    expect(formatFileSize(0)).toBe('0 B')
    expect(formatFileSize(1024)).toContain('KB')
    expect(formatFileSize(5 * 1024 ** 3)).toContain('GB')
    expect(formatFileSize(9 * 1024 ** 4)).toContain('GB')
    const coded = (code: string, msg = '') => Object.assign(new Error(msg), { code })
    expect(describePdfError(coded('FAILED', 'boom'), 'unlock', true)).toContain('boom')
    expect(describePdfError(coded('FAILED'), 'unlock', true)).toContain('Não foi possível')
    expect(describePdfError(coded('FAILED', 'senha errada'), 'unlock', true)).toContain('já está protegido')
    expect(describePdfError(null, 'unlock', false)).toContain('carregar o motor')
    expect(describePdfError('x', 'protect', false)).toContain('carregar o motor')
    expect(describePdfError({ code: 42 }, 'unlock', true)).toContain('carregar o motor')
    expect(describePdfError(coded('FAILED', 'boom'), 'unlock', true, (k, p) => `${k}:${p?.message}`)).toBe('pdf.errorFailedWithMessage:boom')
  })
})

describe('qr extras', () => {
  it('payload builders edge cases', () => {
    expect(escapeWifi('a;b,c:d"e\\f')).toBe('a\\;b\\,c\\:d\\"e\\\\f')
    expect(buildWifiPayload({ ssid: ' ' })).toBe('')
    expect(buildWifiPayload({ ssid: 'Rede', security: 'nopass', password: 'x', hidden: true })).toBe('WIFI:T:nopass;S:Rede;H:true;;')
    expect(buildWifiPayload({ ssid: 'Rede', security: 'WEP', password: 'p;1' })).toContain('P:p\\;1')
    expect(normalizeUrl('')).toBe('')
    expect(normalizeUrl(' example.com ')).toBe('https://example.com')
    expect(normalizeUrl('mailto:a@b.c')).toBe('mailto:a@b.c')
    expect(buildEmailPayload({ to: ' ' })).toBe('')
    expect(buildEmailPayload({ to: 'a@b.c' })).toBe('mailto:a@b.c')
    expect(buildEmailPayload({ to: 'a@b.c', subject: 'Oi mundo', body: 'linha 1' })).toContain('subject=Oi%20mundo&body=linha%201')
    expect(buildPhonePayload('')).toBe('')
    expect(buildPhonePayload('+')).toBe('')
    expect(buildPhonePayload('(11) 99999-0000')).toBe('tel:11999990000')
    expect(buildWhatsAppPayload({ phone: 'abc' })).toBe('')
    expect(buildWhatsAppPayload({ phone: '+55 11 99999-0000', message: 'olá' })).toContain('wa.me/5511999990000?text=')
    expect(buildTelegramPayload('')).toBe('')
    expect(buildTelegramPayload('https://t.me/x')).toBe('https://t.me/x')
    expect(buildTelegramPayload('@canal')).toBe('https://t.me/canal')
    expect(buildTelegramPayload('+55 11 99999-0000')).toBe('https://t.me/+5511999990000')
    expect(buildTelegramPayload('/canal')).toBe('https://t.me/canal')
    expect(buildTelegramPayload('canal')).toBe('https://t.me/canal')
  })
  it('pix validation and fixing', () => {
    const payload = buildPixPayload({ key: 'a@b.c', name: 'José Áé', city: 'São Paulo', amount: '10,50', txid: 'abc-123!' })
    expect(validatePixPayload(payload)).toEqual({ valid: true, crcOk: true })
    expect(buildPixPayload({ key: ' ' , name: '', city: ''})).toBe('')
    const minimal = buildPixPayload({ key: 'k', name: '', city: '', amount: 0 })
    expect(minimal).toContain('RECEBEDOR')
    expect(validatePixPayload(minimal).valid).toBe(true)
    expect(buildPixPayload({ key: 'k', name: 'N', city: 'C', amount: -5 })).not.toContain('540')
    expect(buildPixPayload({ key: 'k', name: 'N', city: 'C', amount: 'xyz' })).toBeTruthy()
    expect(validatePixPayload('')).toMatchObject({ valid: false })
    expect(validatePixPayload('1234')).toMatchObject({ valid: false })
    expect(validatePixPayload('00020199')).toMatchObject({ valid: false })
    expect(validatePixPayload('0002010102')).toMatchObject({ valid: false })
    expect(validatePixPayload(payload.slice(0, -4) + '0000')).toMatchObject({ valid: false, crcOk: false })
    expect(fixPixCrc('lixo')).toBe('')
    expect(fixPixCrc(payload.slice(0, -4) + '0000')).toBe(payload)
    expect(normalizePixRaw(' 000201\r\n\t6304ABCD ')).toBe('0002016304ABCD')
    expect(crc16('123456789')).toBe('29B1')
  })
})

describe('stores', () => {
  it('defaults without window', async () => {
    vi.resetModules()
    const { lang, theme } = await import('./stores')
    const { get } = await import('svelte/store')
    expect(get(lang)).toBe('pt-BR')
    expect(get(theme)).toBe('dark')
    lang.set('en'); theme.set('light')
    expect(get(lang)).toBe('en')
    expect(get(theme)).toBe('light')
  })
  it('reads localStorage when window exists', async () => {
    vi.resetModules()
    const store = new Map([['theme', 'light'], ['developer-tools-lang', 'es']])
    vi.stubGlobal('window', {})
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null })
    try {
      const { lang, theme } = await import('./stores')
      const { get } = await import('svelte/store')
      expect(get(theme)).toBe('light')
      expect(get(lang)).toBe('es')
    } finally { vi.unstubAllGlobals() }
  })
})

describe('pdfEngine', () => {
  it('caches engine and resets on failure', async () => {
    vi.resetModules()
    let calls = 0
    vi.doMock('@mssio/qpdf-wasm', () => ({
      createQpdf: async () => { calls++; return { id: calls } },
    }))
    const { getPdfEngine } = await import('./pdfEngine')
    const a = await getPdfEngine()
    const b = await getPdfEngine()
    expect(a).toBe(b)
    expect(calls).toBe(1)
    vi.doUnmock('@mssio/qpdf-wasm')
  })
})

describe('json scanner via generic native errors', () => {
  const inputs = [
    '{', '[1,', '{"a"}', '{"a":1', '{"a":1,}', '{a:1}', '[1 2]', '{"a" 1}',
    '"abc', '"a\\x"', '"a\\u12zz"', '"a\\', '"a\nb"', 'tru', '-', '@',
    '{"a":1} extra', 'truex', '[}', '{]', '[[[[', '{"a":[1,{"b":2}]}',
    '"\\u0041"', '-1.5e3', 'null', '{"a":{}}',
  ]
  it.each(inputs)('locates error in %j', (input) => {
    const spy = vi.spyOn(JSON, 'parse').mockImplementation(() => { throw new Error('generic failure') })
    try {
      const r = parseJson(input)
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.error.message).not.toBe('')
    } finally { spy.mockRestore() }
  })
  it('friendly messages for each native phrasing', () => {
    const cases: Array<[string, string]> = [
      ['Unexpected end of JSON input', 'terminou'],
      ["Expected property name or '}' in JSON at position 1", 'propriedade'],
      ["Expected ',' or '}' in JSON at position 1", 'Esperado'],
      ["Expected ',' or ']' in JSON at position 1", 'Esperado'],
      ["Expected ':' after property name in JSON at position 1", 'Esperado'],
      ['Unterminated string in JSON at position 1', 'terminada'],
      ['Bad control character in string literal in JSON at position 1', 'controle'],
      ['Unexpected token x in JSON at position 0', 'inesperado'],
      ['Something else (line 2 column 3)', 'Something else'],
      ['', 'inválido'],
    ]
    for (const [msg, expected] of cases) {
      const spy = vi.spyOn(JSON, 'parse').mockImplementation(() => { throw new Error(msg) })
      try {
        const r = parseJson('{"a":1}')
        expect(r.ok).toBe(false)
        if (!r.ok) expect(r.error.message).toContain(expected)
      } finally { spy.mockRestore() }
    }
  })
  it('non-Error throw and valid-but-located-null paths', () => {
    let spy = vi.spyOn(JSON, 'parse').mockImplementation(() => { throw 'boom' })
    try { expect(parseJson('{"a":1}').ok).toBe(false) } finally { spy.mockRestore() }
    spy = vi.spyOn(JSON, 'parse').mockImplementation(() => { throw new Error('Unexpected end of JSON input') })
    try {
      const r = parseJson('{"a":1}')
      if (!r.ok) expect(r.error.position).toBe(7)
    } finally { spy.mockRestore() }
  })
  it('pix structure branches', () => {
    expect(validatePixPayload('0002010')).toMatchObject({ valid: false })
    expect(validatePixPayload('000201XX02ab')).toMatchObject({ valid: false })
    expect(validatePixPayload('0002012699abc')).toMatchObject({ valid: false })
  })
})

describe('pdfEngine failure resets', () => {
  it('retries after load failure', async () => {
    vi.resetModules()
    let calls = 0
    vi.doMock('@mssio/qpdf-wasm', () => ({
      createQpdf: async () => { calls++; if (calls === 1) throw new Error('load fail'); return { id: calls } },
    }))
    const { getPdfEngine } = await import('./pdfEngine')
    await expect(getPdfEngine()).rejects.toThrow('load fail')
    await expect(getPdfEngine()).resolves.toBeTruthy()
    expect(calls).toBe(2)
    vi.doUnmock('@mssio/qpdf-wasm')
  })
})

describe('main entry', () => {
  it('mounts app and throws without #app', async () => {
    vi.resetModules()
    const mount = vi.fn(() => ({ mounted: true }))
    vi.doMock('svelte', () => ({ mount }))
    vi.doMock('../App.svelte', () => ({ default: class {} }))
    vi.stubGlobal('document', { getElementById: () => ({ id: 'app' }) })
    try {
      const main = await import('../main')
      expect(main.default).toEqual({ mounted: true })
      expect(mount).toHaveBeenCalled()
    } finally { vi.unstubAllGlobals(); vi.doUnmock('svelte'); vi.doUnmock('../App.svelte') }

    vi.resetModules()
    vi.doMock('svelte', () => ({ mount: vi.fn() }))
    vi.doMock('../App.svelte', () => ({ default: class {} }))
    vi.stubGlobal('document', { getElementById: () => null })
    try {
      await expect(import('../main')).rejects.toThrow('#app')
    } finally { vi.unstubAllGlobals(); vi.doUnmock('svelte'); vi.doUnmock('../App.svelte') }
  })
})
