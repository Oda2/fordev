import type { IconName } from './icons'

export type InternalToolId =
  | 'base64.encode'
  | 'base64.decode'
  | 'json'
  | 'qrcode.read'
  | 'qrcode.generate'
  | 'pdf.unlock'
  | 'pdf.protect'

export interface InternalSubTool {
  id: InternalToolId
  name: string
  description: string
  keywords: string[]
}

export interface InternalTool {
  id: string
  name: string
  description: string
  icon: IconName
  color: string
  keywords: string[]
  subtools: InternalSubTool[]
}

export const internalTools: InternalTool[] = [
  {
    id: 'base64',
    name: 'Base64',
    description:
      'Codifique e decodifique texto em Base64 com suporte a UTF-8, direto no navegador.',
    icon: 'code',
    color: '#818cf8',
    keywords: ['base64', 'encode', 'decode', 'codificar', 'decodificar', 'texto', 'converter'],
    subtools: [
      {
        id: 'base64.encode',
        name: 'Codificar',
        description: 'Converta texto em Base64 mantendo acentos e emojis.',
        keywords: ['encode', 'codificar', 'converter', 'texto'],
      },
      {
        id: 'base64.decode',
        name: 'Decodificar',
        description: 'Converta um texto em Base64 de volta para texto legível.',
        keywords: ['decode', 'decodificar', 'converter', 'texto'],
      },
    ],
  },
  {
    id: 'json',
    name: 'JSON',
    description:
      'Formate, valide, minifique e visualize JSON em árvore, direto no navegador.',
    icon: 'braces',
    color: '#f59e0b',
    keywords: [
      'json',
      'formatar',
      'formatador',
      'validar',
      'minificar',
      'viewer',
      'visualizador',
      'visualizar',
      'árvore',
      'tree',
      'beautify',
      'parser',
    ],
    subtools: [
      {
        id: 'json',
        name: 'Formatar e visualizar',
        description:
          'Valide, formate, minifique e visualize JSON em árvore no mesmo lugar, com erro por linha e coluna.',
        keywords: [
          'formatar',
          'formatador',
          'beautify',
          'minificar',
          'validar',
          'indentação',
          'viewer',
          'visualizador',
          'visualizar',
          'árvore',
          'tree',
          'explorar',
          'json',
        ],
      },
    ],
  },
  {
    id: 'qrcode',
    name: 'QR Code',
    description:
      'Leia QR Codes a partir de imagens e gere novos códigos com templates, logo e moldura.',
    icon: 'qr-code',
    color: '#22d3ee',
    keywords: [
      'qrcode',
      'qr code',
      'qr',
      'leitor',
      'ler',
      'gerar',
      'gerador',
      'criar',
      'imagem',
      'scan',
      'decodificar',
      'wifi',
      'pix',
      'whatsapp',
      'telegram',
      'template',
      'logo',
      'moldura',
    ],
    subtools: [
      {
        id: 'qrcode.read',
        name: 'Ler QR Code',
        description: 'Envie, arraste ou cole uma imagem para ler o conteúdo do QR Code.',
        keywords: ['ler', 'leitor', 'imagem', 'scan', 'decodificar'],
      },
      {
        id: 'qrcode.generate',
        name: 'Gerar QR Code',
        description:
          'Crie QR Codes para texto, URL, WhatsApp, Telegram, Wi-Fi, Pix, e-mail ou telefone, com templates e moldura.',
        keywords: [
          'gerar',
          'gerador',
          'criar',
          'texto',
          'url',
          'wifi',
          'pix',
          'email',
          'telefone',
          'whatsapp',
          'telegram',
          'template',
          'logo',
          'moldura',
        ],
      },
    ],
  },
  {
    id: 'pdf',
    name: 'PDF',
    description:
      'Remova ou adicione senha em arquivos PDF com criptografia AES-256, direto no navegador.',
    icon: 'lock',
    color: '#fb7185',
    keywords: [
      'pdf',
      'senha',
      'password',
      'proteger',
      'desproteger',
      'remover senha',
      'adicionar senha',
      'criptografar',
      'descriptografar',
      'encrypt',
      'decrypt',
      'unlock',
      'lock',
      'aes',
      'segurança',
      'documento',
    ],
    subtools: [
      {
        id: 'pdf.unlock',
        name: 'Remover senha',
        description:
          'Abra um PDF protegido com a senha e baixe uma cópia sem criptografia.',
        keywords: [
          'remover',
          'senha',
          'desbloquear',
          'desproteger',
          'descriptografar',
          'decrypt',
          'unlock',
          'pdf',
        ],
      },
      {
        id: 'pdf.protect',
        name: 'Adicionar senha',
        description:
          'Proteja um PDF com senha de abertura, senha de proprietário e permissões.',
        keywords: [
          'adicionar',
          'senha',
          'proteger',
          'bloquear',
          'criptografar',
          'encrypt',
          'lock',
          'pdf',
          'aes',
        ],
      },
    ],
  },
]

export interface InternalSubToolEntry extends InternalSubTool {
  parent: InternalTool
}

export const internalSubTools: InternalSubToolEntry[] = internalTools.flatMap((tool) =>
  tool.subtools.map((subtool) => ({ ...subtool, parent: tool })),
)

export function getInternalSubTool(
  id: InternalToolId,
): InternalSubToolEntry | undefined {
  return internalSubTools.find((entry) => entry.id === id)
}
