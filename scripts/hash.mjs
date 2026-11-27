// The hash that binds a review to what was reviewed.
// If any reviewed field of an item changes, its hash changes, and an earlier
// review no longer counts (docs: data-model, "Reviews").
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

// The reviewed fields of each kind of item, in a fixed order.
export const REVIEWED_FIELDS = {
  statement: [
    'subject', 'domain', 'ageRangeStart', 'ageRangeEnd', 'graph',
    'summary', 'notTaught', 'authority', 'drawnFrom', 'claims', 'difference', 'replaces',
  ],
  topic: [
    'type', 'subject', 'domain', 'name', 'description', 'evidence',
    'assessmentPrompt', 'ageRangeStart', 'ageRangeEnd', 'agesByTradition',
    'graph', 'authority', 'applicability', 'drawnFrom', 'claims', 'difference', 'counterparts', 'replaces',
  ],
  link: ['topicId', 'prerequisiteId', 'strength', 'reason', 'graph'],
}

// Localized prose fields hashed for a sidecar translation review.
export const TRANSLATED_FIELDS = {
  statement: ['summary', 'difference', 'claims'],
  topic: ['name', 'description', 'evidence', 'assessmentPrompt', 'difference', 'claims'],
  link: ['reason'],
}

// Which kind an item is, from its id.
export function kindOf(item) {
  const id = String(item?.id ?? '')
  if (id.startsWith('bo_')) return 'statement'
  if (id.startsWith('bt_')) return 'topic'
  if (id.startsWith('bl_')) return 'link'
  throw new Error(`cannot tell what kind of item this is: ${id || '(no id)'}`)
}

// JSON with object keys sorted, so that key order never changes the hash, and
// undefined properties omitted just as JSON.stringify omits them.
function canonical(value) {
  if (value === undefined) return 'null'
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  const keys = Object.keys(value).filter((k) => value[k] !== undefined).sort(cmp)
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`
}

function fieldValue(item, field) {
  if (field === 'subject') return item.subjectSlug ?? item.subject ?? null
  if (field === 'domain') return item.domainSlug ?? item.domain ?? null
  if (field === 'drawnFrom') {
    if (!Array.isArray(item.drawnFrom) || item.drawnFrom.length === 0) return null
    return [...new Set(item.drawnFrom)].sort(cmp)
  }
  if (field === 'counterparts') {
    const raw = Array.isArray(item.counterparts)
      ? item.counterparts
      : typeof item.counterpart === 'string'
        ? [item.counterpart]
        : []
    return raw.length > 0 ? [...new Set(raw)].sort(cmp) : null
  }
  if (field === 'replaces') {
    return Array.isArray(item.replaces) && item.replaces.length > 0
      ? [...new Set(item.replaces)].sort(cmp)
      : null
  }
  if (field === 'applicability') {
    return item.applicability && item.applicability !== 'all' ? item.applicability : null
  }
  return item[field] ?? null
}

// The reviewed fields of an item, as one canonical string.
export function reviewedText(item, kind = kindOf(item)) {
  const fields = REVIEWED_FIELDS[kind]
  if (!fields) throw new Error(`unknown kind: ${kind}`)
  // A missing field and a null/empty set field hash alike.
  return canonical(fields.map((f) => [f, fieldValue(item, f)]))
}

// The SHA-256 of an item's reviewed fields, as hex.
export function hashOf(item, kind = kindOf(item)) {
  return createHash('sha256').update(`${kind}\n${reviewedText(item, kind)}`).digest('hex')
}

// True when a review record was made against the item as it is now.
export function reviewIsCurrent(item, review, kind = kindOf(item)) {
  return Boolean(review && typeof review.hash === 'string' && review.hash === hashOf(item, kind))
}

function translatedFieldValue(entry, field) {
  const val = entry?.[field]
  if (val === undefined || val === null) return null
  if (Array.isArray(val) && val.length === 0) return null
  return val
}

// The SHA-256 binding a translation review to the target language, canonical sourceHash,
// and localized prose fields.
export function translationHashOf(language, entry, kind) {
  const fields = TRANSLATED_FIELDS[kind]
  if (!fields) throw new Error(`unknown kind: ${kind}`)
  const payload = canonical(fields.map((f) => [f, translatedFieldValue(entry, f)]))
  return createHash('sha256')
    .update(`translation\n${language}\n${kind}\n${entry?.sourceHash ?? ''}\n${payload}`)
    .digest('hex')
}

// True when a translation matches the current canonical item AND its review matches the translation.
export function translationReviewIsCurrent(language, canonicalItem, entry, review, kind = kindOf(canonicalItem)) {
  if (!entry || !review || typeof review.hash !== 'string') return false
  if (entry.sourceHash !== hashOf(canonicalItem, kind)) return false
  return review.hash === translationHashOf(language, entry, kind)
}

// Run directly: print the hash of one item by id.  node scripts/hash.mjs bt_xxxxxxxxxx [--lang ar]
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2)
  const id = args.find((a) => !a.startsWith('--'))
  const langIdx = args.indexOf('--lang')
  const lang = langIdx >= 0 ? args[langIdx + 1] : null
  if (!id || (langIdx >= 0 && !lang)) {
    console.error('usage: node scripts/hash.mjs <item id> [--lang <code>]')
    process.exit(2)
  }
  const dataDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'data')
  const read = (name) => JSON.parse(readFileSync(join(dataDir, name), 'utf8'))
  const all = [
    ...read('outline.json').statements,
    ...read('topics.json').topics,
    ...read('dependencies.json').dependencies,
  ]
  const item = all.find((x) => x.id === id)
  if (!item) {
    console.error(`no item with id ${id}`)
    process.exit(1)
  }
  if (!lang || lang === 'en') {
    console.log(hashOf(item))
  } else {
    const kind = kindOf(item)
    const section = kind === 'statement' ? 'statements' : kind === 'topic' ? 'topics' : 'dependencies'
    const trFile = read(join('translations', `${lang}.json`))
    const entry = trFile?.[section]?.[id]
    if (!entry) {
      console.error(`no ${lang} translation for ${id}`)
      process.exit(1)
    }
    console.log(translationHashOf(lang, entry, kind))
  }
}
