// merge-drafts.mjs: merges checked draft items into the authored data.
//   npm run merge:drafts            prints a report and writes nothing
//   npm run merge:drafts -- --write writes data/outline.json, data/topics.json,
//                                   data/dependencies.json and drafts/HELD.json
// It reads drafts/outline/*.json (statements), drafts/topics/*.json (topics)
// and drafts/links/*.json (dependencies). A draft item whose id is already in
// the data is skipped. Every new item is checked with validateAll; an item
// that fails a rule (any rule except O-02) is held back, including links
// participating in cycles (L-04) and items causing peer failures (O-06, R-06).
//
// It also reads drafts/outline-updates/*.json and drafts/topic-updates/*.json:
// lists of { id, set: { field: value }, why, expectedHash? } that change items
// already in the data. An update that makes its item or a peer fail a rule is
// rolled back; a changed item that carries a review keeps it and is reported as
// needing review again. drafts/SUPERSEDED.json lists { id, by, why } for held
// drafts that a newer draft replaces.
// mergeDrafts(data, drafts) is pure. `data` has the shape validate.mjs loads.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { hashOf } from './hash.mjs'
import { loadData, traditionsOf, validateAll } from './validate.mjs'

const LISTS = { statements: ['outline', 'statements'], topics: ['topics', 'topics'], dependencies: ['dependencies', 'dependencies'] }
const SCHEMA_ITEMS = { statement: ['outline', 'statements'], topic: ['topics', 'topics'], link: ['dependencies', 'dependencies'] }
const NEVER_SET = ['id', 'reviews', 'draftSince', 'graph']
const LINK_FIELDS = ['strength', 'reason']
const JSON_PATH_INDEX = /^\$\.(statements|topics|dependencies)\[(\d+)\]/

const list = (x) => (Array.isArray(x) ? x : [])
const cmpStr = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

function slugLookup(subjects) {
  const byPair = new Map()
  for (const s of list(subjects)) {
    for (const d of list(s.domains)) {
      byPair.set(`${s.name}|${d.name}`, { subjectSlug: s.slug, domainSlug: d.slug })
    }
  }
  return byPair
}

function attachSlugs(item, slugsByPair) {
  const pair = slugsByPair?.get(`${item.subject}|${item.domain}`)
  if (!pair) return item
  const out = { ...item }
  if (!out.subjectSlug && pair.subjectSlug) out.subjectSlug = pair.subjectSlug
  if (!out.domainSlug && pair.domainSlug) out.domainSlug = pair.domainSlug
  return out
}

// ---------- shaping a draft item like an authored one ----------

export function normaliseStatement(s, slugsByPair = null) {
  return attachSlugs({
    drawnFrom: [], claims: [], difference: null, authority: null,
    ...s,
    draftSince: null,
    reviews: {},
  }, slugsByPair)
}

export function normaliseTopic(t, slugsByPair = null) {
  const { counterpart, ...rest } = t ?? {}
  const counterparts = Array.isArray(rest.counterparts)
    ? rest.counterparts
    : typeof counterpart === 'string'
      ? [counterpart]
      : []
  return attachSlugs({
    standards: [], centrality: null, agesByTradition: null, authority: null,
    drawnFrom: [], claims: [], difference: null, selfContainedAssessment: true,
    ...rest,
    counterparts,
    draftSince: null,
    reviews: {},
  }, slugsByPair)
}

// A link's graph is base if both topics are base, else the tradition of the non-base one.
export function graphOfLink(link, topicById) {
  const graphs = [topicById.get(link.topicId)?.graph, topicById.get(link.prerequisiteId)?.graph]
  return graphs.find((g) => g && g !== 'base') ?? 'base'
}

export function normaliseLink(l, topicById) {
  return {
    ...l,
    graph: l.graph ?? graphOfLink(l, topicById),
    draftSince: null,
    reviews: {},
  }
}

// ---------- sorting ----------

const indexIn = (names, name) => {
  const i = names.indexOf(name)
  return i < 0 ? names.length : i
}

function strandOrder(subjects) {
  const subjectNames = subjects.map((s) => s.name)
  const strandNames = new Map(subjects.map((s) => [s.name, list(s.domains).map((d) => d.name)]))
  return (item) => [indexIn(subjectNames, item.subject), indexIn(strandNames.get(item.subject) ?? [], item.domain)]
}

