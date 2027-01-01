export type JsonIndent = 2 | 4 | '\t'
export type JsonKind = 'object' | 'array' | 'string' | 'number' | 'boolean' | 'null'

export interface JsonError {
  message: string
  line?: number
  column?: number
  position?: number
}

export type JsonParseResult =
  | { ok: true; value: unknown }
  | { ok: false; error: JsonError }

export type JsonTranslate = (key: string, params?: Record<string, string | number>) => string

const defaultJsonMessages: Record<string, string> = {
  'json.errorEmpty': 'O JSON está vazio.',
  'json.errorUnexpectedEnd': 'O JSON terminou antes do esperado.',
  'json.errorExpectedPropertyName': 'Esperado nome de propriedade ou "}".',
  'json.errorExpectedCommaOrBrace': 'Esperado "," ou "}".',
  'json.errorExpectedCommaOrBracket': 'Esperado "," ou "]".',
  'json.errorExpectedColon': 'Esperado ":" após o nome da propriedade.',
  'json.errorUnterminatedString': 'String não terminada.',
  'json.errorInvalidControlChar':
    'Caractere de controle inválido dentro de uma string.',
  'json.errorUnexpectedToken': 'Token inesperado no JSON.',
  'json.errorInvalid': 'JSON inválido.',
  'json.errorInvalidNumber': 'Número inválido.',
  'json.errorInvalidUnicodeEscape': 'Sequência de escape Unicode inválida.',
  'json.errorInvalidEscape': 'Sequência de escape inválida.',
  'json.errorTrailingContent': 'Conteúdo inesperado após o JSON.',
}

const defaultJsonTranslate: JsonTranslate = (key) => defaultJsonMessages[key] ?? key

function lineColumnAt(text: string, position: number) {
  const clamped = Math.max(0, Math.min(position, text.length))
  let line = 1
  let lastNewline = -1

  for (let i = 0; i < clamped; i++) {
    if (text[i] === '\n') {
      line++
      lastNewline = i
    }
  }

  return { line, column: clamped - lastNewline }
}

function friendlyMessage(raw: string, translate: JsonTranslate): string {
  const cleaned = raw
    .replace(/\s+in JSON at position \d+.*$/i, '')
    .replace(/\s+\(line \d+ column \d+\)$/i, '')
    .trim()

  if (/unexpected end of json input/i.test(cleaned)) {
    return translate('json.errorUnexpectedEnd')
  }
  if (/expected property name or '}'/i.test(cleaned)) {
    return translate('json.errorExpectedPropertyName')
  }
  if (/expected ',' or '}'/i.test(cleaned)) {
    return translate('json.errorExpectedCommaOrBrace')
  }
  if (/expected ',' or ']'/i.test(cleaned)) {
    return translate('json.errorExpectedCommaOrBracket')
  }
  if (/expected ':' after property name/i.test(cleaned)) {
    return translate('json.errorExpectedColon')
  }
  if (/unterminated string/i.test(cleaned)) {
    return translate('json.errorUnterminatedString')
  }
  if (/bad control character/i.test(cleaned)) {
    return translate('json.errorInvalidControlChar')
  }
  if (/unexpected token/i.test(cleaned)) {
    return translate('json.errorUnexpectedToken')
  }

  return cleaned || translate('json.errorInvalid')
}

const SCAN_STOP = Symbol('json-scan-stop')

