import type { IconName } from './icons'
import { categoryOrder, subcategoryOrder, tools, type Tool } from './data/tools'

export interface CategoryMeta {
  name: string
  description: string
  icon: IconName
  color: string
}

const details: Record<string, { description: string; icon: IconName; color: string }> = {
  'Gerador de Documentos': {
    description:
      'Gere CPF, CNPJ, RG e outros dados válidos para preencher formulários e testes automatizados.',
    icon: 'file-text',
    color: '#34d399',
  },
  IA: {
    description:
      'Assistentes, editores, agentes e modelos de IA para código, texto, imagem, vídeo, áudio e design.',
    icon: 'sparkles',
    color: '#a78bfa',
  },
  Hospedagem: {
    description:
      'Publique sites, APIs e bancos de dados na nuvem — de páginas estáticas a serviços serverless.',
    icon: 'server',
    color: '#38bdf8',
  },
  'Banco de Dados e APIs': {
    description:
      'Clientes, ORMs, mocks e ferramentas para testar, explorar e proteger suas APIs.',
    icon: 'database',
    color: '#fbbf24',
  },
  Produtividade: {
    description:
      'Documentação pesquisável, utilitários de JSON e listas de APIs públicas.',
    icon: 'zap',
    color: '#fb7185',
  },
  Fontes: {
    description:
      'Fontes para interfaces, código e marcas — muitas gratuitas e open-source.',
    icon: 'type',
    color: '#e879f9',
  },
  Jogos: {
    description:
      'Jogos e desafios que tornam o aprendizado de programação mais divertido.',
    icon: 'gamepad',
    color: '#fb923c',
  },
  Linguagens: {
    description:
      'Listas curadas de bibliotecas, frameworks e recursos para cada linguagem de programação.',
    icon: 'languages',
    color: '#60a5fa',
  },
  Awesome: {
    description: 'Índices e coletâneas das melhores listas awesome da web.',
    icon: 'layers',
    color: '#22d3ee',
  },
  Websec: {
    description:
      'Scanners, validadores e utilitários para encontrar e corrigir vulnerabilidades web.',
    icon: 'shield',
    color: '#f472b6',
  },
}

export const categories: CategoryMeta[] = categoryOrder.map((name) => ({
  name,
  description: details[name]?.description ?? '',
  icon: details[name]?.icon ?? 'layers',
  color: details[name]?.color ?? '#818cf8',
}))

export const categoryMap: Record<string, CategoryMeta> = Object.fromEntries(
  categories.map((category) => [category.name, category]),
)

export const categoryCounts: Record<string, number> = Object.fromEntries(
  categoryOrder.map((name) => [name, tools.filter((tool) => tool.category === name).length]),
)

export const toolsByCategory: Record<string, Tool[]> = Object.fromEntries(
  categoryOrder.map((name) => [name, tools.filter((tool) => tool.category === name)]),
)

export interface SubcategoryGroup {
  name: string
  tools: Tool[]
}

export function groupToolsBySubcategory(
  categoryName: string,
  list: Tool[],
): SubcategoryGroup[] {
  const grouped = new Map<string, Tool[]>()
  for (const tool of list) {
    const current = grouped.get(tool.subcategory) ?? []
    current.push(tool)
    grouped.set(tool.subcategory, current)
  }

  const order = subcategoryOrder[categoryName] ?? []
  const names = [
    ...order.filter((name) => grouped.has(name)),
    ...[...grouped.keys()].filter((name) => !order.includes(name)),
  ]

  return names.map((name) => ({ name, tools: grouped.get(name) ?? [] }))
}

export const TOTAL_TOOLS = tools.length
export const TOTAL_CATEGORIES = categories.length
