import type { IconName } from './icons'
import { tools, type Tool } from './data/tools'

export interface Need {
  id: string
  title: string
  description: string
  icon: IconName
  /** Primary category used for color, label and tool fallback. */
  category: string
  /** Curated list of tools (by name in the CSV). Without it, uses the whole category. */
  toolNames?: string[]
}

export const needs: Need[] = [
  {
    id: 'dados-teste',
    title: 'Gerar dados válidos para testes',
    description:
      'CPF, CNPJ, RG, nomes e endereços para preencher formulários e testes automatizados.',
    icon: 'file-text',
    category: 'Gerador de Documentos',
  },
  {
    id: 'ia-codigo',
    title: 'Programar com ajuda de IA',
    description:
      'Assistentes, editores e agentes autônomos para escrever, revisar e testar código.',
    icon: 'sparkles',
    category: 'IA',
  },
  {
    id: 'hospedagem',
    title: 'Publicar meu site ou aplicação',
    description:
      'Opções de hospedagem e serviços serverless com planos gratuitos para começar.',
    icon: 'server',
    category: 'Hospedagem',
  },
  {
    id: 'testar-apis',
    title: 'Testar e mockar APIs',
    description:
      'Clientes HTTP, servidores mock e captura de webhooks para validar suas integrações.',
    icon: 'zap',
    category: 'Banco de Dados e APIs',
    toolNames: ['Bruno', 'Hoppscotch', 'Mockoon', 'Postman', 'Microcks', 'Webhook.site'],
  },
  {
    id: 'banco-dados',
    title: 'Escolher banco de dados ou ORM',
    description:
      'Clientes SQL/NoSQL, ORMs type-safe e bancos serverless para o seu projeto.',
    icon: 'database',
    category: 'Banco de Dados e APIs',
    toolNames: ['pgAdmin', 'Prisma', 'Supabase', 'Neon', 'Turso', 'Cloudflare D1'],
  },
  {
    id: 'json-docs',
    title: 'Validar JSON e consultar documentação',
    description:
      'Utilitários para validar JSON, documentar APIs e consultar catálogos de APIs públicas.',
    icon: 'file-text',
    category: 'Produtividade',
    toolNames: ['stury', 'superform', 'Spectral', 'Stoplight', 'Public APIs (public-apis)'],
  },
  {
    id: 'seguranca',
    title: 'Garantir qualidade e segurança',
    description:
      'Testes de browser, análise estática e testes de segurança para suas aplicações web.',
    icon: 'shield',
    category: 'Banco de Dados e APIs',
    toolNames: ['Cypress', 'OWASP ZAP', 'SonarQube Community Build'],
  },
  {
    id: 'fontes',
    title: 'Encontrar fontes para o projeto',
    description:
      'Fontes para interfaces, código e marcas — muitas gratuitas e open-source.',
    icon: 'type',
    category: 'Fontes',
  },
  {
    id: 'jogos',
    title: 'Aprender programação jogando',
    description:
      'Jogos e desafios que ensinam CSS, JavaScript, lógica e até IA de forma divertida.',
    icon: 'gamepad',
    category: 'Jogos',
  },
  {
    id: 'awesome',
    title: 'Explorar bibliotecas por linguagem',
    description:
      'Listas awesome com frameworks, bibliotecas e recursos para cada linguagem.',
    icon: 'languages',
    category: 'Linguagens',
  },
]

const toolsByName = new Map(tools.map((tool) => [tool.name, tool]))

export function getNeedTools(need: Need): Tool[] {
  if (need.toolNames) {
    return need.toolNames
      .map((name) => toolsByName.get(name))
      .filter((tool): tool is Tool => Boolean(tool))
  }
  return tools.filter((tool) => tool.category === need.category)
}

export function getNeedCount(need: Need): number {
  return getNeedTools(need).length
}