const compareLists = (a, b) => {
  for (let i = 0; i < a.length; i++) {
    if (a[i] === b[i]) continue
    return typeof a[i] === 'string' ? cmpStr(a[i], b[i]) : a[i] - b[i]
  }
  return 0
}

function sortedBy(items, keyOf) {
  return items.map((x) => ({ x, k: keyOf(x) })).sort((a, b) => compareLists(a.k, b.k)).map((o) => o.x)
}

export function sortStatements(statements, subjects, traditions = ['sunni', 'shia']) {
  const graphOrder = ['base', ...traditions]
  const place = strandOrder(subjects)
  return sortedBy(statements, (s) => [...place(s), s.ageRangeStart, indexIn(graphOrder, s.graph), String(s.id ?? '')])
}

export function sortTopics(topics, subjects) {
  const place = strandOrder(subjects)
  return sortedBy(topics, (t) => [...place(t), t.ageRangeStart, String(t.name ?? ''), String(t.id ?? '')])
}

export const sortLinks = (links) => sortedBy(links, (l) => [String(l.topicId ?? ''), String(l.id ?? '')])

// ---------- merging ----------

function cloneWithoutSchemas(data) {
  const { schemas, ...rest } = data
  const cloned = structuredClone(rest)
  if (schemas !== undefined) cloned.schemas = schemas
  return cloned
}

function withItems(data, { statements, topics, dependencies }) {
  const out = cloneWithoutSchemas(data)
  out.outline.statements = statements
  out.topics.topics = topics
  out.dependencies.dependencies = dependencies
  out.outline.statementCount = statements.length
  out.topics.topicCount = topics.length
  out.dependencies.edgeCount = dependencies.length
  return out
}

function finish(data, working) {
  const subjects = list(data.subjects?.subjects)
  const traditions = traditionsOf(data)
  return withItems(data, {
    statements: sortStatements([...list(data.outline?.statements), ...working.statements], subjects, traditions),
    topics: sortTopics([...list(data.topics?.topics), ...working.topics], subjects),
    dependencies: sortLinks([...list(data.dependencies?.dependencies), ...working.dependencies]),
  })
}

const failureKey = (f) => `${f.rule}|${f.id}|${f.message}`

function candidateTargetsForFailure(f, indexed, candidateSet) {
  if (f.rule === 'S-01' && f.jsonPath) {
    const m = JSON_PATH_INDEX.exec(f.jsonPath)
    const item = m ? indexed[m[1]]?.[Number(m[2])] : null
    if (item && candidateSet.has(item.id)) return [item.id]
  }
  const causal = list(f.causalIds).filter((id) => candidateSet.has(id))
  if (f.rule === 'L-04') {
    // Prefer holding back cyclic draft links before draft topics.
    const linkTargets = causal.filter((id) => String(id).startsWith('bl_'))
    if (linkTargets.length > 0) return linkTargets
  }
  if (causal.length > 0) return causal
  if (candidateSet.has(f.id)) return [f.id]
  return []
}

function heldRecord(item, kind, why, topicById) {
  const place = kind === 'link' ? topicById.get(item.topicId) ?? {} : item
  const ages = place.ageRangeStart != null && place.ageRangeEnd != null
    ? `${place.ageRangeStart} to ${place.ageRangeEnd}`
    : null
  return {
    id: item.id ?? '(no id)',
    kind,
    graph: item.graph ?? null,
    subject: place.subject ?? null,
    domain: place.domain ?? null,
    ages,
    why,
  }
}

// Links whose topic is held back go too.
function cascadeLinks(working, heldIds) {
  const out = new Map()
  for (const l of working.dependencies) {
    const gone = [l.topicId, l.prerequisiteId].filter((id) => heldIds.has(id))
    if (gone.length) out.set(l.id, [`L-01 The topic ${gone[0]} was held back, so this link is held back too.`])
  }
  return out
}

// ---------- updates to existing items ----------

const sameValue = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const SEP = '\u0000'

