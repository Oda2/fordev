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

/** EMVCo TLV field: 2-digit id, 2-digit length, value. */
function emvField(id: string, value: string): string {
  return `${id}${value.length.toString().padStart(2, '0')}${value}`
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

  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
    }
  }

  return (crc & 0xffff).toString(16).toUpperCase().padStart(4, '0')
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
