// Prints a new id that is not in the data, the drafts, or the retired list.
//   node scripts/new-id.mjs topic        -> bt_xxxxxxxxxx
//   node scripts/new-id.mjs statement 5  -> five bo_ ids
//   node scripts/new-id.mjs link         -> bl_xxxxxxxxxx
import { randomBytes } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const PREFIX = { topic: 'bt_', statement: 'bo_', link: 'bl_' }
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'
const ID_RE = /^b[tlo]_[A-Za-z0-9_-]{10}$/
const DEFAULT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

// Ten characters from [A-Za-z0-9_-]. 64 symbols, so each byte maps evenly.
export function randomTail() {
  const bytes = randomBytes(10)
  let out = ''
  for (const b of bytes) out += ALPHABET[b & 63]
  return out
}

function collectIds(value, out) {
  if (!value || typeof value !== 'object') return
  if (Array.isArray(value)) {
    for (const v of value) {
      if (typeof v === 'string' && ID_RE.test(v)) out.add(v)
      else collectIds(v, out)
    }
    return
  }
  if (typeof value.id === 'string' && ID_RE.test(value.id)) out.add(value.id)
  if (typeof value.by === 'string' && ID_RE.test(value.by)) out.add(value.by)
  for (const v of Object.values(value)) collectIds(v, out)
}

function walkDraftIds(dir, out) {
  if (!existsSync(dir)) return
  for (const name of readdirSync(dir)) {
    if (name === 'trace' || name === 'check') continue
    const p = join(dir, name)
    if (statSync(p).isDirectory()) {
      walkDraftIds(p, out)
    } else if (name.endsWith('.json')) {
      try {
        collectIds(JSON.parse(readFileSync(p, 'utf8')), out)
      } catch { /* ignore unreadable scratch json */ }
    }
  }
}

// Every id already in use, from the data, the drafts and the retired list.
export function takenIds(root = DEFAULT_ROOT) {
  const rootPath = root instanceof URL ? fileURLToPath(root) : String(root)
  const taken = new Set()
  const read = (rel) => {
    const p = join(rootPath, rel)
    return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null
  }
  for (const s of read('data/outline.json')?.statements ?? []) taken.add(s.id)
  for (const t of read('data/topics.json')?.topics ?? []) taken.add(t.id)
  for (const d of read('data/dependencies.json')?.dependencies ?? []) taken.add(d.id)
  for (const r of read('data/retired.json')?.retired ?? []) taken.add(r.id)
  const released = read('releases/ids.json')
  for (const id of Array.isArray(released) ? released : released?.ids ?? []) taken.add(id)
  walkDraftIds(join(rootPath, 'drafts'), taken)
  return taken
}

export function newId(kind, taken = takenIds()) {
  const prefix = PREFIX[kind]
  if (!prefix) throw new Error(`kind must be one of: ${Object.keys(PREFIX).join(', ')}`)
  for (;;) {
    const id = prefix + randomTail()
    if (!taken.has(id)) {
      taken.add(id)
      return id
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const kind = process.argv[2]
  const count = Number(process.argv[3] ?? 1)
  if (!PREFIX[kind] || !Number.isInteger(count) || count < 1) {
    console.error('usage: node scripts/new-id.mjs <topic|statement|link> [count]')
    process.exit(2)
  }
  const taken = takenIds()
  for (let i = 0; i < count; i++) console.log(newId(kind, taken))
}