function settableFields(data, kind) {
  const [file, key] = SCHEMA_ITEMS[kind]
  const props = data.schemas?.[file]?.properties?.[key]?.items?.properties
  const allowed = Object.keys(props ?? {}).filter((f) => !NEVER_SET.includes(f))
  if (kind === 'topic' && !allowed.includes('counterpart')) allowed.push('counterpart')
  return kind === 'link' ? allowed.filter((f) => LINK_FIELDS.includes(f)) : allowed
}

function itemIndex(data) {
  const out = new Map()
  for (const [kind, [file, key]] of Object.entries(SCHEMA_ITEMS)) {
    for (const item of list(data[file]?.[key])) out.set(item.id, { item, kind })
  }
  return out
}

export function applyUpdates(data, updates) {
  const out = cloneWithoutSchemas(data)
  const index = itemIndex(out)
  const skipped = []
  const usable = []
  for (const u of list(updates)) {
    const found = index.get(u?.id)
    const file = u?.file ?? null
    const skip = (why) => skipped.push({ id: u?.id ?? null, file, why })
    if (!found) { skip(`The id ${u?.id} is not in the data.`); continue }
    if (u.expectedHash && hashOf(found.item, found.kind) !== u.expectedHash) {
      skip(`The item ${u.id} does not match expectedHash (already updated or changed).`)
      continue
    }
    const fields = u.set && typeof u.set === 'object' && !Array.isArray(u.set) ? Object.keys(u.set) : []
    if (fields.length === 0) { skip('It sets no field.'); continue }
    const allowed = settableFields(out, found.kind)
    const bad = fields.filter((f) => !allowed.includes(f))
    if (bad.length) { skip(`The field ${bad.join(', ')} cannot be set on a ${found.kind}.`); continue }
    usable.push({ ...u, file })
  }

  const byField = new Map()
  for (const u of usable) {
    for (const f of Object.keys(u.set)) byField.set(`${u.id}${SEP}${f}`, [...(byField.get(`${u.id}${SEP}${f}`) ?? []), u])
  }
  const conflicts = []
  const blocked = new Set()
  for (const [key, group] of byField) {
    const [id, field] = key.split(SEP)
    if (group.every((u) => sameValue(u.set[field], group[0].set[field]))) continue
    conflicts.push({ id, field, files: group.map((u) => u.file) })
    blocked.add(key)
  }

  const applied = []
  const before = new Map()
  for (const u of usable) {
    const fields = Object.keys(u.set).filter((f) => !blocked.has(`${u.id}${SEP}${f}`))
    if (fields.length === 0) continue
    const { item, kind } = index.get(u.id)
    if (!before.has(u.id)) before.set(u.id, { old: structuredClone(item), kind })
    for (const f of fields) {
      if (kind === 'topic' && f === 'counterpart') {
        item.counterparts = u.set.counterpart ? [u.set.counterpart] : []
      } else {
        item[f] = structuredClone(u.set[f])
      }
    }
    applied.push({ id: u.id, fields, file: u.file, why: u.why ?? null })
  }

  const needsReview = []
  for (const [id, { old, kind }] of before) {
    const { item } = index.get(id)
    if (Object.keys(item.reviews ?? {}).length > 0 && hashOf(item, kind) !== hashOf(old, kind)) needsReview.push(id)
  }
  return { data: out, applied, skipped, conflicts, needsReview }
}

// ---------- superseded drafts ----------

function retireSuperseded(data, drafts) {
  const entries = list(drafts?.superseded)
  const existingIds = new Set(itemIndex(data).keys())
  const all = [...list(drafts?.statements), ...list(drafts?.topics), ...list(drafts?.dependencies)]
  const draftIds = new Set(all.map((x) => x.id))
  const problems = []
  const used = []
  const retired = new Set()
  for (const e of entries) {
    if (existingIds.has(e.id)) {
      problems.push({ id: e.id, why: `${e.id} is already in the authored data; use retired.json instead of SUPERSEDED.json.` })
      continue
    }
    if (!draftIds.has(e.id)) {
      problems.push({ id: e.id, why: `${e.id} is not in any draft, so there is nothing to retire.` })
    } else {
      retired.add(e.id)
      used.push(e)
    }
  }
  const live = new Set([...existingIds, ...all.filter((x) => !retired.has(x.id)).map((x) => x.id)])
  for (const e of entries) {
    if (!existingIds.has(e.id) && !live.has(e.by)) {
      problems.push({ id: e.id, why: `${e.id} is replaced by ${e.by}, which is not in the data or in a draft.` })
    }
  }
  const keep = (items) => list(items).filter((x) => !retired.has(x.id))
  const kept = { ...drafts, statements: keep(drafts?.statements), topics: keep(drafts?.topics), dependencies: keep(drafts?.dependencies) }
  return { drafts: kept, used, problems }
}

