import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const docsDir = resolve(root, 'docs')
const outPath = resolve(root, 'src/lib/data/tools.ts')
const categoryFilePath = [
  resolve(docsDir, 'category.csv'),
  resolve(docsDir, 'categories.csv'),
].find((path) => existsSync(path))

/** Minimal CSV parser (supports quoted fields, escaped quotes and BOM). */
function parseCsv(text) {
  const input = text.replace(/^\uFEFF/, '')
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < input.length; i++) {
    const char = input[i]
    if (inQuotes) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += char
      }
      continue
    }
    if (char === '"') {
      inQuotes = true
    } else if (char === ',') {
      row.push(field)
      field = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && input[i + 1] === '\n') i++
      row.push(field)
      field = ''
      if (row.some((value) => value.trim() !== '')) rows.push(row)
      row = []
    } else {
      field += char
    }
  }
  row.push(field)
  if (row.some((value) => value.trim() !== '')) rows.push(row)
  return rows
}

function slugify(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' e ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

const fallbackDescriptions = {
  'Awesome Esolangs': 'Collection of resources about esoteric programming languages.',
}

function normalizeHeader(value) {
  return value.trim().toLowerCase()
}

/** Removes leftover citation markers such as "[citation:1]" from source text. */
function sanitizeDescription(value) {
  return value
    .replace(/\s*\[citation:[^\]]+\]/gi, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
}

function readRows(filePath) {
  return parseCsv(readFileSync(filePath, 'utf8'))
}

function readCategoryDefinitions(filePath) {
  const categoryOrder = []
  const subcategories = new Map()

  if (!filePath) return { categoryOrder, subcategories }

  const [header = [], ...rows] = readRows(filePath)
  const columns = Object.fromEntries(
    header.map((column, index) => [normalizeHeader(column), index]),
  )
  const categoryIndex = columns.categoria
  const subcategoryIndex = columns.subcategoria

  if (categoryIndex === undefined || subcategoryIndex === undefined) {
    throw new Error(
      `${basename(filePath)}: esperado cabeçalho "Categoria,Subcategoria", recebido "${header.join(',')}"`,
    )
  }

  for (const row of rows) {
    const category = (row[categoryIndex] ?? '').trim()
    const subcategory = (row[subcategoryIndex] ?? '').trim()
    if (!category) continue

    if (!categoryOrder.includes(category)) categoryOrder.push(category)
    if (!subcategories.has(category)) subcategories.set(category, [])
    const list = subcategories.get(category)
    if (subcategory && !list.includes(subcategory)) list.push(subcategory)
  }

  return { categoryOrder, subcategories }
}

const warnings = []
const { categoryOrder: definedCategoryOrder, subcategories: definedSubcategories } =
  readCategoryDefinitions(categoryFilePath)

const categoryFiles = readdirSync(docsDir)
  .filter(
    (file) =>
      file.toLowerCase().endsWith('.csv') &&
      !['category.csv', 'categories.csv'].includes(file.toLowerCase()),
  )
  .sort((a, b) => a.localeCompare(b, 'pt-BR'))

if (categoryFiles.length === 0) {
  throw new Error(`Nenhum arquivo CSV de categoria encontrado em ${docsDir}`)
}

const tools = []
let originalIndex = 0

for (const file of categoryFiles) {
  const filePath = resolve(docsDir, file)
  const [header = [], ...rows] = readRows(filePath)
  const columns = Object.fromEntries(
    header.map((column, index) => [normalizeHeader(column), index]),
  )

  const required = ['categoria', 'subcategoria', 'nome', 'url', 'descricao']
  const missing = required.filter((column) => columns[column] === undefined)
  if (missing.length > 0) {
    throw new Error(
      `${file}: colunas obrigatórias ausentes (${missing.join(', ')}). Cabeçalho recebido: "${header.join(',')}"`,
    )
  }

  const descriptionIndex = columns.descricao
  const typeIndex = columns.tipo

  rows.forEach((originalRow, rowNumber) => {
    // Some descriptions contain unescaped commas. Since Descricao is the last
    // column, merge any overflow back into it instead of failing the row.
    let row = originalRow
    if (originalRow.length > header.length) {
      row = originalRow.slice(0, descriptionIndex + 1)
      row[descriptionIndex] = originalRow.slice(descriptionIndex).join(',')
    }

    const get = (key) => {
      const index = columns[key]
      return index === undefined ? '' : (row[index] ?? '').trim()
    }

    const category = get('categoria')
    const subcategory = get('subcategoria')
    const type = typeIndex === undefined ? '' : get('tipo')
    const name = get('nome')
    const url = get('url')
    const description = sanitizeDescription(
      get('descricao') || fallbackDescriptions[name] || '',
    )

    if (!category || !subcategory || !name || !url) {
      warnings.push(
        `${file}:${rowNumber + 2}: linha ignorada por falta de Categoria, Subcategoria, Nome ou URL.`,
      )
      return
    }

    const idBase = slugify(`${category}-${name}`)
    tools.push({
      idBase,
      category,
      subcategory,
      type,
      name,
      url,
      description,
      originalIndex: originalIndex++,
    })
  })
}

// Category and subcategory order comes from category.csv; anything new found
// in the per-category files is appended in encounter order.
const categoryOrder = [...definedCategoryOrder]
const subcategoryOrder = new Map()
for (const [category, list] of definedSubcategories) subcategoryOrder.set(category, [...list])

for (const tool of tools) {
  if (!categoryOrder.includes(tool.category)) categoryOrder.push(tool.category)
  if (!subcategoryOrder.has(tool.category)) subcategoryOrder.set(tool.category, [])
  const list = subcategoryOrder.get(tool.category)
  if (!list.includes(tool.subcategory)) list.push(tool.subcategory)
}

const categoryRank = new Map(categoryOrder.map((category, index) => [category, index]))
const subcategoryRank = new Map(
  [...subcategoryOrder].map(([category, list]) => [
    category,
    new Map(list.map((subcategory, index) => [subcategory, index])),
  ]),
)

const sortedTools = [...tools].sort((a, b) => {
  const categoryDiff = categoryRank.get(a.category) - categoryRank.get(b.category)
  if (categoryDiff !== 0) return categoryDiff

  const subcategoryDiff =
    subcategoryRank.get(a.category).get(a.subcategory) -
    subcategoryRank.get(a.category).get(b.subcategory)
  if (subcategoryDiff !== 0) return subcategoryDiff

  return a.originalIndex - b.originalIndex
})

const seen = new Map()
const finalTools = sortedTools.map(({ idBase, originalIndex: _index, ...tool }) => {
  const count = (seen.get(idBase) ?? 0) + 1
  seen.set(idBase, count)
  return {
    id: count === 1 ? idBase : `${idBase}-${count}`,
    ...tool,
  }
})

const undeclaredSubcategories = new Set()
const usedSubcategories = new Map()
for (const tool of finalTools) {
  if (!usedSubcategories.has(tool.category)) usedSubcategories.set(tool.category, new Set())
  usedSubcategories.get(tool.category).add(tool.subcategory)
  if (!(definedSubcategories.get(tool.category) ?? []).includes(tool.subcategory)) {
    undeclaredSubcategories.add(`${tool.category} › ${tool.subcategory}`)
  }
}

if (undeclaredSubcategories.size > 0) {
  warnings.push(
    `Subcategorias usadas nos arquivos de ferramentas mas ausentes de ${basename(
      categoryFilePath ?? 'category.csv',
    )}: ${[...undeclaredSubcategories].join('; ')}`,
  )
}

for (const [category, list] of definedSubcategories) {
  const used = usedSubcategories.get(category)
  const empty = list.filter((subcategory) => !used?.has(subcategory))
  if (empty.length > 0) {
    warnings.push(
      `Subcategorias de ${basename(categoryFilePath ?? 'category.csv')} sem ferramentas em "${category}": ${empty.join('; ')}`,
    )
  }
}

const subcategoryOrderObject = Object.fromEntries(
  categoryOrder.map((category) => [category, subcategoryOrder.get(category) ?? []]),
)

const file = `// Auto-generated by scripts/generate-tools.mjs from docs/category.csv and docs/*.csv.
// Do not edit manually: run "npm run data:generate" to update.

export interface Tool {
  id: string
  category: string
  subcategory: string
  type: string
  name: string
  url: string
  description: string
}

export const categoryOrder = ${JSON.stringify(categoryOrder, null, 2)} as const

export const subcategoryOrder: Record<string, string[]> = ${JSON.stringify(
  subcategoryOrderObject,
  null,
  2,
)}

export const tools: Tool[] = ${JSON.stringify(finalTools, null, 2)}
`

mkdirSync(dirname(outPath), { recursive: true })
writeFileSync(outPath, file, 'utf8')
console.log(
  `Generated ${finalTools.length} tools in ${categoryOrder.length} categories -> ${outPath}`,
)

for (const warning of warnings) console.warn(`Aviso: ${warning}`)
