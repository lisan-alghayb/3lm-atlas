// review-export.mjs: writes review/taxonomy-content.json, the file the app's
// staff portal reads so people can accept, object to or withdraw items.
// It lists every statement, topic and link that still awaits a review from a
// tradition, plus every item already accepted, so a reviewer can withdraw, and
// projects every field covered by REVIEWED_FIELDS in scripts/hash.mjs.
//   npm run review:export
// buildExport(data, { now, commit }) is pure. `data` has the shape that
// validate.mjs loads: data.outline.statements, data.topics.topics, and so on.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { checkSchema } from './check-schema.mjs'
import { selectReviewSlice } from './audit-slice.mjs'
import { hashOf, kindOf, reviewIsCurrent, translationHashOf, translationReviewIsCurrent } from './hash.mjs'
import { loadData, traditionsOf } from './validate.mjs'

const DEFAULT_TRADITIONS = ['sunni', 'shia']
const NOT_TAUGHT = 'Not taught at this age.'

const list = (x) => (Array.isArray(x) ? x : [])

// The traditions that must review an item of this graph.
export function traditionsFor(graph, traditions = DEFAULT_TRADITIONS) {
  return graph === 'base' ? [...traditions] : [graph]
}

// The record for a tradition, if it has the wanted status and is not stale.
function currentRecord(item, tradition, status) {
  const rec = item.reviews?.[tradition]
  if (!rec || rec.status !== status) return null
  return reviewIsCurrent(item, rec) ? rec : null
}

function statementText(s) {
  return s.notTaught ? NOT_TAUGHT : s.summary
}

function topicText(t) {
  const lines = [`${t.name}. ${t.description}`]
  if (list(t.evidence).length) {
    lines.push('', 'The child shows this by:', ...t.evidence.map((e) => `- ${e}`))
  }
  if (t.assessmentPrompt) lines.push('', `Question: ${t.assessmentPrompt}`)
  const meta = [`Type: ${t.type}`]
  if (t.applicability && t.applicability !== 'all') meta.push(`Applies to: ${t.applicability}`)
  if (t.agesByTradition) {
    const spans = Object.entries(t.agesByTradition).map(([tr, sp]) => `${tr} ${sp.start}-${sp.end}`).join(', ')
    if (spans) meta.push(`Ages by tradition: ${spans}`)
  }
  const cps = list(t.counterparts).length ? t.counterparts : t.counterpart ? [t.counterpart] : []
  if (cps.length) meta.push(`Counterparts: ${cps.join(', ')}`)
  if (list(t.replaces).length) meta.push(`Replaces: ${t.replaces.join(', ')}`)
  lines.push('', meta.join(' · '))
  return lines.join('\n')
}

function linkText(l, topicById) {
  const name = (id) => topicById.get(id)?.name ?? id
  const strength = l.strength === 'hard' ? 'needed' : 'helpful'
  return `${name(l.topicId)} stands on ${name(l.prerequisiteId)} (${strength}): ${l.reason}`
}

// Where an item sits. A link takes its place from the topic that stands on the other.
function placeOf(item, kind, topicById) {
  const source = kind === 'link' ? topicById.get(item.topicId) ?? {} : item
  return {
    subject: source.subject ?? null,
    domain: source.domain ?? null,
    subjectSlug: source.subjectSlug ?? null,
    domainSlug: source.domainSlug ?? null,
    ageRangeStart: source.ageRangeStart ?? null,
    ageRangeEnd: source.ageRangeEnd ?? null,
  }
}

function drawnFromOf(item, titleBySlug) {
  return list(item.drawnFrom).map((slug) => ({ slug, title: titleBySlug.get(slug) ?? null }))
}

function textOf(item, kind, topicById) {
  if (kind === 'statement') return statementText(item)
  if (kind === 'topic') return topicText(item)
  return linkText(item, topicById)
}

function marks(item, status, traditions, pick, currentFn = currentRecord) {
  const out = {}
  for (const t of traditions) {
    const rec = currentFn(item, t, status)
    if (rec) out[t] = pick(rec)
  }
  return out
}