export function mergeDrafts(inputData, inputDrafts) {
  const baselineFailures = new Set(validateAll(inputData).failures.map(failureKey))
  const retired = retireSuperseded(inputData, inputDrafts)
  const drafts = retired.drafts
  const slugsByPair = slugLookup(inputData.subjects?.subjects)

  const existingIds = new Set(Object.values(LISTS).flatMap(([file, key]) => list(inputData[file]?.[key])).map((x) => x.id))
  const reasons = new Map()
  const addReason = (id, msg) => reasons.set(id, [...new Set([...(reasons.get(id) ?? []), msg])])

  // Partition new drafts while catching intra-draft duplicate IDs instead of silently dropping them.
  const collectFresh = (items, kind, normalise) => {
    const seenDraftIds = new Map()
    const out = []
    for (const raw of list(items)) {
      const id = raw?.id
      if (id && existingIds.has(id)) continue
      if (id && seenDraftIds.has(id)) {
        addReason(id, `S-03 Duplicate draft id ${id} appears more than once across draft files.`)
        continue
      }
      const norm = normalise(raw)
      if (id) seenDraftIds.set(id, { item: norm, kind })
      out.push({ item: norm, kind })
    }
    return out
  }

  const rawStatements = collectFresh(drafts?.statements, 'statement', (s) => normaliseStatement(s, slugsByPair))
  const rawTopics = collectFresh(drafts?.topics, 'topic', (t) => normaliseTopic(t, slugsByPair))
  const initialTopicById = new Map([...list(inputData.topics?.topics), ...rawTopics.map((x) => x.item)].map((t) => [t.id, t]))
  const rawLinks = collectFresh(drafts?.dependencies, 'link', (l) => normaliseLink(l, initialTopicById))

  const allDraftEntries = [...rawStatements, ...rawTopics, ...rawLinks]
  const newIds = new Set(allDraftEntries.map((x) => x.item.id))

  // Joint shrink loop over updates + new drafts so mutual R-06 counterparts and O-06 pairs succeed together,
  // while bad updates roll back and bad drafts hold back cleanly.
  let activeUpdates = list(inputDrafts?.updates)
  let updateResult = applyUpdates(inputData, activeUpdates)
  const rolledBack = []
  let working = {
    statements: rawStatements.map((x) => x.item).filter((x) => !reasons.has(x.id)),
    topics: rawTopics.map((x) => x.item).filter((x) => !reasons.has(x.id)),
    dependencies: rawLinks.map((x) => x.item).filter((x) => !reasons.has(x.id)),
  }

  for (;;) {
    const data = updateResult.data
    const changedIds = new Set(updateResult.applied.map((a) => a.id))
    const candidateSet = new Set([...changedIds, ...newIds])
    const combined = {
      statements: [...list(data.outline?.statements), ...working.statements],
      topics: [...list(data.topics?.topics), ...working.topics],
      dependencies: [...list(data.dependencies?.dependencies), ...working.dependencies],
    }
    const trial = withItems(data, combined)
    const report = validateAll(trial)
    const badUpdates = new Map()
    const badDrafts = new Map()

    for (const f of report.failures) {
      if (f.rule === 'O-02' || baselineFailures.has(failureKey(f))) continue
      const targets = candidateTargetsForFailure(f, combined, candidateSet)
      if (targets.length === 0) {
        // Unattributed net-new failure (e.g. root count/schema): blame remaining drafts first, then updates.
        for (const x of [...working.dependencies, ...working.topics, ...working.statements]) {
          badDrafts.set(x.id, [...(badDrafts.get(x.id) ?? []), `${f.rule} ${f.message}`])
        }
        continue
      }
      for (const id of targets) {
        if (newIds.has(id)) badDrafts.set(id, [...(badDrafts.get(id) ?? []), `${f.rule} ${f.message}`])
        else if (changedIds.has(id)) badUpdates.set(id, [...(badUpdates.get(id) ?? []), `${f.rule} ${f.message}`])
      }
    }

    const heldNow = new Set([...badDrafts.keys(), ...reasons.keys()])
    for (const [id, why] of cascadeLinks(working, heldNow)) {
      if (!badDrafts.has(id)) badDrafts.set(id, why)
    }

    if (badUpdates.size === 0 && badDrafts.size === 0) break

    for (const [id, why] of badDrafts) {
      for (const msg of why) addReason(id, msg)
    }
    working = Object.fromEntries(Object.keys(working).map((k) => [k, working[k].filter((x) => !badDrafts.has(x.id))]))

    if (badUpdates.size > 0) {
      for (const [id, why] of badUpdates) {
        rolledBack.push({
          id,
          why: [...new Set(why)],
          files: updateResult.applied.filter((a) => a.id === id).map((a) => a.file),
        })
      }
      activeUpdates = activeUpdates.filter((u) => !badUpdates.has(u.id))
      updateResult = applyUpdates(inputData, activeUpdates)
    }
  }

  const finalData = finish(updateResult.data, working)
  const merged = [...working.statements, ...working.topics, ...working.dependencies]
  const held = allDraftEntries
    .filter(({ item }) => reasons.has(item.id))
    .map(({ item, kind }) => heldRecord(item, kind, reasons.get(item.id), initialTopicById))

  const supersededProblems = [...retired.problems]
  for (const e of retired.used) {
    if (reasons.has(e.by)) {
      supersededProblems.push({ id: e.id, why: `${e.id} is replaced by ${e.by}, which was held back.` })
    }
  }

  return {
    data: finalData,
    merged,
    held,
    applied: updateResult.applied,
    skipped: updateResult.skipped,
    conflicts: updateResult.conflicts,
    rolledBack,
    needsReview: updateResult.needsReview,
    superseded: retired.used,
    supersededProblems,
    parseErrors: list(inputDrafts?.parseErrors),
  }
}