function locateJsonError(
  text: string,
  translate: JsonTranslate,
): { message: string; position: number } | null {
  let index = 0
  let failure: { message: string; position: number } | null = null

  function fail(message: string, position = index): never {
    failure = { message, position }
    throw SCAN_STOP
  }

  function skipWhitespace() {
    while (index < text.length && /\s/.test(text[index])) index++
  }

  function parseString() {
    const opening = index
    index++
    while (index < text.length) {
      const char = text[index]
      if (char === '"') {
        index++
        return
      }
      if (char === '\\') {
        const escapePosition = index
        index++
        if (index >= text.length) {
          fail(translate('json.errorUnexpectedEnd'), opening)
        }
        const escape = text[index]
        if (escape === 'u') {
          for (let offset = 1; offset <= 4; offset++) {
            if (!/[0-9a-fA-F]/.test(text[index + offset] ?? '')) {
              fail(translate('json.errorInvalidUnicodeEscape'), index + offset)
            }
          }
          index += 5
        } else if ('"\\/bfnrt'.includes(escape)) {
          index++
        } else {
          fail(translate('json.errorInvalidEscape'), escapePosition)
        }
      } else if (char.charCodeAt(0) < 0x20) {
        fail(translate('json.errorInvalidControlChar'), index)
      } else {
        index++
      }
    }
    fail(translate('json.errorUnterminatedString'), opening)
  }

  function parseNumber() {
    const match = text
      .slice(index)
      .match(/^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/)
    if (!match) fail(translate('json.errorInvalidNumber'))
    index += match[0].length
  }

  function parseLiteral(literal: string) {
    if (!text.startsWith(literal, index)) fail(translate('json.errorUnexpectedToken'))
    index += literal.length
  }

  function parseValue() {
    skipWhitespace()
    if (index >= text.length) fail(translate('json.errorUnexpectedEnd'))

    const char = text[index]
    if (char === '{') {
      parseObject()
    } else if (char === '[') {
      parseArray()
    } else if (char === '"') {
      parseString()
    } else if (char === '-' || (char >= '0' && char <= '9')) {
      parseNumber()
    } else if (char === 't') {
      parseLiteral('true')
    } else if (char === 'f') {
      parseLiteral('false')
    } else if (char === 'n') {
      parseLiteral('null')
    } else {
      fail(translate('json.errorUnexpectedToken'))
    }
  }

  function parseObject() {
    index++
    skipWhitespace()
    if (text[index] === '}') {
      index++
      return
    }

    while (true) {
      skipWhitespace()
      if (index >= text.length) fail(translate('json.errorUnexpectedEnd'))
      if (text[index] !== '"') fail(translate('json.errorExpectedPropertyName'))
      parseString()
      skipWhitespace()
      if (text[index] !== ':') fail(translate('json.errorExpectedColon'))
      index++
      parseValue()
      skipWhitespace()
      if (text[index] === ',') {
        index++
        continue
      }
      if (text[index] === '}') {
        index++
        return
      }
      fail(
        translate(
          index >= text.length ? 'json.errorUnexpectedEnd' : 'json.errorExpectedCommaOrBrace',
        ),
      )
    }
  }

  function parseArray() {
    index++
    skipWhitespace()
    if (text[index] === ']') {
      index++
      return
    }

    while (true) {
      parseValue()
      skipWhitespace()
      if (text[index] === ',') {
        index++
        continue
      }
      if (text[index] === ']') {
        index++
        return
      }
      fail(
        translate(
          index >= text.length ? 'json.errorUnexpectedEnd' : 'json.errorExpectedCommaOrBracket',
        ),
      )
    }
  }

  try {
    parseValue()
    skipWhitespace()
    if (index < text.length) fail(translate('json.errorTrailingContent'))
  } catch (error) {
    if (error !== SCAN_STOP) throw error
    return failure
  }

  return null
}

function describeError(
  input: string,
  error: unknown,
  translate: JsonTranslate,
): JsonError {
  const raw =
    error instanceof Error ? error.message : translate('json.errorInvalid')
  const positionMatch = raw.match(/position (\d+)/i)
  const lineColumnMatch = raw.match(/line (\d+) column (\d+)/i)

  if (positionMatch) {
    const position = Number(positionMatch[1])
    const { line, column } = lineColumnAt(input, position)
    return { message: friendlyMessage(raw, translate), position, line, column }
  }

  if (lineColumnMatch) {
    const line = Number(lineColumnMatch[1])
    const column = Number(lineColumnMatch[2])
    return { message: friendlyMessage(raw, translate), line, column }
  }

  const located = locateJsonError(input, translate)
  if (located) {
    const { line, column } = lineColumnAt(input, located.position)
    return {
      message: located.message,
      position: located.position,
      line,
      column,
    }
  }

  if (/unexpected end of json input/i.test(raw)) {
    const position = input.length
    const { line, column } = lineColumnAt(input, position)
    return {
      message: friendlyMessage(raw, translate),
      position,
      line,
      column,
    }
  }

  return { message: friendlyMessage(raw, translate) }
}