function localizeItemForExport(item, kind, entry, overlaySubjects, slugLookup) {
  const out = { ...item }
  if (kind === 'statement') {
    out.summary = entry.summary
    if (entry.difference !== undefined) out.difference = entry.difference
  } else if (kind === 'topic') {
    out.name = entry.name
    out.description = entry.description
    out.evidence = [...entry.evidence]
    out.assessmentPrompt = entry.assessmentPrompt
    if (entry.difference !== undefined) out.difference = entry.difference
  } else if (kind === 'link') {
    out.reason = entry.reason
  }
  if (kind !== 'link' && Array.isArray(out.claims) && Array.isArray(entry.claims) && entry.claims.length === out.claims.length) {
    out.claims = out.claims.map((cl, i) => ({ ...cl, text: entry.claims[i] }))
  }
  if (out.subject || out.subjectSlug) {
    const subSlug = out.subjectSlug ?? slugLookup.subSlug.get(out.subject) ?? null
    const domSlug = out.domainSlug ?? slugLookup.domSlug.get(`${out.subject}|${out.domain}`) ?? null
    if (subSlug) out.subjectSlug = subSlug
    if (domSlug) out.domainSlug = domSlug
    if (subSlug && overlaySubjects?.[subSlug]?.name) out.subject = overlaySubjects[subSlug].name
    if (subSlug && domSlug && overlaySubjects?.[subSlug]?.domains?.[domSlug]) {
      out.domain = overlaySubjects[subSlug].domains[domSlug]
    }
  }
  return out
}

// One exported item, or null when nothing is needed from anyone and nothing is accepted.
export function exportItem(item, ctx) {
  const kind = kindOf(item)
  const traditions = ctx.traditions ?? DEFAULT_TRADITIONS
  const defaultLang = ctx.defaultLanguage ?? 'en'
  const language = ctx.language ?? defaultLang
  const isSecondary = language !== defaultLang

  let workingItem = item
  let itemHash = hashOf(item, kind)
  let sourceHash = null
  let recCurrent = currentRecord

  if (isSecondary) {
    const sec = kind === 'statement' ? 'statements' : kind === 'topic' ? 'topics' : 'dependencies'
    const entry = ctx.overlay?.[sec]?.[item.id]
    // Only export translations that exist and match the current canonical English hash.
    if (!entry || entry.sourceHash !== itemHash) return null
    sourceHash = entry.sourceHash
    itemHash = translationHashOf(language, entry, kind)
    workingItem = localizeItemForExport(item, kind, entry, ctx.overlay?.subjects, ctx.slugLookup)
    recCurrent = (_it, tradition, status) => {
      const r = entry.reviews?.[tradition]
      if (!r || r.status !== status) return null
      return translationReviewIsCurrent(language, item, entry, r, kind) ? r : null
    }
  }

  const acceptedBy = marks(workingItem, 'accepted', traditions, (r) => ({ by: r.by, on: r.on }), recCurrent)
  const awaiting = traditionsFor(item.graph, traditions).filter((t) => !acceptedBy[t])
  if (awaiting.length === 0 && Object.keys(acceptedBy).length === 0) return null
  const objectedBy = marks(workingItem, 'objected', traditions, (r) => ({ by: r.by, on: r.on, reason: r.reason ?? null }), recCurrent)
  const withdrawnBy = marks(workingItem, 'withdrawn', traditions, (r) => ({ by: r.by, on: r.on, reason: r.reason ?? null }), recCurrent)
  const out = {
    kind, id: item.id, graph: item.graph,
    ...placeOf(workingItem, kind, ctx.topicById),
    text: textOf(workingItem, kind, ctx.topicById),
    drawnFrom: drawnFromOf(item, ctx.titleBySlug),
    claims: list(workingItem.claims),
    difference: workingItem.difference ?? null,
    authority: item.authority ?? null,
    ...(isSecondary ? { sourceHash } : {}),
    hash: itemHash,
    awaiting, acceptedBy,
  }
  if (list(item.replaces).length) out.replaces = [...item.replaces]
  if (kind === 'topic') {
    out.type = item.type ?? null
    out.agesByTradition = item.agesByTradition ?? null
    out.counterparts = list(item.counterparts).length ? [...item.counterparts] : item.counterpart ? [item.counterpart] : []
    out.applicability = item.applicability ?? 'all'
    out.selfContainedAssessment = item.selfContainedAssessment ?? true
  }
  if (kind === 'link') {
    const prereq = ctx.topicById.get(item.prerequisiteId)
    out.topicId = item.topicId
    out.prerequisiteId = item.prerequisiteId
    out.strength = item.strength
    out.prerequisiteAgeRangeStart = prereq?.ageRangeStart ?? null
    out.prerequisiteAgeRangeEnd = prereq?.ageRangeEnd ?? null
  }
  if (Object.keys(objectedBy).length) out.objectedBy = objectedBy
  if (Object.keys(withdrawnBy).length) out.withdrawnBy = withdrawnBy
  return out
}

function buildSlugLookup(subjects) {
  const subSlug = new Map()
  const domSlug = new Map()
  for (const s of list(subjects)) {
    if (s.slug) subSlug.set(s.name, s.slug)
    for (const d of list(s.domains)) {
      if (s.slug && d.slug) domSlug.set(`${s.name}|${d.name}`, d.slug)
    }
  }
  return { subSlug, domSlug }
}

