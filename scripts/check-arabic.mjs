// check-arabic.mjs: lists every run of Arabic script in the files a reader can see.
//   npm run check:arabic
// The rule of this repository is that no verse of the Qur'an and no hadith is
// ever typed into the data. Arabic script cannot be banned outright, because a
// topic on reading must be able to show a letter. So this script lists every run,
// and confirms that none of the runs is 3+ words or a multi-word sacred ligature.
//   A run of 1 or 2 words (a letter, a mark, a word or two): allowed, listed.
//   A run of 3 words or more (or multi-word ligature such as U+FDFD): needs confirmation.
//   Standalone honorific ligature (U+FDFA) in English prose is allowed and not listed.
// Exit code 0 when no run needs confirming, else 1.
// findArabicRuns(text) and scanValue(value, path) are pure, so tests need no files.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const LONG_RUN_WORDS = 3

// Arabic, Supplement, Extended-B, Extended-A, Extended-C, Presentation Forms A & B
// (excluding standalone U+FDFA honorific and U+FEFF UTF-8 BOM).
const ARABIC = '[\\u0600-\\u06FF\\u0750-\\u077F\\u0870-\\u08FF\\uFB50-\\uFDF9\\uFDFB-\\uFDFF\\uFE70-\\uFEFE\\u{10EC0}-\\u{10EFF}]'
const SACRED_MULTIWORD_LIGATURE = /[\uFDF4\uFDFB-\uFDFD]/u
const JOINER = '[\\u200C\\u200D]'
const BIDI = '[\\u200E\\u200F\\u061C\\u2066-\\u2069\\u202A-\\u202E]'
const WORD = `${ARABIC}(?:${ARABIC}|${JOINER}(?=${ARABIC}))*`
// Bridge words across whitespace, bidi marks, intra-clause punctuation/quotes, or a flanked U+FDFA.
const GAP = `(?:[\\s\\u00A0]|${BIDI}|[«»"“”'‘’،؛,:\\-–—]|\\uFDFA)+`
const RUN = new RegExp(`${WORD}(?:${GAP}${WORD})*`, 'gu')
const WORD_FINDER = new RegExp(WORD, 'gu')

function countRunWords(run) {
  let words = 0
  for (const w of run.matchAll(WORD_FINDER)) {
    words += SACRED_MULTIWORD_LIGATURE.test(w[0]) ? LONG_RUN_WORDS : 1
  }
  return words
}

// Every run of Arabic script in the text: [{ run, words, index }].
export function findArabicRuns(text) {
  const out = []
  for (const m of String(text ?? '').matchAll(RUN)) {
    out.push({ run: m[0], words: countRunWords(m[0]), index: m.index })
  }
  return out
}

export const classify = (words) => (words >= LONG_RUN_WORDS ? 'confirm' : 'allowed')

// Every run in the strings of a JSON value: [{ path, id, run, words, index }].
// `id` is the id of the nearest enclosing object that has a string `id`, else null.
export function scanValue(value, path = '$', id = null) {
  if (typeof value === 'string') return findArabicRuns(value).map((r) => ({ path, id, ...r }))
  if (Array.isArray(value)) return value.flatMap((v, i) => scanValue(v, `${path}[${i}]`, id))
  if (value && typeof value === 'object') {
    const here = typeof value.id === 'string' ? value.id : id
    return Object.entries(value).flatMap(([k, v]) => scanValue(v, `${path}.${k}`, here))
  }
  return []
}

// ---------- which files ----------

const walk = (dir, keep = () => true) => {
  if (!existsSync(dir)) return []
  const out = []
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) { if (keep(p, name)) out.push(...walk(p, keep)) } else if (keep(p, name)) out.push(p)
  }
  return out
}

const inFolder = (dir) =>
  existsSync(dir) ? readdirSync(dir).sort().map((n) => join(dir, n)).filter((p) => statSync(p).isFile()) : []

