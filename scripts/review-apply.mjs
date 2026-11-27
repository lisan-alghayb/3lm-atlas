// review-apply.mjs: writes reviewers' decisions from the review portal into the
// authored data files.
//   npm run review:apply -- review/decisions.json [--dry-run]
// A decision is skipped, with a printed reason, when its hash is stale, its
// date is invalid, its reviewer is not listed for that tradition, the tradition
// does not fit the item, or it lacks what its kind needs.
// applyDecisions(data, decisions) is pure: it works on a copy and never
// changes what it is given.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { checkSchema } from './check-schema.mjs'
import { hashOf, kindOf, reviewIsCurrent, translationHashOf } from './hash.mjs'
import { checkReview, checkShape, checkTranslations, isRealDate, loadData, MODEL_NAME, traditionsOf } from './validate.mjs'
import { traditionsFor } from './review-export.mjs'

const DECISIONS = ['accept', 'object', 'withdraw']
const CHECKS = ['teaching', 'placement', 'sources', 'order']
const STATUS_OF = { accept: 'accepted', object: 'objected', withdraw: 'withdrawn' }

const list = (x) => (Array.isArray(x) ? x : [])
const hasText = (x) => typeof x === 'string' && x.trim() !== ''
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

function indexItems(data) {
  const byId = new Map()
  for (const item of list(data.outline?.statements)) byId.set(item.id, item)
  for (const item of list(data.topics?.topics)) byId.set(item.id, item)
  for (const item of list(data.dependencies?.dependencies)) byId.set(item.id, item)
  return byId
}

function reviewerListed(data, name, tradition, language = 'en') {
  const defaultLang = data.languages?.defaultLanguage ?? 'en'
  return list(data.reviewers?.reviewers).some((r) => {
    const langs = Array.isArray(r.languages) && r.languages.length ? r.languages : [defaultLang]
    return r.name === name && list(r.traditions).includes(tradition) && langs.includes(language)
  })
}

function translationEntryOf(data, lang, id, kind) {
  const sec = kind === 'statement' ? 'statements' : kind === 'topic' ? 'topics' : 'dependencies'
  return data.translations?.[lang]?.[sec]?.[id] ?? null
}

// What a decision of this kind needs beyond the basics, or null when it has it.
function missingPart(d, reviewHolder) {
  if (d.decision === 'accept') {
    return list(d.checks).some((c) => CHECKS.includes(c))
      ? null
      : 'an acceptance needs at least one check (teaching, placement, sources or order)'
  }
  if (!hasText(d.reason)) return `${d.decision === 'object' ? 'an objection' : 'a withdrawal'} needs a reason`
  const prior = reviewHolder?.reviews?.[d.tradition]?.status
  if (d.decision === 'withdraw' && prior !== 'accepted' && prior !== 'objected') {
    return `there is no ${d.tradition} acceptance or objection to withdraw`
  }
  return null
}

// The reason a decision cannot be applied to this item now, or null.
export function problemWith(d, item, data, defaultDecisionLang = null) {
  if (!d || typeof d !== 'object') return 'decision entry is not an object'
  if (!item) return `there is no item with the id ${d.id}`
  if (!DECISIONS.includes(d.decision)) return `"${d.decision}" is not a decision (accept, object or withdraw)`
  const kind = kindOf(item)
  if (kind !== d.kind) return `the decision says this is a ${d.kind} but ${d.id} is a ${kind}`
  if (!isRealDate(d.on)) return `the review date "${d.on}" is not a real YYYY-MM-DD date`
  if (MODEL_NAME.test(String(d.by ?? ''))) return `the reviewer name "${d.by}" looks like a model or bot`
  const defLang = data.languages?.defaultLanguage ?? 'en'
  const lang = d.language ?? defaultDecisionLang ?? defLang
  const isSecondary = lang !== defLang
  let reviewHolder = item
  if (isSecondary) {
    const entry = translationEntryOf(data, lang, d.id, kind)
    if (!entry) return `there is no ${lang} translation for ${d.id}`
    if (entry.sourceHash !== hashOf(item, kind)) {
      return `the ${lang} translation for ${d.id} is stale relative to the canonical English item`
    }
    if (d.hash !== translationHashOf(lang, entry, kind)) {
      return `the ${lang} translation has changed since the export (its hash no longer matches)`
    }
    if (d.decision === 'accept') {
      const enRec = item.reviews?.[d.tradition]
      if (!enRec || enRec.status !== 'accepted' || !reviewIsCurrent(item, enRec, kind)) {
        return `the canonical ${defLang} item ${d.id} is not yet accepted for ${d.tradition}`
      }
    }
    reviewHolder = entry
  } else if (d.hash !== hashOf(item, kind)) {
    return 'the item has changed since the export (its hash no longer matches)'
  }
  const traditions = traditionsOf(data)
  if (!traditionsFor(item.graph, traditions).includes(d.tradition)) {
    return `a ${item.graph} item cannot take a ${d.tradition} review`
  }
  if (!reviewerListed(data, d.by, d.tradition, lang)) {
    return isSecondary
      ? `${d.by} is not listed as a ${d.tradition} (${lang}) reviewer`
      : `${d.by} is not listed as a ${d.tradition} reviewer`
  }
  return missingPart(d, reviewHolder)
}

