/**
 * UTF-8 safe Base64 helpers. `btoa`/`atob` alone only handle Latin-1, so we
 * convert strings to/from bytes with TextEncoder/TextDecoder.
 */

export function encodeBase64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  const chunkSize = 0x8000

  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }

  return btoa(binary)
}

export function decodeBase64(value: string): string {
  const compact = value.replace(/\s+/g, '')
  if (!compact) return ''

  // Accept URL-safe Base64 and missing padding as well.
  const standard = compact.replace(/-/g, '+').replace(/_/g, '/')
  if (standard.length % 4 === 1) {
    throw new Error('Base64 inválido')
  }

  const padded = standard.padEnd(Math.ceil(standard.length / 4) * 4, '=')
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(padded)) {
    throw new Error('Base64 inválido')
  }

  const binary = atob(padded)
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
  return new TextDecoder('utf-8').decode(bytes)
}