// Sacred-quote markers forbidden even inside Arabic-script translation files:
// ornate Qur'anic brackets, end-of-ayah/hizb/sajdah/waqf marks, Bismillah ligature,
// and direct Qur'an/hadith quotation formulas.
const SACRED_QUOTE_IN_ARABIC = /[\uFD3E\uFD3F\uFDFD\u06DD\u06DE\u06E9\u06D6-\u06DC]|(?:قال\s+(?:الله\s+)?تعالى|قال\s+(?:رسول\s+الله|النبي)(?:\s*\uFDFA|\s*صلى\s+الله\s+عليه(?:\s+وآله)?\s+وسلم)?\s*[:«"“]|\b(?:حدثنا|أخبرنا)\b)/gu

export function findSacredQuotes(text) {
  const out = []
  for (const m of String(text ?? '').matchAll(SACRED_QUOTE_IN_ARABIC)) {
    out.push({ run: m[0], words: LONG_RUN_WORDS, index: m.index })
  }
  return out
}

export function scanSacredValue(value, path = '$', id = null) {
  if (typeof value === 'string') return findSacredQuotes(value).map((r) => ({ path, id, ...r }))
  if (Array.isArray(value)) return value.flatMap((v, i) => scanSacredValue(v, `${path}[${i}]`, id))
  if (value && typeof value === 'object') {
    const here = typeof value.id === 'string' ? value.id : id
    return Object.entries(value).flatMap(([k, v]) => scanSacredValue(v, `${path}.${k}`, here))
  }
  return []
}

function arabicScriptCodes(root) {
  const p = join(root, 'data', 'languages.json')
  if (!existsSync(p)) return new Set(['ar', 'ur', 'fa'])
  try {
    const j = JSON.parse(readFileSync(p, 'utf8'))
    return new Set(
      (j.languages ?? []).filter((l) => l.script === 'Arab').map((l) => l.code),
    )
  } catch {
    return new Set(['ar', 'ur', 'fa'])
  }
}

function isArabicScriptTarget(relFile, arabCodes) {
  const m1 = /^data\/translations\/([^/]+)\.json$/.exec(relFile)
  if (m1 && arabCodes.has(m1[1])) return true
  const m2 = /^published\/([^/]+)\/(?:[^/]+\.json|guides\/[^/]+\.html|exports\/[^/]+\.csv)$/.exec(relFile)
  if (m2 && arabCodes.has(m2[1])) return true
  const m3 = /^review\/taxonomy-content\.([^/.]+)\.json$/.exec(relFile)
  if (m3 && arabCodes.has(m3[1])) return true
  const m4 = /^README\.([^/.]+)\.md$/.exec(relFile)
  if (m4 && arabCodes.has(m4[1])) return true
  return false
}

export function filesToScan(root) {
  const at = (...p) => join(root, ...p)
  const files = [
    ...inFolder(at('data')).filter((p) => p.endsWith('.json') && !p.endsWith('manifest.json') && !p.endsWith('languages.json')),
    ...walk(at('data', 'translations')).filter((p) => p.endsWith('.json')),
    ...walk(at('published')).filter((p) => p.endsWith('.json') || p.endsWith('.html') || p.endsWith('.csv')),
    ...inFolder(at('review')).filter((p) => p.endsWith('.json')),
    ...inFolder(at('releases')).filter((p) => p.endsWith('.json') || p.endsWith('.md')),
    ...walk(at('drafts'), (_p, name) => !['trace', 'check', 'HELD.json'].includes(name)),
    ...inFolder(root).filter((p) => p.endsWith('.md') && !p.includes('LICENSE')),
    ...walk(at('docs'), (d) => d !== at('docs', 'syllabus-notes')).filter((p) => p.endsWith('.md')),
  ]
  return [...new Set(files)].filter((p) => existsSync(p) && statSync(p).isFile())
}

const lineOf = (text, index) => text.slice(0, index).split('\n').length

// Parses RFC 4180 CSV (with optional leading UTF-8 BOM) into [{ row, col, value }].
export function parseCsvCells(rawText) {
  const text = String(rawText ?? '').replace(/^\uFEFF/, '')
  const cells = []
  let row = 1
  let col = 1
  let cur = ''
  let inQuotes = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        cur += '"'
        i++
      } else if (ch === '"') {
        inQuotes = false
      } else {
        cur += ch
      }
    } else if (ch === '"' && cur === '') {
      inQuotes = true
    } else if (ch === ',') {
      cells.push({ row, col, value: cur })
      cur = ''
      col++
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      cells.push({ row, col, value: cur })
      cur = ''
      row++
      col = 1
    } else {
      cur += ch
    }
  }
  if (cur !== '' || col > 1) cells.push({ row, col, value: cur })
  return cells
}

export function scanCsvText(text, { sacredOnly = false } = {}) {
  const found = []
  for (const { row, col, value } of parseCsvCells(text)) {
    const where = `row ${row} col ${col}`
    if (!sacredOnly) {
      for (const r of findArabicRuns(value)) found.push({ ...r, where, path: null })
    }
    for (const q of findSacredQuotes(value)) {
      if (!found.some((x) => x.where === where && x.index === q.index)) {
        found.push({ ...q, where, path: null })
      }
    }
  }
  return found
}