// ---------- reading drafts ----------

function readDraftFolder(root, folder, key, parseErrors) {
  const dir = join(root, 'drafts', folder)
  if (!existsSync(dir)) return []
  const out = []
  for (const name of readdirSync(dir).sort()) {
    if (!name.endsWith('.json') || name === 'HELD.json') continue
    try {
      out.push(...list(JSON.parse(readFileSync(join(dir, name), 'utf8'))[key]))
    } catch (err) {
      const msg = `drafts/${folder}/${name}: invalid JSON (${err.message})`
      console.error(`Error reading ${msg}`)
      parseErrors.push(msg)
    }
  }
  return out
}

function readUpdateFolder(root, folder, parseErrors) {
  const dir = join(root, 'drafts', folder)
  if (!existsSync(dir)) return []
  const out = []
  for (const name of readdirSync(dir).sort()) {
    if (!name.endsWith('.json')) continue
    try {
      const parsed = JSON.parse(readFileSync(join(dir, name), 'utf8'))
      if (parsed && !Array.isArray(parsed) && parsed.archived === true) continue
      out.push(...list(Array.isArray(parsed) ? parsed : parsed?.updates).map((u) => ({ ...u, file: `${folder}/${name}` })))
    } catch (err) {
      const msg = `drafts/${folder}/${name}: invalid JSON (${err.message})`
      console.error(`Error reading ${msg}`)
      parseErrors.push(msg)
    }
  }
  return out
}

function readSuperseded(root, parseErrors) {
  const path = join(root, 'drafts/SUPERSEDED.json')
  if (!existsSync(path)) return []
  try {
    const parsed = JSON.parse(readFileSync(path, 'utf8'))
    return list(Array.isArray(parsed) ? parsed : parsed?.superseded)
  } catch (err) {
    const msg = `drafts/SUPERSEDED.json: invalid JSON (${err.message})`
    console.error(`Error reading ${msg}`)
    parseErrors.push(msg)
    return []
  }
}

export function loadDrafts(root) {
  const parseErrors = []
  return {
    updates: [
      ...readUpdateFolder(root, 'outline-updates', parseErrors),
      ...readUpdateFolder(root, 'topic-updates', parseErrors),
    ],
    superseded: readSuperseded(root, parseErrors),
    statements: readDraftFolder(root, 'outline', 'statements', parseErrors),
    topics: readDraftFolder(root, 'topics', 'topics', parseErrors),
    dependencies: readDraftFolder(root, 'links', 'dependencies', parseErrors),
    parseErrors,
  }
}

