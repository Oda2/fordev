import { describe, expect, it } from 'vitest'
import {
  buildEmailPayload,
  buildPhonePayload,
  buildPixPayload,
  buildTelegramPayload,
  buildWhatsAppPayload,
  buildWifiPayload,
  crc16,
  escapeWifi,
  fixPixCrc,
  normalizePixRaw,
  normalizeUrl,
  validatePixPayload,
} from './qr'

describe('wifi payload', () => {
  it('escapes special characters', () => {
    expect(escapeWifi('Casa;Wi-Fi')).toBe('Casa\\;Wi-Fi')
    expect(escapeWifi('a:b,c"d\\e')).toBe('a\\:b\\,c\\"d\\\\e')
  })

  it('builds WPA, WEP and open network payloads', () => {
    expect(
      buildWifiPayload({ ssid: 'MinhaRede', password: 'segredo', security: 'WPA' }),
    ).toBe('WIFI:T:WPA;S:MinhaRede;P:segredo;;')

    expect(buildWifiPayload({ ssid: 'Rede', password: 'abc', security: 'WEP' })).toBe(
      'WIFI:T:WEP;S:Rede;P:abc;;',
    )

    expect(buildWifiPayload({ ssid: 'Aberta', security: 'nopass' })).toBe(
      'WIFI:T:nopass;S:Aberta;;',
    )
  })

  it('supports hidden networks and returns empty string without SSID', () => {
    expect(
      buildWifiPayload({ ssid: 'Oculta', password: '123', hidden: true }),
    ).toBe('WIFI:T:WPA;S:Oculta;P:123;H:true;;')
    expect(buildWifiPayload({ ssid: '  ' })).toBe('')
  })
})

describe('url, email and phone payloads', () => {
  it('normalizes URLs', () => {
    expect(normalizeUrl('exemplo.com')).toBe('https://exemplo.com')
    expect(normalizeUrl('http://exemplo.com')).toBe('http://exemplo.com')
    expect(normalizeUrl('mailto:a@b.com')).toBe('mailto:a@b.com')
    expect(normalizeUrl('   ')).toBe('')
  })

  it('builds email payloads with encoded subject and body', () => {
    expect(buildEmailPayload({ to: 'dev@exemplo.com' })).toBe('mailto:dev@exemplo.com')
    expect(
      buildEmailPayload({
        to: 'dev@exemplo.com',
        subject: 'Olá mundo',
        body: 'Linha 1\nLinha 2',
      }),
    ).toBe(
      'mailto:dev@exemplo.com?subject=Ol%C3%A1%20mundo&body=Linha%201%0ALinha%202',
    )
    expect(buildEmailPayload({ to: '' })).toBe('')
  })

  it('builds phone payloads', () => {
    expect(buildPhonePayload('+55 (11) 99999-9999')).toBe('tel:+5511999999999')
    expect(buildPhonePayload('')).toBe('')
  })

  it('builds WhatsApp payloads with optional message', () => {
    expect(buildWhatsAppPayload({ phone: '+55 (11) 99999-9999' })).toBe(
      'https://wa.me/5511999999999',
    )
    expect(
      buildWhatsAppPayload({ phone: '5511999999999', message: 'Olá, tudo bem?' }),
    ).toBe('https://wa.me/5511999999999?text=Ol%C3%A1%2C%20tudo%20bem%3F')
    expect(buildWhatsAppPayload({ phone: '' })).toBe('')
  })

  it('builds Telegram payloads for users, URLs and phone numbers', () => {
    expect(buildTelegramPayload('@meucanal')).toBe('https://t.me/meucanal')
    expect(buildTelegramPayload('meucanal')).toBe('https://t.me/meucanal')
    expect(buildTelegramPayload('https://t.me/meucanal')).toBe('https://t.me/meucanal')
    expect(buildTelegramPayload('+55 (11) 99999-9999')).toBe('https://t.me/+5511999999999')
    expect(buildTelegramPayload('')).toBe('')
  })
})

describe('Pix BR Code payload', () => {
  it('computes the standard CRC16-CCITT vector', () => {
    expect(crc16('123456789')).toBe('29B1')
  })

  it('builds a valid static payload with CRC', () => {
    const payload = buildPixPayload({
      key: 'pix@exemplo.com',
      name: 'João da Silva',
      city: 'São Paulo',
      amount: '12,5',
      txid: 'Pedido-123',
    })

    expect(payload.startsWith('000201')).toBe(true)
    expect(payload).toContain('br.gov.bcb.pix')
    expect(payload).toContain('pix@exemplo.com')
    expect(payload).toContain('540512.50')
    expect(payload).toContain('5802BR')
    expect(payload).toContain('5913Joao da Silva')
    expect(payload).toContain('6009Sao Paulo')
    expect(payload).toContain('Pedido123')
    expect(payload.slice(-8, -4)).toBe('6304')
    expect(payload.slice(-4)).toBe(crc16(payload.slice(0, -4)))
  })

  it('uses the provided txid and returns empty without a key', () => {
    const payload = buildPixPayload({
      key: '123e4567-e89b-12d3-a456-426614174000',
      name: 'Dev',
      city: 'Rio',
      txid: 'pedido123',
    })

    expect(payload).toContain('pedido123')
    expect(buildPixPayload({ key: '', name: 'Dev', city: 'Rio' })).toBe('')
  })

  it('falls back to the default txid when none is provided', () => {
    const payload = buildPixPayload({ key: 'chave', name: 'Dev', city: 'Rio' })
    expect(payload).toContain('62070503***')
    expect(payload.slice(-4)).toBe(crc16(payload.slice(0, -4)))
  })

  it('matches the standard Brazilian Central Bank example without amount', () => {
    const payload = buildPixPayload({
      key: '123e4567-e12b-12d1-a456-426655440000',
      name: 'Fulano de Tal',
      city: 'BRASILIA',
    })

    expect(payload).toBe(
      '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D',
    )
    expect(validatePixPayload(payload).valid).toBe(true)
  })

  it('computes a fresh CRC when an amount is present', () => {
    const payload = buildPixPayload({
      key: '123e4567-e12b-12d1-a456-426655440000',
      name: 'Fulano de Tal',
      city: 'BRASILIA',
      amount: '10,00',
    })

    expect(payload).toContain('540510.00')
    expect(payload.endsWith('6304288F')).toBe(true)
    expect(validatePixPayload(payload).valid).toBe(true)
  })

  it('normalizes pasted Pix codes without removing significant spaces', () => {
    const raw =
      '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-426655440000\r\n' +
      '5204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D\n'

    expect(normalizePixRaw(raw)).toBe(
      '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D',
    )
    expect(validatePixPayload(normalizePixRaw(raw)).valid).toBe(true)
  })

  it('detects and repairs an invalid CRC', () => {
    const broken =
      '00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-426655440000520400005303986540510.005802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D'
    const validation = validatePixPayload(broken)

    expect(validation.valid).toBe(false)
    expect(validation.reason).toContain('CRC inválido')
    expect(fixPixCrc(broken).endsWith('6304288F')).toBe(true)
  })
})