function recordFor(d) {
  const status = STATUS_OF[d.decision]
  const validChecks = [...new Set(list(d.checks).filter((c) => CHECKS.includes(c)))]
  if (d.decision === 'accept') {
    const out = { status, by: d.by, on: d.on, checks: validChecks, hash: d.hash }
    if (hasText(d.reason)) out.reason = d.reason
    return out
  }
  return { status, by: d.by, on: d.on, checks: validChecks, hash: d.hash, reason: d.reason }
}

// Oldest first by `on`; ties keep the order of the file.
function inOrder(decisions) {
  return decisions
    .map((d, i) => ({ d, i }))
    .sort((a, b) => cmp(String(a.d?.on ?? '\uffff'), String(b.d?.on ?? '\uffff')) || a.i - b.i)
    .map((x) => x.d)
}

export function applyDecisions(data, decisions, { language = null } = {}) {
  const copy = structuredClone(data)
  const defLang = copy.languages?.defaultLanguage ?? 'en'
  const items = indexItems(copy)
  const applied = []
  const skipped = []
  for (const d of inOrder(list(decisions))) {
    const item = d && typeof d === 'object' ? items.get(d.id) : null
    const why = problemWith(d, item, copy, language)
    if (why) {
      skipped.push({ decision: d, why })
      continue
    }
    const effLang = d.language ?? language ?? defLang
    const target = effLang !== defLang ? translationEntryOf(copy, effLang, d.id, kindOf(item)) : item
    target.reviews = { ...(target.reviews ?? {}), [d.tradition]: recordFor(d) }
    applied.push(d)
  }
  return { data: copy, applied, skipped }
}

const describe = (d) =>
  d && typeof d === 'object'
    ? `${d.id}${d.language ? ` [${d.language}]` : ''} (${d.tradition} ${d.decision} by ${d.by})`
    : '(invalid decision)'

export function summaryLines({ applied, skipped }, dryRun) {
  const lines = []
  for (const d of applied) lines.push(`${dryRun ? 'would write' : 'wrote'}  ${describe(d)}`)
  for (const s of skipped) lines.push(`skipped  ${describe(s.decision)}: ${s.why}`)
  lines.push(`${dryRun ? 'Dry run: ' : ''}applied ${applied.length}, skipped ${skipped.length}.`)
  return lines
}

const toText = (obj) => `${JSON.stringify(obj, null, 2)}\n`

function writeChanged(root, before, after) {
  const files = [['outline', 'outline.json'], ['topics', 'topics.json'], ['dependencies', 'dependencies.json']]
  for (const [key, file] of files) {
    if (toText(before[key]) !== toText(after[key])) writeFileSync(join(root, 'data', file), toText(after[key]))
  }
  for (const [lang, overlay] of Object.entries(after.translations ?? {})) {
    if (toText(before.translations?.[lang]) !== toText(overlay)) {
      writeFileSync(join(root, 'data', 'translations', `${lang}.json`), toText(overlay))
    }
  }
}

function main(argv) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const langIdx = argv.indexOf('--lang')
  const flagLang = langIdx >= 0 ? argv[langIdx + 1] : null
  if (langIdx >= 0 && (!flagLang || flagLang.startsWith('-'))) {
    console.error('usage: npm run review:apply -- <decisions file> [--dry-run] [--lang <code>]')
    return 2
  }
  const isLangValue = (i) => langIdx >= 0 && i === langIdx + 1
  const unknownFlag = argv.find((a, i) => a.startsWith('--') && a !== '--dry-run' && a !== '--lang' && !isLangValue(i))
  if (unknownFlag) {
    console.error(`unknown option: ${unknownFlag}. usage: npm run review:apply -- <decisions file> [--dry-run] [--lang <code>]`)
    return 2
  }
  const dryRun = argv.includes('--dry-run')
  const file = argv.find((a, i) => !a.startsWith('--') && !isLangValue(i))
  if (!file) {
    console.error('usage: npm run review:apply -- <decisions file> [--dry-run] [--lang <code>]')
    return 2
  }
  let parsed
  try {
    parsed = JSON.parse(readFileSync(resolve(file), 'utf8'))
  } catch (error) {
    console.error(`Could not read ${file}: ${error.message}`)
    return 1
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !Array.isArray(parsed.decisions)) {
    console.error(`${file} must be a JSON object with a "decisions" array.`)
    return 1
  }
  const schema = JSON.parse(readFileSync(join(root, 'schema/review-decisions.schema.json'), 'utf8'))
  const schemaErrors = checkSchema(parsed, schema)
  if (schemaErrors.length) {
    for (const e of schemaErrors) console.error(`${file} schema error: ${e}`)
    return 1
  }
  const data = loadData(root)
  const result = applyDecisions(data, parsed.decisions, { language: flagLang ?? parsed.language ?? null })
  // Verify post-apply shape, review, and translation integrity (allowing R-05 pending base split).
  const postProblems = [
    ...checkShape(result.data).failures,
    ...checkReview(result.data).failures.filter((f) => f.rule !== 'R-05'),
    ...checkTranslations(result.data).failures,
  ]
  if (postProblems.length) {
    for (const f of postProblems) console.error(`${f.rule}  ${f.id}  ${f.message}`)
    return 1
  }
  for (const line of summaryLines(result, dryRun)) console.log(line)
  if (!dryRun && result.applied.length) writeChanged(root, data, result.data)
  return 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) process.exit(main(process.argv.slice(2)))
