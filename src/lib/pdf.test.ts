import { describe, expect, it } from 'vitest'
import {
  buildPdfOutputName,
  describePdfError,
  formatFileSize,
  isPdfFile,
} from './pdf'

function codedError(code: string, message = ''): Error & { code: string } {
  return Object.assign(new Error(message), { code })
}

describe('PDF helpers', () => {
  it('detects PDF files by MIME type or extension', () => {
    expect(isPdfFile({ name: 'contrato.pdf', type: 'application/pdf' })).toBe(true)
    expect(isPdfFile({ name: 'CONTRATO.PDF', type: '' })).toBe(true)
    expect(isPdfFile({ name: 'arquivo.txt', type: 'text/plain' })).toBe(false)
  })

  it('builds output names for both modes', () => {
    expect(buildPdfOutputName('contrato.pdf', 'unlock')).toBe('contrato-sem-senha.pdf')
    expect(buildPdfOutputName('contrato.PDF', 'protect')).toBe('contrato-protegido.pdf')
    expect(buildPdfOutputName('.pdf', 'unlock')).toBe('documento-sem-senha.pdf')
  })

  it('formats file sizes in pt-BR', () => {
    expect(formatFileSize(512)).toBe('512 B')
    expect(formatFileSize(1536)).toBe('1,5 KB')
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2 MB')
  })

  it('maps password and PDF errors to friendly messages', () => {
    expect(describePdfError(codedError('INVALID_PASSWORD'), 'unlock', false)).toContain(
      'Informe a senha',
    )
    expect(describePdfError(codedError('INVALID_PASSWORD'), 'unlock', true)).toContain(
      'Senha incorreta',
    )
    expect(describePdfError(codedError('INVALID_PASSWORD'), 'protect', true)).toContain(
      'já está protegido',
    )
    expect(describePdfError(codedError('INVALID_PDF'), 'protect', true)).toContain(
      'não é um PDF válido',
    )
    expect(
      describePdfError(
        codedError('FAILED', 'input file is encrypted'),
        'protect',
        true,
      ),
    ).toContain('já está protegido')
    expect(describePdfError(codedError('TERMINATED'), 'unlock', true)).toContain(
      'interrompido',
    )
    expect(describePdfError(new Error('falha'), 'protect', true)).toContain(
      'carregar o motor',
    )
  })
})
