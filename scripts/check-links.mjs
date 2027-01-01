#!/usr/bin/env node
/**
 * Validates every tool URL in docs/*.csv in one batch (no per-site prompts).
 * Usage: node scripts/check-links.mjs [--json]
 * Exit 1 when a link is definitively dead (404/410 or DNS failure).
 * 401/403/429/timeouts are reported as "inconclusive" (bot walls), not dead.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const docsDir = resolve(root, 'docs')
const asJson = process.argv.includes('--json')
const CONCURRENCY = 16
const TIMEOUT_MS = 12000

const urls = new Map()
for (const file of readdirSync(docsDir).filter((f) => f.endsWith('.csv') && f !== 'category.csv')) {
  const text = readFileSync(resolve(docsDir, file), 'utf8')
  for (const match of text.matchAll(/https?:\/\/[^\s",]+/g)) {
    const url = match[0]
    if (!urls.has(url)) urls.set(url, [])
    urls.get(url).push(file)
  }
}

async function check(url) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(url, {
        method,
        redirect: 'follow',
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { 'user-agent': 'fordev-link-check/1.0' },
      })
      if (method === 'HEAD' && [403, 405, 501].includes(res.status)) continue
      return { url, status: res.status, final: res.url }
    } catch (error) {
      if (method === 'HEAD') continue
      const code = error?.cause?.code ?? error?.name ?? 'ERROR'
      return { url, status: 0, final: url, error: String(code) }
    }
  }
}

const list = [...urls.keys()]
const results = []
let index = 0
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    while (index < list.length) {
      const url = list[index++]
      results.push(await check(url))
    }
  }),
)

const dead = results.filter(
  (r) => r.status === 404 || r.status === 410 || r.error === 'ENOTFOUND',
)
const inconclusive = results.filter(
  (r) => !dead.includes(r) && (r.status === 0 || r.status >= 400),
)
const redirects = results.filter((r) => r.final.replace(/\/$/, '') !== r.url.replace(/\/$/, ''))

if (asJson) {
  console.log(JSON.stringify({ total: results.length, dead, inconclusive, redirects }, null, 2))
} else {
  console.log(`${results.length} URLs únicas verificadas`)
  console.log(`online: ${results.length - dead.length - inconclusive.length}`)
  for (const r of dead) console.log(`MORTO ${r.status || r.error} ${r.url} (${urls.get(r.url).join(', ')})`)
  for (const r of inconclusive) console.log(`INCONCLUSIVO ${r.status || r.error} ${r.url}`)
  for (const r of redirects) console.log(`REDIRECT ${r.url} -> ${r.final}`)
}
process.exit(dead.length > 0 ? 1 : 0)
