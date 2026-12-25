import { describe, expect, it } from 'vitest'
import { decodeBase64, encodeBase64 } from './base64'

describe('base64', () => {
  it('encodes and decodes ASCII text', () => {
    expect(encodeBase64('hello world')).toBe('aGVsbG8gd29ybGQ=')
    expect(decodeBase64('aGVsbG8gd29ybGQ=')).toBe('hello world')
  })

  it('round-trips UTF-8 text with accents and emoji', () => {
    const text = 'Olá, desenvolvedor! 🚀 Ação & coração'
    expect(decodeBase64(encodeBase64(text))).toBe(text)
  })

  it('ignores whitespace and accepts URL-safe Base64 without padding', () => {
    expect(decodeBase64('aGVs\n bG8=')).toBe('hello')
    expect(decodeBase64('aGVsbG8')).toBe('hello')
    expect(decodeBase64('Pz8_Pg')).toBe('???>')
  })

  it('returns an empty string for empty input', () => {
    expect(decodeBase64('')).toBe('')
    expect(encodeBase64('')).toBe('')
  })

  it('throws on invalid Base64', () => {
    expect(() => decodeBase64('not@base64!')).toThrow()
    expect(() => decodeBase64('a')).toThrow()
  })
})