export function parseJson(
  input: string,
  translate: JsonTranslate = defaultJsonTranslate,
): JsonParseResult {
  if (!input.trim()) {
    return { ok: false, error: { message: translate('json.errorEmpty') } }
  }

  try {
    return { ok: true, value: JSON.parse(input) }
  } catch (error) {
    return { ok: false, error: describeError(input, error, translate) }
  }
}

export function formatJson(
  value: unknown,
  indent: JsonIndent = 2,
  minify = false,
): string {
  return minify ? JSON.stringify(value) : JSON.stringify(value, null, indent)
}

export function getJsonKind(value: unknown): JsonKind {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  if (typeof value === 'string') return 'string'
  if (typeof value === 'number') return 'number'
  if (typeof value === 'boolean') return 'boolean'
  return 'object'
}

export interface JsonRow {
  id: string
  key: string | null
  depth: number
  kind: JsonKind | 'close'
  value?: unknown
  expandable: boolean
  expanded: boolean
  childCount: number
  closing?: '}' | ']'
}

function containerEntries(
  value: unknown,
  kind: JsonKind,
): Array<[string, unknown]> {
  if (kind === 'array') {
    return (value as unknown[]).map((item, index) => [String(index), item])
  }
  return Object.entries(value as Record<string, unknown>)
}

function childId(parentId: string, key: string, kind: JsonKind): string {
  return kind === 'array'
    ? `${parentId}#${key}`
    : `${parentId}/${encodeURIComponent(key)}`
}

export function buildJsonRows(
  root: unknown,
  expanded: ReadonlySet<string>,
  limit = 2000,
): { rows: JsonRow[]; truncated: boolean } {
  const rows: JsonRow[] = []
  let truncated = false
  let closeSequence = 0

  function push(row: JsonRow): boolean {
    if (rows.length >= limit) {
      truncated = true
      return false
    }
    rows.push(row)
    return true
  }

  function visit(value: unknown, key: string | null, depth: number, id: string) {
    if (rows.length >= limit) {
      truncated = true
      return
    }

    const kind = getJsonKind(value)

    if (kind === 'object' || kind === 'array') {
      const entries = containerEntries(value, kind)
      const closing = kind === 'array' ? ']' : '}'

      if (entries.length === 0) {
        push({
          id,
          key,
          depth,
          kind,
          expandable: false,
          expanded: false,
          childCount: 0,
          closing,
        })
        return
      }

      if (!expanded.has(id)) {
        push({
          id,
          key,
          depth,
          kind,
          expandable: true,
          expanded: false,
          childCount: entries.length,
          closing,
        })
        return
      }

      if (
        !push({
          id,
          key,
          depth,
          kind,
          expandable: true,
          expanded: true,
          childCount: entries.length,
          closing,
        })
      ) {
        return
      }

      for (const [entryKey, entryValue] of entries) {
        if (rows.length >= limit) {
          truncated = true
          break
        }
        visit(
          entryValue,
          entryKey,
          depth + 1,
          childId(id, entryKey, kind),
        )
      }

      if (rows.length < limit) {
        push({
          id: `${id}::close-${closeSequence++}`,
          key: null,
          depth,
          kind: 'close',
          expandable: false,
          expanded: false,
          childCount: 0,
          closing,
        })
      } else {
        truncated = true
      }
      return
    }

    push({
      id,
      key,
      depth,
      kind,
      value,
      expandable: false,
      expanded: false,
      childCount: 0,
    })
  }

  visit(root, null, 0, '$')
  return { rows, truncated }
}

export function collectContainerIds(root: unknown, limit = 2000): string[] {
  const ids: string[] = []

  function visit(value: unknown, id: string) {
    if (ids.length >= limit) return
    const kind = getJsonKind(value)
    if (kind !== 'object' && kind !== 'array') return

    const entries = containerEntries(value, kind)
    if (entries.length === 0) return

    ids.push(id)
    for (const [entryKey, entryValue] of entries) {
      if (ids.length >= limit) break
      visit(entryValue, childId(id, entryKey, kind))
    }
  }

  visit(root, '$')
  return ids
}
