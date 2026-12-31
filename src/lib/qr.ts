/**
 * Pure helpers that build QR Code payloads for the most common use cases.
 * Keeping them here makes the generator easy to test and extend.
 */

export type WifiSecurity = 'WPA' | 'WEP' | 'nopass'

export function escapeWifi(value: string): string {
  return value.replace(/([\\;,:"])/g, '\\$1')
}

export function buildWifiPayload(input: {
  ssid: string
  password?: string
  security?: WifiSecurity
  hidden?: boolean
}): string {
  const ssid = input.ssid.trim()
  if (!ssid) return ''

  const security = input.security ?? 'WPA'
  const parts = [`T:${security}`, `S:${escapeWifi(ssid)}`]

  if (security !== 'nopass' && input.password) {
    parts.push(`P:${escapeWifi(input.password)}`)
  }
  if (input.hidden) {
    parts.push('H:true')
  }

  return `WIFI:${parts.join(';')};;`
}

export function normalizeUrl(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

export function buildEmailPayload(input: {
  to: string
  subject?: string
  body?: string
}): string {
  const to = input.to.trim()
  if (!to) return ''

  const params: string[] = []
  if (input.subject?.trim()) {
    params.push(`subject=${encodeURIComponent(input.subject.trim())}`)
  }
  if (input.body?.trim()) {
    params.push(`body=${encodeURIComponent(input.body.trim())}`)
  }

  return `mailto:${to}${params.length > 0 ? `?${params.join('&')}` : ''}`
}

export function buildPhonePayload(value: string): string {
  const cleaned = value.trim().replace(/[^\d+]/g, '')
  if (!cleaned || cleaned === '+') return ''
  return `tel:${cleaned}`
}

export function buildWhatsAppPayload(input: { phone: string; message?: string }): string {
  const phone = input.phone.replace(/\D/g, '')
  if (!phone) return ''

  const message = input.message?.trim()
  const query = message ? `?text=${encodeURIComponent(message)}` : ''
  return `https://wa.me/${phone}${query}`
}

export function buildTelegramPayload(target: string): string {
  const value = target.trim()
  if (!value) return ''
  if (/^https?:\/\//i.test(value)) return value
  if (value.startsWith('@')) return `https://t.me/${value.slice(1)}`

  if (/^[+\d][\d\s().-]*$/.test(value)) {
    const phone = value.replace(/\D/g, '')
    if (phone) return `https://t.me/+${phone}`
  }

  return `https://t.me/${value.replace(/^\/+/, '')}`
}

const textEncoder = new TextEncoder()

function byteLength(value: string): number {
  return textEncoder.encode(value).length
}

/** EMVCo TLV field: 2-digit id, 2-digit length (in bytes), value. */
function emvField(id: string, value: string): string {
  return `${id}${byteLength(value).toString().padStart(2, '0')}${value}`
}

function sanitizePixText(value: string, maxLength: number): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7E]/g, '')
    .trim()
    .slice(0, maxLength)
}

function formatPixAmount(value: string | number | undefined): string {
  if (value === undefined || value === null || value === '') return ''
  const numeric = typeof value === 'number' ? value : Number(value.replace(',', '.'))
  if (!Number.isFinite(numeric) || numeric <= 0) return ''
  return numeric.toFixed(2)
}

/** CRC16-CCITT (polynomial 0x1021, init 0xFFFF), returned as 4 hex chars. */
export function crc16(payload: string): string {
  let crc = 0xffff
  const bytes = textEncoder.encode(payload)

  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i] << 8
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
    }
  }

  return (crc & 0xffff).toString(16).toUpperCase().padStart(4, '0')
}

export interface PixValidation {
  valid: boolean
  crcOk: boolean
  reason?: string
}

/**
 * Removes line breaks and surrounding whitespace from a pasted Pix code without
 * touching meaningful spaces inside fields such as the merchant name or city.
 */
export function normalizePixRaw(value: string): string {
  return value
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[\r\n\t]+/g, '')
    .trim()
}

function validateEmvStructure(payload: string): string | undefined {
  const bytes = textEncoder.encode(payload)
  let index = 0

  while (index < bytes.length) {
    if (bytes.length - index < 4) return 'Estrutura EMV incompleta.'
    const id = String.fromCharCode(bytes[index], bytes[index + 1])
    const lengthText = String.fromCharCode(bytes[index + 2], bytes[index + 3])
    if (!/^\d{2}$/.test(id) || !/^\d{2}$/.test(lengthText)) {
      return 'Estrutura EMV inválida (ID ou tamanho não numérico).'
    }
    const length = Number(lengthText)
    const end = index + 4 + length
    if (end > bytes.length) {
      return `Campo ${id} declara ${length} bytes, mas o código termina antes.`
    }
    index = end
  }

  return undefined
}

/** Validates the EMV structure and CRC16 of a static Pix BR Code payload. */
export function validatePixPayload(payload: string): PixValidation {
  const value = payload.trim()
  if (!value) return { valid: false, crcOk: false, reason: '' }
  if (!value.startsWith('000201')) {
    return { valid: false, crcOk: false, reason: 'O código Pix deve começar com 000201.' }
  }

  const structureError = validateEmvStructure(value)
  if (structureError) return { valid: false, crcOk: false, reason: structureError }

  if (value.length < 8 || value.slice(-8, -4) !== '6304') {
    return {
      valid: false,
      crcOk: false,
      reason: 'Campo de CRC (6304) não encontrado no final do código.',
    }
  }

  const expected = crc16(value.slice(0, -4))
  const actual = value.slice(-4).toUpperCase()
  if (actual !== expected) {
    return {
      valid: false,
      crcOk: false,
      reason: `CRC inválido: esperado ${expected}, encontrado ${actual}.`,
    }
  }

  return { valid: true, crcOk: true }
}

/** Recalculates the trailing CRC16 of a Pix BR Code payload. */
export function fixPixCrc(payload: string): string {
  const value = normalizePixRaw(payload)
  if (value.length < 8 || value.slice(-8, -4) !== '6304') return ''
  const prefix = value.slice(0, -4)
  return prefix + crc16(prefix)
}

export interface PixInput {
  key: string
  name: string
  city: string
  amount?: string | number
  txid?: string
}

/** Builds a static Pix BR Code payload (EMVCo / Banco Central do Brasil). */
export function buildPixPayload(input: PixInput): string {
  const key = input.key.trim()
  if (!key) return ''

  const name = sanitizePixText(input.name, 25) || 'RECEBEDOR'
  const city = sanitizePixText(input.city, 15) || 'BRASIL'
  const txid = (input.txid ?? '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 25) || '***'
  const amount = formatPixAmount(input.amount)

  const merchantAccount = emvField('00', 'br.gov.bcb.pix') + emvField('01', key)

  let payload = ''
  payload += emvField('00', '01')
  payload += emvField('26', merchantAccount)
  payload += emvField('52', '0000')
  payload += emvField('53', '986')
  if (amount) payload += emvField('54', amount)
  payload += emvField('58', 'BR')
  payload += emvField('59', name)
  payload += emvField('60', city)
  payload += emvField('62', emvField('05', txid))
  payload += '6304'

  return payload + crc16(payload)
}