export function scanHtmlText(text, { sacredOnly = false } = {}) {
  const raw = String(text ?? '')
  const found = []
  // Scan embedded JSON script blocks via JSON walker first so adjacent keys do not merge.
  const jsonBlocks = []
  const withoutJsonScripts = raw.replace(/<script\b[^>]*type=["']application\/json["'][^>]*>([\s\S]*?)<\/script>/gi, (full, inner, offset) => {
    jsonBlocks.push({ inner, baseLine: lineOf(raw, offset) })
    return '\n'.repeat(full.split('\n').length - 1)
  })
  for (const blk of jsonBlocks) {
    try {
      const parsed = JSON.parse(blk.inner)
      if (!sacredOnly) {
        for (const r of scanValue(parsed, '$')) found.push({ ...r, where: r.id ?? r.path })
      }
      for (const q of scanSacredValue(parsed, '$')) found.push({ ...q, where: q.id ?? q.path })
    } catch {
      const finder = sacredOnly ? findSacredQuotes : findArabicRuns
      for (const r of finder(blk.inner)) found.push({ ...r, where: `line ${blk.baseLine + lineOf(blk.inner, r.index) - 1}`, path: null })
    }
  }
  // Replace HTML tags with spaces/newlines while preserving line numbers.
  const stripped = withoutJsonScripts.replace(/<[^>]*>/g, (tag) => tag.replace(/[^\n]/g, ' '))
  if (!sacredOnly) {
    for (const r of findArabicRuns(stripped)) found.push({ ...r, where: `line ${lineOf(stripped, r.index)}`, path: null })
  }
  for (const q of findSacredQuotes(stripped)) {
    const w = `line ${lineOf(stripped, q.index)}`
    if (!found.some((x) => x.where === w && x.index === q.index)) found.push({ ...q, where: w, path: null })
  }
  return found
}

// Every run in one file: [{ file, where, path, run, words, kind }].
export function scanFile(root, path, arabCodes = arabicScriptCodes(root)) {
  const file = relative(root, path).replaceAll('\\', '/')
  const text = readFileSync(path, 'utf8')
  const sacredOnly = isArabicScriptTarget(file, arabCodes)
  const finder = sacredOnly ? findSacredQuotes : findArabicRuns
  const valScanner = sacredOnly ? scanSacredValue : scanValue
  const byLine = () => finder(text).map((f) => ({ ...f, where: `line ${lineOf(text, f.index)}` }))
  let found
  if (path.endsWith('.json')) {
    try {
      found = valScanner(JSON.parse(text), '$').map((f) => ({ ...f, where: f.id ?? f.path }))
    } catch {
      found = byLine()
    }
  } else if (path.endsWith('.csv')) {
    found = scanCsvText(text, { sacredOnly })
  } else if (path.endsWith('.html')) {
    found = scanHtmlText(text, { sacredOnly })
  } else {
    found = byLine()
  }
  return found.map((f) => ({ file, where: f.where, path: f.path ?? null, run: f.run, words: f.words, kind: classify(f.words) }))
}

export const scanRepo = (root) => {
  const arabCodes = arabicScriptCodes(root)
  return filesToScan(root).flatMap((p) => scanFile(root, p, arabCodes))
}

// Scans an arbitrary exported bundle directory across .json, .md, .html, and .csv files.
export function scanDirectory(dir, arabCodes = new Set(['ar', 'ur', 'fa'])) {
  const scannable = walk(dir).filter(
    (p) =>
      (p.endsWith('.json') && !p.endsWith('manifest.json') && !p.endsWith('languages.json')) ||
      (p.endsWith('.md') && !p.includes('LICENSE')) ||
      p.endsWith('.html') ||
      p.endsWith('.csv'),
  )
  return scannable.flatMap((p) => scanFile(dir, p, arabCodes))
}

// ---------- the command ----------

function main() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const args = process.argv.slice(2)
  const dirIdx = args.indexOf('--dir')
  let runs
  if (dirIdx >= 0) {
    const target = args[dirIdx + 1]
    if (!target || target.startsWith('-')) {
      console.error('--dir requires a directory path')
      process.exit(2)
    }
    runs = scanDirectory(resolve(target), arabicScriptCodes(root))
  } else {
    runs = scanRepo(root)
  }
  const short = runs.filter((r) => r.kind === 'allowed')
  const long = runs.filter((r) => r.kind === 'confirm')
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`
  const show = (r) => `  ${r.file}  ${r.where}  ${plural(r.words, 'word')}  ${r.run}`
  if (short.length) console.log(`Allowed, listed (1 to ${LONG_RUN_WORDS - 1} words):\n${short.map(show).join('\n')}\n`)
  if (long.length) console.log(`Needs a person to confirm (${LONG_RUN_WORDS} words or more):\n${long.map(show).join('\n')}\n`)
  console.log(`${plural(short.length, 'short run')} listed, ${plural(long.length, 'long run')} needing confirmation.`)
  process.exit(long.length === 0 ? 0 : 1)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main()
