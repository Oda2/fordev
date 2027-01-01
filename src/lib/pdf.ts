export type PdfMode = 'unlock' | 'protect'
export type PdfTranslate = (key: string, params?: Record<string, string | number>) => string

const defaultMessages: Record<string, string> = {
  'pdf.errorProtectedAlready':
    'O PDF já está protegido por senha. Remova a proteção antes de adicionar uma nova.',
  'pdf.errorUnlockPasswordRequired':
    'Este PDF está protegido por senha. Informe a senha de abertura para removê-la.',
  'pdf.errorWrongPassword': 'Senha incorreta. Confira e tente novamente.',
  'pdf.errorInvalidPdf': 'O arquivo não é um PDF válido ou está corrompido.',
  'pdf.errorFailedWithMessage': 'Não foi possível processar o PDF: {message}',
  'pdf.errorFailed': 'Não foi possível processar o PDF.',
  'pdf.errorTerminated':
    'O processamento foi interrompido. Recarregue a ferramenta e tente novamente.',
  'pdf.errorEngineLoad':
    'Não foi possível carregar o motor de PDF. Verifique sua conexão e tente novamente.',
}

const defaultTranslate: PdfTranslate = (key, params) => {
  let text = defaultMessages[key] ?? key
  if (params) {
    text = text.replace(/\{(\w+)\}/g, (match, name: string) => {
      const value = params[name]
      return value === undefined ? match : String(value)
    })
  }
  return text
}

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

export function formatFileSize(bytes: number, locale = 'pt-BR'): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—'
  if (bytes < 1024) return `${bytes} B`

  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let unit = 0

  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit++
  }

  const formatted = value.toLocaleString(locale, { maximumFractionDigits: 1 })
  return `${formatted} ${units[unit]}`
}

export function describePdfError(
  error: unknown,
  mode: PdfMode,
  passwordProvided: boolean,
  translate: PdfTranslate = defaultTranslate,
): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : ''

  if (code === 'INVALID_PASSWORD') {
    if (mode === 'protect') return translate('pdf.errorProtectedAlready')
    if (!passwordProvided) return translate('pdf.errorUnlockPasswordRequired')
    return translate('pdf.errorWrongPassword')
  }

  if (code === 'INVALID_PDF') {
    return translate('pdf.errorInvalidPdf')
  }

  if (code === 'FAILED') {
    const message = error instanceof Error ? error.message.trim() : ''
    if (/encrypt|password|senha/i.test(message)) {
      return translate('pdf.errorProtectedAlready')
    }
    return message
      ? translate('pdf.errorFailedWithMessage', { message })
      : translate('pdf.errorFailed')
  }

  if (code === 'TERMINATED') {
    return translate('pdf.errorTerminated')
  }

  return translate('pdf.errorEngineLoad')
}