export function buildExport(data, { now = new Date().toISOString(), commit = null, language = null, maxStartAge = null } = {}) {
  const defaultLanguage = data.languages?.defaultLanguage ?? 'en'
  const targetLang = language ?? defaultLanguage
  const isSecondary = targetLang !== defaultLanguage
  const overlay = isSecondary ? (data.translations?.[targetLang] ?? null) : null
  const slugLookup = buildSlugLookup(data.subjects?.subjects)
  const rawTopics = list(data.topics?.topics)
  const displayTopics = isSecondary
    ? rawTopics.map((t) => {
        const entry = overlay?.topics?.[t.id]
        return entry ? localizeItemForExport(t, 'topic', entry, overlay?.subjects, slugLookup) : t
      })
    : rawTopics
  const traditions = traditionsOf(data)
  const ctx = {
    traditions,
    defaultLanguage,
    language: targetLang,
    overlay,
    slugLookup,
    topicById: new Map(displayTopics.map((t) => [t.id, t])),
    titleBySlug: new Map(list(data.references?.references).map((r) => [r.slug, r.title])),
  }
  const slice = maxStartAge != null ? selectReviewSlice(data, maxStartAge) : null
  const all = slice
    ? [...slice.statements, ...slice.topics, ...slice.links]
    : [...list(data.outline?.statements), ...rawTopics, ...list(data.dependencies?.dependencies)]
  const reviewers = list(data.reviewers?.reviewers)
    .filter((r) => {
      const langs = Array.isArray(r.languages) && r.languages.length ? r.languages : [defaultLanguage]
      return langs.includes(targetLang)
    })
    .map((r) => ({
      name: r.name,
      traditions: r.traditions,
      ...(Array.isArray(r.languages) && r.languages.length ? { languages: r.languages } : {}),
    }))
  return {
    language: targetLang,
    exportedAt: now,
    commit,
    reviewers,
    items: all.map((item) => exportItem(item, ctx)).filter(Boolean),
  }
}

export function gitCommit(root) {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || null
  } catch {
    return null
  }
}

function countBy(items, keysOf) {
  const out = {}
  for (const it of items) for (const k of keysOf(it)) out[k] = (out[k] ?? 0) + 1
  return out
}

function main(argv = process.argv.slice(2)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const langIdx = argv.indexOf('--lang')
  const language = langIdx >= 0 ? argv[langIdx + 1] : null
  if (langIdx >= 0 && (!language || language.startsWith('-'))) {
    console.error('usage: node scripts/review-export.mjs [--lang <code>] [--max-start-age <int>]')
    process.exit(2)
  }
  const ageIdx = argv.indexOf('--max-start-age')
  const maxStartAge = ageIdx >= 0 ? Number(argv[ageIdx + 1]) : null
  if (ageIdx >= 0 && (!Number.isInteger(maxStartAge) || maxStartAge < 0)) {
    console.error('usage: node scripts/review-export.mjs [--lang <code>] [--max-start-age <int>]')
    process.exit(2)
  }
  const unknown = argv.find(
    (a, i) =>
      a.startsWith('--') &&
      a !== '--lang' &&
      a !== '--max-start-age' &&
      i !== langIdx + 1 &&
      i !== ageIdx + 1,
  )
  if (unknown) {
    console.error(`unknown option: ${unknown}. usage: node scripts/review-export.mjs [--lang <code>] [--max-start-age <int>]`)
    process.exit(2)
  }
  const data = loadData(root)
  const defLang = data.languages?.defaultLanguage ?? 'en'
  const targetLang = language ?? defLang
  const result = buildExport(data, { commit: gitCommit(root), language: targetLang, maxStartAge })
  const schema = JSON.parse(readFileSync(join(root, 'schema/review-export.schema.json'), 'utf8'))
  const schemaErrors = checkSchema(result, schema)
  if (schemaErrors.length) {
    for (const e of schemaErrors) console.error(`review-export schema error: ${e}`)
    process.exit(1)
  }
  mkdirSync(join(root, 'review'), { recursive: true })
  const outName = targetLang === defLang ? 'taxonomy-content.json' : `taxonomy-content.${targetLang}.json`
  writeFileSync(join(root, 'review', outName), `${JSON.stringify(result, null, 2)}\n`)
  const kinds = JSON.stringify(countBy(result.items, (i) => [i.kind]))
  const awaiting = JSON.stringify(countBy(result.items, (i) => i.awaiting))
  console.log(`Wrote review/${outName}: ${result.items.length} items. By kind: ${kinds}. Awaiting: ${awaiting}.`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main()
