export type PdfMode = 'unlock' | 'protect'

export function isPdfFile(file: Pick<File, 'name' | 'type'>): boolean {
  const type = file.type.toLowerCase()
  return (
    type === 'application/pdf' ||
    type === 'application/x-pdf' ||
    /\.pdf$/i.test(file.name)
  )
}

export function buildPdfOutputName(originalName: string, mode: PdfMode): string {
  const base = originalName.replace(/\.pdf$/i, '').trim() || 'documento'
  const suffix = mode === 'unlock' ? '-sem-senha' : '-protegido'
  return `${base}${suffix}.pdf`
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—'
  if (bytes < 1024) return `${bytes} B`

  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let unit = 0

  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }

  const formatted = value.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
  return `${formatted} ${units[unit]}`
}

export function describePdfError(
  error: unknown,
  mode: PdfMode,
  passwordProvided: boolean,
): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : ''

  if (code === 'INVALID_PASSWORD') {
    if (mode === 'protect') {
      return 'O PDF já está protegido por senha. Remova a proteção antes de adicionar uma nova.'
    }
    if (!passwordProvided) {
      return 'Este PDF está protegido por senha. Informe a senha de abertura para removê-la.'
    }
    return 'Senha incorreta. Confira e tente novamente.'
  }

  if (code === 'INVALID_PDF') {
    return 'O arquivo não é um PDF válido ou está corrompido.'
  }

  if (code === 'FAILED') {
    const message = error instanceof Error ? error.message.trim() : ''
    if (/encrypt|password|senha/i.test(message)) {
      return 'O PDF já está protegido por senha. Remova a proteção antes de adicionar uma nova.'
    }
    return message
      ? `Não foi possível processar o PDF: ${message}`
      : 'Não foi possível processar o PDF.'
  }

  if (code === 'TERMINATED') {
    return 'O processamento foi interrompido. Recarregue a ferramenta e tente novamente.'
  }

  return 'Não foi possível carregar o motor de PDF. Verifique sua conexão e tente novamente.'
}