// ---------- the report and the files ----------

const toText = (obj) => `${JSON.stringify(obj, null, 2)}\n`

export function reportLines(result, drafts, write) {
  const drafted = list(drafts.statements).length + list(drafts.topics).length + list(drafts.dependencies).length
  const report = validateAll(result.data)
  const empty = report.failures.filter((f) => f.rule === 'O-02')
  const lines = [
    `Drafted: ${drafted}. ${write ? 'Merged' : 'Would merge'}: ${result.merged.length}. Held back: ${result.held.length}.`,
  ]
  for (const h of result.held) {
    lines.push(`held  ${h.id}  ${h.kind}  ${h.graph}  ${h.subject} / ${h.domain}  ages ${h.ages}`)
    for (const why of h.why) lines.push(`        ${why}`)
  }
  const updates = list(drafts.updates).length
  if (updates > 0 || list(drafts.superseded).length > 0) {
    const n = (x) => list(x).length
    lines.push(`Updates proposed: ${updates}. ${write ? 'Applied' : 'Would apply'}: ${n(result.applied)}. Skipped: ${n(result.skipped)}. Conflicts: ${n(result.conflicts)}. Rolled back: ${n(result.rolledBack)}.`)
    for (const k of list(result.skipped)) lines.push(`skipped  ${k.id}  ${k.file ?? ''}  ${k.why}`)
    for (const k of list(result.conflicts)) lines.push(`conflict  ${k.id}  ${k.field}  in ${k.files.join(' and ')}`)
    for (const k of list(result.rolledBack)) {
      lines.push(`rolled back  ${k.id}  ${list(k.files).join(', ')}`)
      for (const why of k.why) lines.push(`        ${why}`)
    }
    if (n(result.needsReview)) lines.push(`Needs review again (changed, and carries a review): ${result.needsReview.join(', ')}.`)
    lines.push(`Superseded drafts ignored: ${n(result.superseded)}.`)
    for (const k of list(result.supersededProblems)) lines.push(`superseded  ${k.why}`)
  }
  lines.push(`Empty places that remain: ${empty.length}.`)
  lines.push(`Warnings: ${report.warnings.length}.`)
  if (!write) lines.push('Nothing was written. Run with --write to write the data files and drafts/HELD.json.')
  return lines
}

function writeAll(root, result) {
  writeFileSync(join(root, 'data/outline.json'), toText(result.data.outline))
  writeFileSync(join(root, 'data/topics.json'), toText(result.data.topics))
  writeFileSync(join(root, 'data/dependencies.json'), toText(result.data.dependencies))
  const note = 'Draft items checked but not merged, because each fails a rule on its own. Each needs a decision or a source.'
  writeFileSync(join(root, 'drafts/HELD.json'), toText({ _note: note, held: result.held }))
}

function main(argv) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const unknown = argv.find((a) => a.startsWith('--') && a !== '--write')
  if (unknown) {
    console.error(`unknown option: ${unknown}. usage: npm run merge:drafts [-- --write]`)
    return 2
  }
  const write = argv.includes('--write')
  const drafts = loadDrafts(root)
  if (drafts.parseErrors.length > 0 && write) {
    console.error('Aborted --write because one or more draft JSON files could not be parsed.')
    return 1
  }
  const inputData = loadData(root)
  const baselineNonO02 = new Set(validateAll(inputData).failures.filter((f) => f.rule !== 'O-02').map(failureKey))
  const result = mergeDrafts(inputData, drafts)
  const residual = validateAll(result.data).failures.filter((f) => f.rule !== 'O-02' && !baselineNonO02.has(failureKey(f)))
  for (const line of reportLines(result, drafts, write && residual.length === 0)) console.log(line)
  if (residual.length > 0) {
    for (const f of residual) console.error(`residual failure: ${f.rule}  ${f.id}  ${f.message}`)
    return 1
  }
  if (write) writeAll(root, result)
  return drafts.parseErrors.length > 0 ? 1 : 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) process.exit(main(process.argv.slice(2)))
