#!/usr/bin/env node
// validate.mjs: the integrity checks for the data in this repository, with no
// packages needed. Rules S-01..S-14 (shape), O-01..O-09 (outline), L-01..L-06
// (links), C-01..C-06 (sources), R-01..R-06 (review). The publish rules P-xx
// live in publish.mjs.
//
//   node scripts/validate.mjs        prints each failure, exits 1 if there is one
//
// validateAll(data) is a pure function of the loaded data.
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, resolve, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { checkSchema } from './check-schema.mjs'
import { findDependencyCycle } from './check-dependency-cycles.mjs'
import { findArabicRuns, LONG_RUN_WORDS } from './check-arabic.mjs'
import { hashOf, reviewIsCurrent, translationReviewIsCurrent } from './hash.mjs'

const DEFAULT_TRADITIONS = ['sunni', 'shia']
const GRADES = ['firm', 'narrated', 'varies', 'context']
export const MODEL_NAME = /\b(ai|model|claude|gpt|llama|jev|bot)\b/i
const VERSE_REF = /^([1-9]|[1-9][0-9]|10[0-9]|11[0-4]):([1-9][0-9]*)(?:-([1-9][0-9]*))?$/
const OPEN_STANDARD_PREFIXES = new Set(['cefr', 'case', 'asn', 'unesco', 'actfl'])
// Upper ayah bound for each surah (1..114), taking the maximum across standard Kufi/Madani counts.
const SURAH_MAX_AYAHS = [
  0, 7, 286, 200, 177, 120, 166, 206, 75, 130, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 95, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85, 54, 53, 89,
  59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30,
  52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 41, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15,
  21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
]
const ID_PATTERNS = {
  statement: /^bo_[A-Za-z0-9_-]{10}$/,
  topic: /^bt_[A-Za-z0-9_-]{10}$/,
  link: /^bl_[A-Za-z0-9_-]{10}$/,
}

// ---------- small helpers ----------

const list = (x) => (Array.isArray(x) ? x : [])
const text = (x) => (typeof x === 'string' ? x.trim() : '')
const hasText = (x) => text(x) !== ''
const ageText = (start, end) => `ages ${start} to ${end}`

export function traditionsOf(data) {
  const trs = list(data?.traditions?.traditions).map((t) => t?.id).filter(Boolean)
  return trs.length > 0 ? trs : [...DEFAULT_TRADITIONS]
}

function traditionLabel(data, t) {
  const found = list(data?.traditions?.traditions).find((x) => x?.id === t)
  if (found?.label) return found.label
  return t ? t[0].toUpperCase() + t.slice(1) : ''
}

// True for a YYYY-MM-DD string that is a real day on the calendar.
export function isRealDate(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value))
  if (!m) return false
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const date = new Date(Date.UTC(y, mo - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d
}

// Collects failures and warnings for one group of rules.
function collector() {
  const failures = []
  const warnings = []
  return {
    fail: (rule, id, message, extra = {}) => failures.push({ rule, id, message, ...extra }),
    warn: (rule, id, message) => warnings.push({ rule, id, message }),
    done: () => ({ failures, warnings }),
  }
}

export function mergeReports(...reports) {
  return {
    failures: reports.flatMap((r) => r.failures),
    warnings: reports.flatMap((r) => r.warnings),
  }
}

function counterpartsOf(t) {
  if (Array.isArray(t?.counterparts)) return t.counterparts
  if (typeof t?.counterpart === 'string') return [t.counterpart]
  return []
}

// The data in the forms the rules need: lists, and lookups by id and name.
function view(data) {
  const traditions = traditionsOf(data)
  const traditionSet = new Set(traditions)
  const statements = list(data.outline?.statements)
  const topics = list(data.topics?.topics)
  const links = list(data.dependencies?.dependencies)
  const strands = new Map()
  const subjectByName = new Map()
  const neutral = new Set()
  const requiresAuthority = new Set()
  const requiresClaims = new Set()
  for (const s of list(data.subjects?.subjects)) {
    subjectByName.set(s.name, s)
    strands.set(s.name, new Map(list(s.domains).map((d) => [d.name, d])))
    for (const d of list(s.domains)) {
      const key = JSON.stringify([s.name, d.name])
      if (d.neutral === true) neutral.add(key)
      if (d.requiresAuthority === true || (d.requiresAuthority === undefined && s.name === 'Worship and Rulings')) {
        requiresAuthority.add(key)
      }
      if (d.requiresClaims === true || (d.requiresClaims === undefined && (s.name === 'History' || d.name === 'Hadith'))) {
        requiresClaims.add(key)
      }
    }
  }
  const bands = list(data.ageBands?.bands)
  const minAge = bands.length ? Math.min(...bands.map((b) => b.start)) : 6
  const maxAge = bands.length ? Math.max(...bands.map((b) => b.end)) : 12
  const defaultLanguage = data.languages?.defaultLanguage ?? 'en'
  const traditionMeta = new Map(
    list(data.traditions?.traditions)
      .filter((t) => t && typeof t === 'object' && t.id)
      .map((t) => [t.id, t]),
  )
  return {
    traditions, traditionSet, traditionMeta, defaultLanguage,
    statements, topics, links, strands, subjectByName, neutral, requiresAuthority, requiresClaims,
    bands, minAge, maxAge,
    references: list(data.references?.references),
    works: new Map(list(data.works?.works).map((w) => [w.id, w])),
    reviewers: list(data.reviewers?.reviewers),
    retired: list(data.retired?.retired),
    topicById: new Map(topics.map((t) => [t.id, t])),
    items: [
      ...statements.map((item) => ({ item, kind: 'statement' })),
      ...topics.map((item) => ({ item, kind: 'topic' })),
      ...links.map((item) => ({ item, kind: 'link' })),
    ],
  }
}

const slotKey = (s) => `${s.subject}|${s.domain}|${s.ageRangeStart}`
const strandFlagKey = (item) => JSON.stringify([item.subject, item.domain])
const inNeutralStrand = (v, item) => v.neutral.has(strandFlagKey(item))
const needsAuthority = (v, item) => v.requiresAuthority.has(strandFlagKey(item))
const needsClaim = (v, topic) => v.requiresClaims.has(strandFlagKey(topic))

// Which voice a reference speaks in: two from one publisher count as one, and a
// source that says it shares another's voice (sameVoiceAs) counts with that one.
function voiceOf(r, bySlug, seen = new Set()) {
  const other = r?.sameVoiceAs ? bySlug.get(r.sameVoiceAs) : null
  if (!other || seen.has(r.slug)) return hasText(r?.publisher) ? r.publisher.trim() : r?.slug
  return voiceOf(other, bySlug, seen.add(r.slug))
}

const used = (r) => (Array.isArray(r?.usedFor) ? r.usedFor : [])

// ---------- shape: S-01 .. S-14 ----------

const SCHEMA_FILES = [
  ['traditions', 'traditions.json'],
  ['languages', 'languages.json'],
  ['subjects', 'subjects.json'], ['ageBands', 'age-bands.json'], ['reviewers', 'reviewers.json'],
  ['references', 'references.json'], ['works', 'works.json'], ['outline', 'outline.json'],
  ['topics', 'topics.json'], ['dependencies', 'dependencies.json'], ['retired', 'retired.json'],
]

function checkSchemas(data, c) {
  for (const [key, file] of SCHEMA_FILES) {
    const schema = data.schemas?.[key]
    if (!schema || data[key] === undefined) continue
    let problems
    try {
      problems = checkSchema(data[key], schema)
    } catch (error) {
      problems = [`the schema could not be applied (${error.message})`]
    }
    for (const p of problems) {
      const colonAt = p.indexOf(': ')
      const jsonPath = colonAt > 0 ? p.slice(0, colonAt) : '$'
      c.fail('S-01', file, `${file} does not match its schema: ${p}.`, { jsonPath })
    }
  }
}

function checkRegistryUniquenessAndTraditions(v, data, c) {
  const checkUnique = (entries, keyOf, file, label) => {
    const seen = new Set()
    for (const entry of entries) {
      const k = keyOf(entry)
      if (!k) continue
      if (seen.has(k)) c.fail('S-01', k, `Duplicate ${label} "${k}" in ${file}.`)
      seen.add(k)
    }
  }
  checkUnique(list(data.traditions?.traditions), (t) => t?.id, 'traditions.json', 'tradition id')
  checkUnique(list(data.subjects?.subjects), (s) => s?.name, 'subjects.json', 'subject name')
  checkUnique(list(data.subjects?.subjects), (s) => s?.slug, 'subjects.json', 'subject slug')
  for (const s of list(data.subjects?.subjects)) {
    checkUnique(list(s?.domains), (d) => d?.name, 'subjects.json', `strand name in ${s.name}`)
    checkUnique(list(s?.domains), (d) => d?.slug, 'subjects.json', `strand slug in ${s.name}`)
  }
  checkUnique(v.references, (r) => r?.slug, 'references.json', 'reference slug')
  checkUnique(list(data.works?.works), (w) => w?.id, 'works.json', 'work id')
  checkUnique(v.reviewers, (r) => r?.name, 'reviewers.json', 'reviewer name')
  checkUnique(v.retired, (r) => r?.id, 'retired.json', 'retired id')

  for (const r of v.references) {
    if (r.tradition !== 'not-stated' && !v.traditionSet.has(r.tradition)) {
      c.fail('S-01', r.slug, `Reference "${r.slug}" names unknown tradition "${r.tradition}".`)
    }
    for (const tr of used(r)) {
      if (!v.traditionSet.has(tr)) {
        c.fail('S-01', r.slug, `Reference "${r.slug}" usedFor names unknown tradition "${tr}".`)
      }
    }
  }
  for (const w of list(data.works?.works)) {
    if (w.tradition !== 'shared' && !v.traditionSet.has(w.tradition)) {
      c.fail('S-01', w.id, `Work "${w.id}" names unknown tradition "${w.tradition}".`)
    }
  }
  for (const r of v.reviewers) {
    for (const tr of list(r.traditions)) {
      if (!v.traditionSet.has(tr)) {
        c.fail('S-01', r.name, `Reviewer "${r.name}" lists unknown tradition "${tr}".`)
      }
    }
  }
  for (const { item } of v.items) {
    if (item.agesByTradition && typeof item.agesByTradition === 'object') {
      for (const tr of Object.keys(item.agesByTradition)) {
        if (!v.traditionSet.has(tr)) c.fail('S-01', item.id, `agesByTradition names unknown tradition "${tr}".`)
      }
    }
    if (item.draftSince && typeof item.draftSince === 'object' && !Array.isArray(item.draftSince)) {
      for (const tr of Object.keys(item.draftSince)) {
        if (!v.traditionSet.has(tr)) c.fail('S-01', item.id, `draftSince names unknown tradition "${tr}".`)
      }
    }
  }
}

// Dates the schema can only match by shape: they must also be on the calendar.
function checkDates(v, c) {
  const check = (id, what, value) => {
    if (value != null && !isRealDate(value)) c.fail('S-01', id, `The ${what} "${value}" is not a real date (use YYYY-MM-DD).`)
  }
  for (const { item } of v.items) {
    if (typeof item.draftSince === 'string') {
      check(item.id, 'draftSince date', item.draftSince)
    } else if (item.draftSince && typeof item.draftSince === 'object') {
      for (const [tr, d] of Object.entries(item.draftSince)) check(item.id, `${tr} draftSince date`, d)
    }
  }
  for (const r of v.references) {
    if (r.permission?.state && r.permission.state !== 'none' && r.permission.date == null) {
      c.fail('S-01', r.slug, `Permission state "${r.permission.state}" requires a date.`)
    }
    check(r.slug, 'permission date', r.permission?.date)
    check(r.slug, 'dateRead date', r.dateRead)
  }
  for (const w of v.works.values()) check(w.id, 'registeredOn date', w.registeredOn)
  for (const r of v.reviewers) check(r.name, 'since date', r.since)
}

function checkCounts(data, c) {
  const pairs = [
    ['outline.json', 'statementCount', data.outline?.statementCount, data.outline?.statements],
    ['topics.json', 'topicCount', data.topics?.topicCount, data.topics?.topics],
    ['dependencies.json', 'edgeCount', data.dependencies?.edgeCount, data.dependencies?.dependencies],
  ]
  for (const [file, field, declared, records] of pairs) {
    if (!Array.isArray(records) || declared === undefined) continue
    if (declared !== records.length) {
      c.fail('S-02', file, `${file} says ${field} is ${declared} but it holds ${records.length} records.`)
    }
  }
}

function checkIds(v, c) {
  const seen = new Set()
  for (const { item, kind } of v.items) {
    const id = String(item.id ?? '')
    if (!ID_PATTERNS[kind].test(id)) {
      c.fail('S-03', id || '(no id)', `This ${kind} id is not in the right form (expected bo_, bt_ or bl_ plus ten characters).`)
    }
    if (seen.has(id)) c.fail('S-03', id, `The id ${id} is used more than once; every id must be unique.`)
    seen.add(id)
  }
}

function strandTraditions(subj, dom, allTraditions) {
  if (Array.isArray(dom?.traditions) && dom.traditions.length > 0) return dom.traditions
  if (Array.isArray(subj?.traditions) && subj.traditions.length > 0) return subj.traditions
  return allTraditions
}

function checkSubjects(v, c) {
  for (const subj of v.subjectByName.values()) {
    for (const tr of list(subj.traditions)) {
      if (!v.traditionSet.has(tr)) {
        c.fail('S-04', subj.name, `Subject "${subj.name}" lists unknown tradition "${tr}" in traditions.`)
      }
    }
    for (const dom of list(subj.domains)) {
      for (const tr of list(dom.traditions)) {
        if (!v.traditionSet.has(tr)) {
          c.fail('S-04', `${subj.name}: ${dom.name}`, `Strand "${dom.name}" lists unknown tradition "${tr}" in traditions.`)
        } else if (Array.isArray(subj.traditions) && subj.traditions.length > 0 && !subj.traditions.includes(tr)) {
          c.fail('S-04', `${subj.name}: ${dom.name}`, `Strand "${dom.name}" lists tradition "${tr}", which is not in subject "${subj.name}" traditions.`)
        }
      }
    }
  }
  for (const { item, kind } of v.items) {
    if (kind === 'link') continue
    const subj = v.subjectByName.get(item.subject)
    const domains = v.strands.get(item.subject)
    if (!domains) {
      c.fail('S-04', item.id, `The subject "${item.subject}" is not in subjects.json.`)
    } else if (!domains.has(item.domain)) {
      c.fail('S-04', item.id, `The strand "${item.domain}" is not a strand of ${item.subject} in subjects.json.`)
    } else {
      const dom = domains.get(item.domain)
      if (item.subjectSlug && subj?.slug && item.subjectSlug !== subj.slug) {
        c.fail('S-04', item.id, `subjectSlug "${item.subjectSlug}" does not match "${subj.slug}" in subjects.json.`)
      }
      if (item.domainSlug && dom?.slug && item.domainSlug !== dom.slug) {
        c.fail('S-04', item.id, `domainSlug "${item.domainSlug}" does not match "${dom.slug}" in subjects.json.`)
      }
    }
  }
}

function graphFits(home, graph, traditionSet) {
  if (home === 'base') return graph === 'base'
  if (home === 'tradition') return traditionSet.has(graph)
  return home === 'both' && (graph === 'base' || traditionSet.has(graph))
}

// S-14: neutral is allowed only on a strand whose home is base.
function checkNeutralStrands(data, c) {
  for (const s of list(data.subjects?.subjects)) {
    for (const d of list(s.domains)) {
      if (d.neutral === true && d.home !== 'base') {
        c.fail('S-14', `${s.name}: ${d.name}`, `The strand "${d.name}" is marked neutral but its home is "${d.home}"; only a strand whose home is "base" can be neutral.`)
      }
    }
  }
}

function checkGraphHome(v, c) {
  for (const { item, kind } of v.items) {
    if (kind === 'link') continue
    const subj = v.subjectByName.get(item.subject)
    const dom = v.strands.get(item.subject)?.get(item.domain)
    const home = dom?.home
    if (home && !graphFits(home, item.graph, v.traditionSet)) {
      c.fail('S-05', item.id, `The graph "${item.graph}" does not fit the strand "${item.domain}", whose home is "${home}".`)
      continue
    }
    if (subj && dom) {
      const allowedTrs = strandTraditions(subj, dom, v.traditions)
      if (allowedTrs.length < v.traditions.length) {
        if (item.graph === 'base') {
          c.fail('S-05', item.id, `The strand "${item.domain}" applies only to [${allowedTrs.join(', ')}], so items in it cannot use graph "base".`)
        } else if (!allowedTrs.includes(item.graph)) {
          c.fail('S-05', item.id, `The strand "${item.domain}" applies only to [${allowedTrs.join(', ')}], not "${item.graph}".`)
        }
      }
    }
  }
}

function checkAgeRange(id, what, start, end, v, c) {
  const validBound = (n) => Number.isInteger(n) && n >= v.minAge && n <= v.maxAge
  if (!validBound(start) || !validBound(end)) {
    c.fail('S-06', id, `The ${what} ages ${start} and ${end} must be whole numbers from ${v.minAge} to ${v.maxAge}.`)
    return false
  }
  if (start > end) {
    c.fail('S-06', id, `The ${what} start age ${start} is after its end age ${end}.`)
    return false
  }
  return true
}

function checkAges(v, c) {
  for (let i = 0; i < v.bands.length; i++) {
    const b = v.bands[i]
    if (!Number.isInteger(b.start) || !Number.isInteger(b.end) || b.start > b.end) {
      c.fail('S-06', 'age-bands.json', `Age band ${b.start} to ${b.end} must have whole numbers with start <= end.`)
    } else if (i > 0 && b.start <= v.bands[i - 1].end) {
      c.fail('S-06', 'age-bands.json', `Age band ${b.start} to ${b.end} overlaps or precedes the earlier band ending at ${v.bands[i - 1].end}.`)
    }
  }
  for (const { item, kind } of v.items) {
    if (kind === 'link') continue
    const outerOk = checkAgeRange(item.id, kind, item.ageRangeStart, item.ageRangeEnd, v, c)
    if (kind === 'statement' && !v.bands.some((b) => b.start === item.ageRangeStart && b.end === item.ageRangeEnd)) {
      c.fail('S-06', item.id, `A statement must cover exactly one age band, but this one covers ${ageText(item.ageRangeStart, item.ageRangeEnd)}.`)
    }
    if (item.agesByTradition != null && typeof item.agesByTradition === 'object') {
      const entries = Object.entries(item.agesByTradition)
      if (entries.length === 0) {
        c.fail('S-06', item.id, 'agesByTradition must list at least one tradition or be null.')
      }
      for (const [tradition, range] of entries) {
        const trOk = checkAgeRange(item.id, `${tradition} tradition`, range?.start, range?.end, v, c)
        if (outerOk && trOk && (range.start < item.ageRangeStart || range.end > item.ageRangeEnd)) {
          c.fail('S-06', item.id, `${tradition} ages ${range.start} to ${range.end} fall outside the topic range ${item.ageRangeStart} to ${item.ageRangeEnd}.`)
        }
      }
    }
  }
}

function checkTopicFields(v, c) {
  for (const t of v.topics) {
    const n = list(t.evidence).length
    if (n < 2 || n > 5) c.fail('S-07', t.id, `A topic needs 2 to 5 pieces of evidence but this one has ${n}.`)
    if (!hasText(t.description)) c.fail('S-07', t.id, 'This topic has no description.')
    if (!hasText(t.assessmentPrompt)) c.fail('S-07', t.id, 'This topic has no assessment prompt.')
  }
}

function checkTopicSources(v, c) {
  const bySlug = new Map(v.references.map((r) => [r.slug, r]))
  for (const t of v.topics) {
    const slugs = [...new Set(list(t.drawnFrom))]
    for (const slug of slugs) {
      const ref = bySlug.get(slug)
      if (!ref) c.fail('S-11', t.id, `drawnFrom names "${slug}", which is not in references.json.`)
      else if (v.traditionSet.has(t.graph) && !used(ref).includes(t.graph)) {
        c.fail('S-12', t.id, `drawnFrom names "${slug}", which is not used for the ${t.graph} view (usedFor), in a ${t.graph} topic.`)
      }
    }
    const known = slugs.filter((slug) => bySlug.has(slug))
    const voiceCount = (refs) => new Set(refs.map((r) => voiceOf(r, bySlug))).size
    if (v.traditionSet.has(t.graph)) {
      const ownRefs = known.map((slug) => bySlug.get(slug)).filter((r) => used(r).includes(t.graph))
      const availRefs = v.references.filter((r) => used(r).includes(t.graph))
      if (ownRefs.length === 0) {
        c.fail('S-13', t.id, `This ${t.graph} topic draws on no ${t.graph} reference; it needs at least one.`)
      } else if (voiceCount(ownRefs) < Math.min(2, voiceCount(availRefs))) {
        c.warn('S-13', t.id, `This ${t.graph} topic rests on one syllabus only (${ownRefs[0].slug}); a reviewer should confirm it is taught more widely.`)
      }
    } else if (t.graph === 'base' && inNeutralStrand(v, t)) {
      if (known.length === 0) {
        c.fail('S-13', t.id, 'This shared language topic draws on no registered reference; it needs at least one.')
      } else {
        const refs = known.map((slug) => bySlug.get(slug))
        if (voiceCount(refs) < 2) {
          c.warn('S-13', t.id, `This shared language topic rests on one syllabus only (${known[0]}); a reviewer should confirm it is taught more widely.`)
        }
        if (refs.every((r) => r.printsAgeOrGrade === false)) {
          c.warn('S-13', t.id, 'This shared language topic cites no syllabus that prints a year, grade, or age.')
        }
      }
    } else if (t.graph === 'base') {
      let missingAny = false
      for (const tr of v.traditions) {
        const available = v.references.some((r) => used(r).includes(tr))
        if (available && !known.some((slug) => used(bySlug.get(slug)).includes(tr))) {
          c.fail('S-13', t.id, `This base topic draws on no ${tr} reference; it needs at least one.`)
          missingAny = true
        }
      }
      if (!missingAny && known.length === 0) {
        c.fail('S-13', t.id, 'This base topic draws on no registered reference; it needs at least one.')
      } else if (!missingAny && voiceCount(known.map((slug) => bySlug.get(slug))) < 2) {
        c.warn('S-13', t.id, `This base topic rests on one syllabus voice only (${known[0]}); a reviewer should confirm it is taught more widely.`)
      }
    }
  }
}

function checkAgesByTradition(v, c) {
  for (const t of v.topics) {
    if (t.agesByTradition != null && t.graph !== 'base') {
      c.fail('S-08', t.id, 'Ages for each tradition belong only on a shared base topic; remove them from this one.')
    }
  }
}

function checkRetired(v, data, c) {
  const present = new Set(v.items.map(({ item }) => item.id))
  const retired = new Set(v.retired.map((r) => r.id))
  for (const r of v.retired) {
    if (present.has(r.id)) c.fail('S-09', r.id, `The id ${r.id} was retired, so it must not appear in the data again.`)
    const prefix = String(r.id ?? '').slice(0, 3)
    const targets = [
      ...list(r.replacedBy),
      ...Object.values(r.replacedByTradition ?? {}).flatMap((xs) => list(xs)),
    ]
    for (const target of targets) {
      if (target === r.id) c.fail('S-09', r.id, `Retired id ${r.id} cannot replace itself.`)
      else if (!String(target).startsWith(prefix)) c.fail('S-09', r.id, `Replacement ${target} must have the same ${prefix} prefix as ${r.id}.`)
      else if (!present.has(target)) c.fail('S-09', r.id, `Replacement ${target} for retired id ${r.id} is not in the live data.`)
    }
  }
  for (const id of list(data.releasedIds)) {
    if (!present.has(id) && !retired.has(id)) {
      c.fail('S-09', id, `The id ${id} was in the last release but is gone from the data and not listed in retired.json.`)
    }
  }
}

function expectedLinkGraph(a, b) {
  if (a.graph === 'base' && b.graph === 'base') return 'base'
  if (a.graph !== 'base' && b.graph !== 'base' && a.graph !== b.graph) return null
  return a.graph !== 'base' ? a.graph : b.graph
}

function checkLinkGraphs(v, c) {
  for (const l of v.links) {
    const a = v.topicById.get(l.topicId)
    const b = v.topicById.get(l.prerequisiteId)
    if (!a || !b) continue
    const expected = expectedLinkGraph(a, b)
    if (expected && l.graph !== expected) {
      c.fail('S-10', l.id, `This link is in the "${l.graph}" graph but its two topics put it in "${expected}".`)
    }
  }
}

export function checkShape(data) {
  const c = collector()
  const v = view(data)
  checkSchemas(data, c)
  checkRegistryUniquenessAndTraditions(v, data, c)
  checkDates(v, c)
  checkCounts(data, c)
  checkIds(v, c)
  checkSubjects(v, c)
  checkNeutralStrands(data, c)
  checkGraphHome(v, c)
  checkAges(v, c)
  checkTopicFields(v, c)
  checkTopicSources(v, c)
  checkAgesByTradition(v, c)
  checkRetired(v, data, c)
  checkLinkGraphs(v, c)
  return c.done()
}

// ---------- the outline: O-01 .. O-09 ----------

function checkUniqueStatements(v, c) {
  const seen = new Map()
  for (const s of v.statements) {
    const authPart = v.traditionSet.has(s.graph) && needsAuthority(v, s) ? `|${s.authority ?? '*'}` : ''
    const key = `${s.graph}${authPart}|${slotKey(s)}`
    if (seen.has(key)) {
      const firstId = seen.get(key)
      const authNote = s.authority ? ` (${s.authority})` : ''
      c.fail(
        'O-01', s.id,
        `There is more than one ${s.graph}${authNote} statement for ${s.subject}, ${s.domain}, ${ageText(s.ageRangeStart, s.ageRangeEnd)}.`,
        { causalIds: [firstId, s.id] },
      )
    } else {
      seen.set(key, s.id)
    }
  }
}

function checkCoverage(v, c) {
  const coveredPlain = new Set(v.statements.map((s) => `${s.graph}|${slotKey(s)}`))
  const coveredAuth = new Set(
    v.statements
      .filter((s) => v.traditionSet.has(s.graph) && needsAuthority(v, s))
      .map((s) => `${s.graph}|${s.authority ?? '*'}|${slotKey(s)}`),
  )
  for (const [subject, domains] of v.strands) {
    const subj = v.subjectByName.get(subject)
    for (const [domain, dom] of domains.entries()) {
      const allowedTrs = strandTraditions(subj, dom, v.traditions)
      const isAuthStrand = v.requiresAuthority.has(JSON.stringify([subject, domain]))
      for (const tradition of allowedTrs) {
        if (!v.traditionSet.has(tradition)) continue
        const trMeta = v.traditionMeta.get(tradition)
        const targetAuths = isAuthStrand
          ? [...new Set([trMeta?.defaultAuthority, ...list(trMeta?.publishedAuthorities)].filter(Boolean))]
          : []
        for (const band of v.bands) {
          const key = `${subject}|${domain}|${band.start}`
          if (coveredPlain.has(`base|${key}`)) continue
          if (!isAuthStrand || targetAuths.length === 0) {
            if (coveredPlain.has(`${tradition}|${key}`)) continue
            c.fail('O-02', tradition, `The ${tradition} graph has no statement for ${subject}, ${domain}, ${ageText(band.start, band.end)}; write one or mark it not taught.`)
          } else {
            for (const auth of targetAuths) {
              if (coveredAuth.has(`${tradition}|*|${key}`) || coveredAuth.has(`${tradition}|${auth}|${key}`)) continue
              c.fail('O-02', `${tradition}:${auth}`, `The ${tradition} (${auth}) view has no statement for ${subject}, ${domain}, ${ageText(band.start, band.end)}; write one or mark it not taught.`)
            }
          }
        }
      }
    }
  }
}

function projectedAgesFor(topic, tradition) {
  const tr = topic.agesByTradition?.[tradition]
  return tr ? { start: tr.start, end: tr.end } : { start: topic.ageRangeStart, end: topic.ageRangeEnd }
}

function checkSummariesAndNotTaughtSlots(v, c) {
  for (const s of v.statements) {
    const has = hasText(s.summary)
    if (has && s.notTaught) c.fail('O-03', s.id, 'This statement has a summary and is also marked not taught; keep only one.')
    if (!has && !s.notTaught) c.fail('O-03', s.id, 'This statement has no summary and is not marked not taught.')
    if (!s.notTaught) continue
    const checkTrs = s.graph === 'base' ? v.traditions : [s.graph]
    for (const t of v.topics) {
      if (t.subject !== s.subject || t.domain !== s.domain) continue
      for (const tr of checkTrs) {
        if (t.graph !== 'base' && t.graph !== tr) continue
        const span = projectedAgesFor(t, tr)
        if (span.start <= s.ageRangeEnd && span.end >= s.ageRangeStart) {
          c.fail(
            'O-03', t.id,
            `Topic ${t.id} overlaps ${s.subject} / ${s.domain} at ${ageText(s.ageRangeStart, s.ageRangeEnd)} for ${tr}, which ${s.id} marks notTaught.`,
            { causalIds: [s.id, t.id] },
          )
        }
      }
    }
  }
}

function checkRegisteredAuthority(item, v, c) {
  if (!hasText(item.authority) || !v.traditionSet.has(item.graph)) return
  const allowed = v.traditionMeta.get(item.graph)?.authorities
  if (allowed && typeof allowed === 'object' && !Object.hasOwn(allowed, item.authority)) {
    c.fail('O-04', item.id, `Authority "${item.authority}" is not registered under tradition "${item.graph}" in traditions.json.`)
  }
}

function checkAuthority(v, c) {
  for (const [trId, trMeta] of v.traditionMeta.entries()) {
    const allowed = trMeta.authorities ?? {}
    if (trMeta.defaultAuthority && !Object.hasOwn(allowed, trMeta.defaultAuthority)) {
      c.fail('O-04', trId, `defaultAuthority "${trMeta.defaultAuthority}" is not in ${trId}.authorities in traditions.json.`)
    }
    for (const pa of list(trMeta.publishedAuthorities)) {
      if (!Object.hasOwn(allowed, pa)) {
        c.fail('O-04', trId, `publishedAuthorities entry "${pa}" is not in ${trId}.authorities in traditions.json.`)
      }
    }
  }

  const refAuthorityByTr = new Map()
  for (const tr of v.traditions) {
    const ref = v.references.find((r) => r.tradition === tr && r.role === 'reference')
    refAuthorityByTr.set(tr, ref?.authority ?? v.traditionMeta.get(tr)?.defaultAuthority ?? null)
  }
  const bySlug = new Map(v.references.map((r) => [r.slug, r]))

  for (const r of v.references) {
    if (hasText(r.authority) && v.traditionSet.has(r.tradition)) {
      const allowed = v.traditionMeta.get(r.tradition)?.authorities
      if (allowed && typeof allowed === 'object' && !Object.hasOwn(allowed, r.authority)) {
        c.fail('O-04', r.slug, `Reference "${r.slug}" names authority "${r.authority}", which is not registered under "${r.tradition}" in traditions.json.`)
      }
    }
  }

  for (const s of v.statements) {
    checkRegisteredAuthority(s, v, c)
    if (!needsAuthority(v, s) || !v.traditionSet.has(s.graph) || s.notTaught) continue
    const expected = refAuthorityByTr.get(s.graph)
    const citedAuths = [...new Set(list(s.drawnFrom).map((slug) => bySlug.get(slug)?.authority).filter(Boolean))]
    if (expected != null && !hasText(s.authority)) {
      c.fail('O-04', s.id, `This ${s.graph} ${s.subject} statement must name whose rulings it follows (authority).`)
    } else if (expected == null && citedAuths.length === 0 && hasText(s.authority)) {
      c.fail('O-04', s.id, `This ${s.graph} statement asserts authority "${s.authority}", which none of its references confirm.`)
    } else if (expected == null && !hasText(s.authority)) {
      c.warn('O-04', s.id, `This ${s.graph} ${s.subject} statement has authority null pending reviewer confirmation of the school followed.`)
    }
  }

  for (const t of v.topics) {
    checkRegisteredAuthority(t, v, c)
    if (!needsAuthority(v, t) || !v.traditionSet.has(t.graph)) continue
    const expected = refAuthorityByTr.get(t.graph)
    const citedAuths = [...new Set(list(t.drawnFrom).map((slug) => bySlug.get(slug)?.authority).filter(Boolean))]
    if (expected == null && citedAuths.length === 0 && hasText(t.authority)) {
      c.fail('O-04', t.id, `This ${t.graph} topic asserts authority "${t.authority}", which none of its references confirm.`)
    } else if (expected != null && !hasText(t.authority)) {
      c.warn('O-04', t.id, `This ${t.graph} ${t.subject} topic does not name its authority (${expected}).`)
    }
  }
}

function checkStatementSources(s, v, bySlug, c) {
  const slugs = [...new Set(list(s.drawnFrom))]
  for (const slug of slugs) {
    const ref = bySlug.get(slug)
    if (!ref) c.fail('O-05', s.id, `drawnFrom names "${slug}", which is not in references.json.`)
    else if (s.graph !== 'base' && !used(ref).includes(s.graph)) {
      c.fail('O-05', s.id, `drawnFrom names "${slug}", which is not used for the ${s.graph} view (usedFor), in a ${s.graph} statement.`)
    }
  }
  const known = slugs.filter((slug) => bySlug.has(slug))
  const countOf = (t) => known.filter((slug) => used(bySlug.get(slug)).includes(t)).length
  const available = (t) => v.references.filter((r) => used(r).includes(t)).length
  const voiceCount = (refs) => new Set(refs.map((r) => voiceOf(r, bySlug))).size
  if (v.traditionSet.has(s.graph)) {
    const voices = (refs) => voiceCount(refs.filter((r) => used(r).includes(s.graph)))
    const have = countOf(s.graph)
    if (have === 0) {
      c.fail('O-05', s.id, `This ${s.graph} statement draws on no ${s.graph} reference; it needs at least one.`)
    } else if (voices(known.map((slug) => bySlug.get(slug))) < Math.min(2, voices(v.references))) {
      c.warn('O-05', s.id, `This ${s.graph} statement rests on one syllabus only (${known.find((slug) => used(bySlug.get(slug)).includes(s.graph))}); a reviewer should confirm it is taught more widely.`)
    }
  } else if (s.graph === 'base' && inNeutralStrand(v, s)) {
    if (known.length === 0) {
      c.fail('O-05', s.id, 'This shared language statement draws on no registered reference; it needs at least one.')
    } else if (voiceCount(known.map((slug) => bySlug.get(slug))) < 2) {
      c.warn('O-05', s.id, `This shared language statement rests on one syllabus only (${known[0]}); a reviewer should confirm it is taught more widely.`)
    }
  } else if (s.graph === 'base') {
    let missingSide = false
    for (const t of v.traditions) {
      if (available(t) > 0 && countOf(t) === 0) {
        c.fail('O-05', s.id, `This base statement draws on no ${t} reference; it needs at least one.`)
        missingSide = true
      }
    }
    if (!missingSide && known.length > 0 && voiceCount(known.map((slug) => bySlug.get(slug))) < 2) {
      c.warn('O-05', s.id, `This base statement rests on one syllabus voice only (${known[0]}); a reviewer should confirm it is taught more widely.`)
    }
  }
}

function checkDrawnFrom(v, c) {
  const bySlug = new Map(v.references.map((r) => [r.slug, r]))
  for (const s of v.statements) checkStatementSources(s, v, bySlug, c)
}

function checkDifferences(v, c) {
  const baseBySlot = new Map(v.statements.filter((s) => s.graph === 'base').map((s) => [slotKey(s), s.id]))
  for (const s of v.statements) {
    const baseId = baseBySlot.get(slotKey(s))
    if (v.traditionSet.has(s.graph) && baseId && !hasText(s.difference)) {
      c.fail(
        'O-06', s.id,
        `A shared base statement exists for ${s.subject}, ${s.domain}, ${ageText(s.ageRangeStart, s.ageRangeEnd)}, so this ${s.graph} statement must say what differs.`,
        { causalIds: [s.id, baseId] },
      )
    }
  }
  for (const t of v.topics) {
    const cps = counterpartsOf(t)
    if (cps.length > 0 && !hasText(t.difference)) {
      c.fail('O-06', t.id, 'This topic has a counterpart in another tradition, so it must say what differs.', { causalIds: [t.id, ...cps] })
    }
  }
}

function checkReferenceRoles(v, c) {
  for (const t of v.traditions) {
    const refs = v.references.filter((r) => r.tradition === t && r.role === 'reference')
    const trMeta = v.traditionMeta.get(t)
    const activeAuths = [...new Set([trMeta?.defaultAuthority, ...list(trMeta?.publishedAuthorities)].filter(Boolean))]
    if (activeAuths.length <= 1) {
      if (refs.length !== 1) {
        c.fail('O-07', t, `references.json must name exactly one ${t} reference syllabus (role "reference") but names ${refs.length}.`)
      }
      continue
    }
    if (refs.length === 0) {
      c.fail('O-07', t, `references.json must name at least one ${t} reference syllabus (role "reference") but names 0.`)
      continue
    }
    const byAuth = new Map()
    for (const r of refs) {
      if (!r.authority || !activeAuths.includes(r.authority)) {
        c.fail('O-07', r.slug, `Reference syllabus "${r.slug}" must name one of ${t}'s active authorities (${activeAuths.join(', ')}).`)
        continue
      }
      byAuth.set(r.authority, (byAuth.get(r.authority) ?? 0) + 1)
    }
    for (const [authKey, count] of byAuth.entries()) {
      if (count > 1) {
        c.fail('O-07', t, `references.json must name at most one ${t} (${authKey}) reference syllabus (role "reference") but names ${count}.`)
      }
    }
  }
  for (const r of v.references) {
    const u = used(r)
    if (new Set(u).size !== u.length) c.fail('O-08', r.slug, 'usedFor names the same tradition twice.')
    else if (v.traditionSet.has(r.tradition) && (u.length !== 1 || u[0] !== r.tradition)) {
      c.fail('O-08', r.slug, `This reference states ${r.tradition}, so usedFor must be exactly ["${r.tradition}"].`)
    }
  }
  const slugs = new Set(v.references.map((r) => r.slug))
  const bySlug = new Map(v.references.map((r) => [r.slug, r]))
  for (const r of v.references) {
    if (r.sameVoiceAs == null) continue
    if (r.sameVoiceAs === r.slug || !slugs.has(r.sameVoiceAs)) {
      c.fail('O-09', r.slug, `sameVoiceAs must name another reference in references.json, not "${r.sameVoiceAs}".`)
      continue
    }
    const seen = new Set([r.slug])
    for (let at = bySlug.get(r.sameVoiceAs); at?.sameVoiceAs != null; at = bySlug.get(at.sameVoiceAs)) {
      if (seen.has(at.slug)) { c.fail('O-09', r.slug, 'sameVoiceAs leads back to itself; one source must stand as the voice.'); break }
      seen.add(at.slug)
    }
  }
}

export function checkOutline(data) {
  const c = collector()
  const v = view(data)
  checkUniqueStatements(v, c)
  checkCoverage(v, c)
  checkSummariesAndNotTaughtSlots(v, c)
  checkAuthority(v, c)
  checkDrawnFrom(v, c)
  checkDifferences(v, c)
  checkReferenceRoles(v, c)
  return c.done()
}

// ---------- links: L-01 .. L-06 ----------

function checkLinkBasics(v, c) {
  const seenPairs = new Map()
  for (const l of v.links) {
    if (!v.topicById.has(l.topicId)) c.fail('L-01', l.id, `This link starts at ${l.topicId}, which is not a topic.`)
    if (!v.topicById.has(l.prerequisiteId)) c.fail('L-01', l.id, `This link points at ${l.prerequisiteId}, which is not a topic.`)
    if (l.topicId === l.prerequisiteId) c.fail('L-01', l.id, 'A topic cannot stand on itself.')
    const pairKey = `${l.topicId}|${l.prerequisiteId}`
    if (seenPairs.has(pairKey)) {
      c.fail('L-01', l.id, `Duplicate link between ${l.topicId} and ${l.prerequisiteId} (already linked by ${seenPairs.get(pairKey)}).`, { causalIds: [seenPairs.get(pairKey), l.id] })
    } else {
      seenPairs.set(pairKey, l.id)
    }
    if (l.strength !== 'hard' && l.strength !== 'soft') c.fail('L-02', l.id, `The strength "${l.strength}" must be "hard" or "soft".`)
    if (!hasText(l.reason)) c.fail('L-03', l.id, 'This link needs a reason, in plain words.')
  }
}

function checkLoops(v, c) {
  const cycle = findDependencyCycle(v.links)
  if (!cycle) return
  const cycleEdges = []
  for (let i = 0; i < cycle.length - 1; i++) {
    for (const l of v.links) {
      if (l.topicId === cycle[i] && l.prerequisiteId === cycle[i + 1]) cycleEdges.push(l.id)
    }
  }
  c.fail('L-04', cycle[0], `These topics stand on each other in a loop: ${cycle.join(' -> ')}.`, { causalIds: [...cycleEdges, ...cycle] })
}

const mayStandOn = (graph, prerequisiteGraph) =>
  prerequisiteGraph === 'base' || prerequisiteGraph === graph

function checkStandsOn(v, c) {
  for (const l of v.links) {
    const a = v.topicById.get(l.topicId)
    const b = v.topicById.get(l.prerequisiteId)
    if (!a || !b || mayStandOn(a.graph, b.graph)) continue
    const why = a.graph === 'base' ? 'a shared base topic can stand only on base topics' : 'a link cannot cross between the traditions'
    c.fail('L-05', l.id, `The ${a.graph} topic ${a.id} stands on the ${b.graph} topic ${b.id}; ${why}.`)
  }
}

function checkLinkAges(v, c) {
  for (const l of v.links) {
    const a = v.topicById.get(l.topicId)
    const b = v.topicById.get(l.prerequisiteId)
    if (!a || !b) continue
    const trs = l.graph === 'base' ? v.traditions : [l.graph]
    for (const tr of trs) {
      const aSpan = projectedAgesFor(a, tr)
      const bSpan = projectedAgesFor(b, tr)
      if (bSpan.start > aSpan.end) {
        c.fail(
          'L-06', l.id,
          `Prerequisite ${b.id} (${tr} ages ${bSpan.start} to ${bSpan.end}) is taught wholly after ${a.id} (${tr} ages ${aSpan.start} to ${aSpan.end}).`,
          { causalIds: [l.id, a.id, b.id] },
        )
      } else if (l.strength === 'hard' && bSpan.start > aSpan.start) {
        c.fail(
          'L-06', l.id,
          `Hard prerequisite ${b.id} (${tr} start age ${bSpan.start}) starts later than ${a.id} (${tr} start age ${aSpan.start}).`,
          { causalIds: [l.id, a.id, b.id] },
        )
      } else if (l.strength === 'soft' && bSpan.start > aSpan.start) {
        c.warn(
          'L-06', l.id,
          `Soft prerequisite ${b.id} (${tr} start age ${bSpan.start}) starts later than ${a.id} (${tr} start age ${aSpan.start}).`,
        )
      }
    }
  }
}

export function checkLinks(data) {
  const c = collector()
  const v = view(data)
  checkLinkBasics(v, c)
  checkLoops(v, c)
  checkStandsOn(v, c)
  checkLinkAges(v, c)
  return c.done()
}

// ---------- sources: C-01 .. C-06 ----------

function allClaimWorkIds(item) {
  const out = []
  for (const claim of list(item.claims)) {
    if (claim?.source?.work) out.push(claim.source.work)
    for (const ref of list(claim?.refs)) {
      if (ref?.kind === 'hadith' && ref.work) out.push(ref.work)
    }
  }
  return out
}

function checkClaimWorks(item, v, c) {
  for (const claim of list(item.claims)) {
    const work = claim.source?.work
    if (!v.works.has(work)) c.fail('C-01', item.id, `A claim cites the work "${work}", which is not in works.json.`)
    if (!hasText(claim.source?.locator)) c.fail('C-01', item.id, `A claim citing "${work}" does not say where in the work (locator).`)
    for (const ref of list(claim.refs)) {
      if (ref?.kind === 'hadith') {
        const w = v.works.get(ref.work)
        if (!w) c.fail('C-01', item.id, `A hadith reference cites the work "${ref.work}", which is not in works.json.`)
        else if (w.kind !== 'hadith') c.fail('C-01', item.id, `A hadith reference cites "${ref.work}", whose kind is "${w.kind}" rather than "hadith".`)
      }
    }
  }
}

function checkWorkTradition(item, v, c) {
  const traditions = allClaimWorkIds(item).map((w) => v.works.get(w)?.tradition).filter(Boolean)
  if (v.traditionSet.has(item.graph)) {
    const wrong = traditions.find((t) => t !== 'shared' && t !== item.graph)
    if (wrong) c.fail('C-02', item.id, `This ${item.graph} item cites a ${wrong} work; it may cite only shared works or ${item.graph} works.`)
  } else if (item.graph === 'base' && traditions.some((t) => t !== 'shared')) {
    const missing = v.traditions.filter((t) => !traditions.includes(t))
    if (missing.length) c.fail('C-02', item.id, `This base item cites a tradition's work, so it needs a claim from each tradition's works; none from ${missing.join(' or ')}.`)
  }
}

function checkVerseRefs(item, c) {
  for (const claim of list(item.claims)) {
    for (const ref of list(claim.refs)) {
      if (ref?.kind !== 'quran') continue
      const m = VERSE_REF.exec(String(ref.ref))
      const chapter = m ? Number(m[1]) : 0
      const start = m ? Number(m[2]) : 0
      const end = m && m[3] !== undefined ? Number(m[3]) : null
      const maxAyah = SURAH_MAX_AYAHS[chapter] ?? 0
      const valid = m && start >= 1 && start <= maxAyah && (end === null || (end > start && end <= maxAyah))
      if (!valid) {
        c.fail('C-04', item.id, `The verse reference "${ref.ref}" must be a valid chapter:verse or chapter:start-end (with start < end and verse within chapter ${chapter || '1..114'}).`)
      }
    }
    if (!GRADES.includes(claim.grade)) c.fail('C-05', item.id, `The grade "${claim.grade}" must be firm, narrated, varies or context.`)
  }
}

function checkStandards(t, v, refsBySlug, c) {
  const standards = list(t.standards)
  if (standards.length === 0) return
  const blocked = []
  for (const s of standards) {
    const prefix = String(s).split(':')[0]
    if (OPEN_STANDARD_PREFIXES.has(prefix)) continue
    const ref = refsBySlug.get(prefix)
    if (!ref) {
      blocked.push(prefix)
      continue
    }
    if (ref.openStandards !== true && ref.permission?.state !== 'granted') {
      blocked.push(prefix)
      continue
    }
    if (v.traditionSet.has(t.graph) && used(ref).length > 0 && !used(ref).includes(t.graph)) {
      c.fail('C-06', t.id, `Standard "${s}" cites "${prefix}", which is not used for ${t.graph}.`)
    }
  }
  const uniqueBlocked = [...new Set(blocked)]
  if (uniqueBlocked.length) {
    c.fail('C-06', t.id, `Standards may be listed only for open frameworks or where permission is granted; none is granted for ${uniqueBlocked.join(', ')}.`)
  }
}

export function checkSources(data) {
  const c = collector()
  const v = view(data)
  const refsBySlug = new Map(v.references.map((r) => [r.slug, r]))
  for (const { item, kind } of v.items) {
    if (kind === 'link') continue
    checkClaimWorks(item, v, c)
    checkWorkTradition(item, v, c)
    checkVerseRefs(item, c)
  }
  for (const t of v.topics) {
    if (needsClaim(v, t) && list(t.claims).length === 0) {
      c.fail('C-03', t.id, `This ${t.subject} / ${t.domain} topic needs at least one claim with its source.`)
    }
    checkStandards(t, v, refsBySlug, c)
  }
  return c.done()
}

// ---------- review: R-01 .. R-06 ----------

function checkReviewerRegistry(v, c) {
  for (const r of v.reviewers) {
    if (MODEL_NAME.test(String(r.name ?? ''))) {
      c.fail('R-01', r.name, `The reviewer name "${r.name}" in reviewers.json looks like a model or a bot; a reviewer must be a person.`)
    }
  }
}

function reviewerLanguages(r, defaultLang = 'en') {
  return Array.isArray(r?.languages) && r.languages.length > 0 ? r.languages : [defaultLang]
}

function checkReviewer(item, tradition, review, v, c, { language = 'en', rule = 'R-01', id = item.id } = {}) {
  const defaultLang = v.defaultLanguage ?? 'en'
  const reviewer = v.reviewers.find((r) => r.name === review.by)
  if (!reviewer) c.fail(rule, id, `The ${tradition} review is by "${review.by}", who is not in reviewers.json.`)
  else {
    if (!list(reviewer.traditions).includes(tradition)) {
      c.fail(rule, id, `${review.by} is not listed as a ${tradition} reviewer, so cannot review for ${tradition}.`)
    }
    if (!reviewerLanguages(reviewer, defaultLang).includes(language)) {
      c.fail(rule, id, `${review.by} is not listed as a "${language}" language reviewer in reviewers.json.`)
    }
  }
  if (MODEL_NAME.test(String(review.by))) {
    c.fail(rule, id, `The reviewer name "${review.by}" looks like a model or a bot; a review must be by a person.`)
  }
}

function checkReviewRecord(item, tradition, review, c, { rule = 'R-02', id = item.id } = {}) {
  if (!isRealDate(review.on)) c.fail(rule, id, `The ${tradition} review date "${review.on}" is not a real date.`)
  if (review.status === 'accepted' && list(review.checks).length === 0) {
    c.fail(rule, id, `The ${tradition} acceptance lists no checks.`)
  }
  if ((review.status === 'objected' || review.status === 'withdrawn') && !hasText(review.reason)) {
    c.fail(rule, id, `The ${tradition} review is ${review.status} but gives no reason.`)
  }
}

function checkReviewsOf({ item, kind }, v, data, c) {
  const reviews = item.reviews ?? {}
  for (const [tradition, review] of Object.entries(reviews)) {
    if (!review) continue
    if (!v.traditionSet.has(tradition)) {
      c.fail('R-04', item.id, `Review key "${tradition}" is not a registered tradition.`)
      continue
    }
    checkReviewer(item, tradition, review, v, c)
    checkReviewRecord(item, tradition, review, c)
    const current = reviewIsCurrent(item, review, kind)
    if (!current) c.warn('R-03', item.id, `The ${tradition} review is out of date because the item changed after it; it counts as no review until it is reviewed again.`)
    if (current && review.status === 'objected' && item.graph === 'base') {
      c.fail('R-05', item.id, `The ${traditionLabel(data, tradition)} reviewer objected to this shared item; it must be moved out of the shared base.`)
    }
    if (v.traditionSet.has(item.graph) && item.graph !== tradition) {
      c.fail('R-04', item.id, `This ${item.graph} item carries a ${tradition} review; it may carry only its own tradition's.`)
    }
  }
}

function checkCounterparts(v, c) {
  for (const t of v.topics) {
    const cps = counterpartsOf(t)
    if (cps.length === 0) continue
    if (!v.traditionSet.has(t.graph)) {
      c.fail('R-06', t.id, 'Only a topic in a tradition\'s own graph can have counterparts.', { causalIds: [t.id, ...cps] })
      continue
    }
    for (const cpId of cps) {
      const other = v.topicById.get(cpId)
      if (!other) {
        c.fail('R-06', t.id, `Its counterpart ${cpId} is not a topic.`, { causalIds: [t.id, cpId] })
      } else if (!v.traditionSet.has(other.graph) || other.graph === t.graph) {
        c.fail('R-06', t.id, `Its counterpart ${other.id} must be a topic of another tradition.`, { causalIds: [t.id, other.id] })
      } else if (!counterpartsOf(other).includes(t.id)) {
        c.fail('R-06', t.id, `Its counterpart ${other.id} does not point back to it.`, { causalIds: [t.id, other.id] })
      }
    }
  }
}

function checkReplaces(v, c) {
  const stmtById = new Map(v.statements.map((s) => [s.id, s]))
  const checkGroup = (items, byId, kindLabel) => {
    const targetClaimants = new Map()
    for (const item of items) {
      const rep = list(item.replaces)
      if (rep.length === 0) continue
      if (item.graph === 'base') {
        c.fail('R-07', item.id, `Shared base ${kindLabel} ${item.id} cannot set replaces; only a tradition or authority overlay item can replace an earlier item.`, { causalIds: [item.id, ...rep] })
        continue
      }
      for (const targetId of rep) {
        if (targetId === item.id) {
          c.fail('R-07', item.id, `${item.id} cannot replace itself.`, { causalIds: [item.id] })
          continue
        }
        const target = byId.get(targetId)
        if (!target) {
          c.fail('R-07', item.id, `${item.id} replaces ${targetId}, which does not exist.`, { causalIds: [item.id, targetId] })
          continue
        }
        if (target.graph === 'base') {
          // Valid: tradition item (or authority item) overriding a shared base item for its view.
        } else if (target.graph === item.graph && item.authority && target.authority !== item.authority) {
          // Valid: authority-specific item overriding another authority or shared-tradition item in the same tradition.
        } else {
          c.fail(
            'R-07', item.id,
            `${item.id} (${item.graph}${item.authority ? `/${item.authority}` : ''}) cannot replace ${targetId} (${target.graph}${target.authority ? `/${target.authority}` : ''}); replaces must target "base" or a different authority in "${item.graph}".`,
            { causalIds: [item.id, targetId] },
          )
          continue
        }
        const scopeKey = `${item.graph}|${item.authority ?? '*'}|${targetId}`
        if (targetClaimants.has(scopeKey)) {
          const prev = targetClaimants.get(scopeKey)
          c.fail('R-07', item.id, `Both ${prev} and ${item.id} claim to replace ${targetId} in ${item.graph}${item.authority ? ` (${item.authority})` : ''}.`, { causalIds: [prev, item.id, targetId] })
        } else {
          targetClaimants.set(scopeKey, item.id)
        }
      }
    }
  }
  checkGroup(v.statements, stmtById, 'statement')
  checkGroup(v.topics, v.topicById, 'topic')

  // Verify that rewiring links through topic `replaces` does not create a cycle in any (tradition, authority) slice.
  const topicsWithReplaces = v.topics.filter((t) => list(t.replaces).length > 0)
  if (topicsWithReplaces.length > 0) {
    const slices = new Set()
    for (const t of topicsWithReplaces) slices.add(`${t.graph}|${t.authority ?? ''}`)
    for (const slice of slices) {
      const [tr, auth] = slice.split('|')
      const repMap = new Map()
      for (const t of topicsWithReplaces) {
        if (t.graph !== tr) continue
        if (auth && t.authority && t.authority !== auth) continue
        if (!auth && t.authority) continue
        for (const targetId of list(t.replaces)) repMap.set(targetId, t.id)
      }
      const rewired = v.links
        .filter((l) => l.graph === 'base' || l.graph === tr)
        .map((l) => ({
          ...l,
          topicId: repMap.get(l.topicId) ?? l.topicId,
          prerequisiteId: repMap.get(l.prerequisiteId) ?? l.prerequisiteId,
        }))
        .filter((l) => l.topicId !== l.prerequisiteId)
      const cycle = findDependencyCycle(rewired)
      if (cycle) {
        c.fail(
          'L-04',
          cycle[0],
          `Rewiring prerequisites via replaces in ${tr}${auth ? ` (${auth})` : ''} creates a loop: ${cycle.join(' -> ')}.`,
          { causalIds: [...new Set(cycle)] },
        )
      }
    }
  }
}

export function checkReview(data) {
  const c = collector()
  const v = view(data)
  checkReviewerRegistry(v, c)
  for (const entry of v.items) checkReviewsOf(entry, v, data, c)
  checkCounterparts(v, c)
  checkReplaces(v, c)
  return c.done()
}

// ---------- translations: T-01 .. T-06 ----------

const SACRED_QUOTE_MARKERS = /[\uFD3E\uFD3F\uFDFD\u06DD\u06DE\u06E9\u06D6-\u06DC]|(?:قال\s+(?:الله\s+)?تعالى|قال\s+(?:رسول\s+الله|النبي)(?:\s*\uFDFA|\s*صلى\s+الله\s+عليه(?:\s+وآله)?\s+وسلم)?\s*[:«"“])/u

function collectTranslationStrings(entry) {
  const out = []
  for (const k of ['summary', 'difference', 'name', 'description', 'assessmentPrompt', 'unlinkedReason', 'reason']) {
    if (typeof entry?.[k] === 'string') out.push([k, entry[k]])
  }
  for (const [i, s] of list(entry?.evidence).entries()) {
    if (typeof s === 'string') out.push([`evidence[${i}]`, s])
  }
  for (const [i, s] of list(entry?.claims).entries()) {
    if (typeof s === 'string') out.push([`claims[${i}]`, s])
  }
  return out
}

export function checkTranslations(data) {
  const c = collector()
  const v = view(data)
  const langsRaw = list(data.languages?.languages)
  const defaultLang = data.languages?.defaultLanguage ?? 'en'
  if (data.languages) {
    const seenCodes = new Set()
    for (const l of langsRaw) {
      if (seenCodes.has(l.code)) c.fail('T-01', l.code, `Language "${l.code}" is listed more than once in languages.json.`)
      seenCodes.add(l.code)
    }
    if (!seenCodes.has(defaultLang)) {
      c.fail('T-01', 'languages.json', `defaultLanguage "${defaultLang}" is not in languages.json.`)
    }
  }
  const langMap = new Map(langsRaw.map((l) => [l.code, l]))
  const subjectBySlug = new Map(list(data.subjects?.subjects).map((s) => [s.slug, s]))
  const stmtById = new Map(v.statements.map((s) => [s.id, s]))
  const linkById = new Map(v.links.map((l) => [l.id, l]))

  for (const [lang, overlay] of Object.entries(data.translations ?? {})) {
    const fileId = `translations/${lang}.json`
    if (data.schemas?.translation) {
      for (const err of checkSchema(overlay, data.schemas.translation)) {
        c.fail('T-01', fileId, `${fileId}: ${err}`)
      }
    }
    if (overlay?.language !== lang) {
      c.fail('T-01', fileId, `${fileId} declares language "${overlay?.language}" instead of "${lang}".`)
    }
    if (lang === defaultLang) {
      c.fail('T-01', fileId, `Default language "${defaultLang}" is authored directly in data/*.json, not as a translation overlay.`)
    } else if (langMap.size > 0 && !langMap.has(lang)) {
      c.fail('T-01', fileId, `Language "${lang}" is not registered in data/languages.json.`)
    }

    for (const [trId, trLoc] of Object.entries(overlay?.traditions ?? {})) {
      if (!v.traditionSet.has(trId)) {
        c.fail('T-02', `${lang}:tradition:${trId}`, `Translated tradition "${trId}" is not in traditions.json.`)
        continue
      }
      const allowedAuths = v.traditionMeta.get(trId)?.authorities ?? {}
      for (const authSlug of Object.keys(trLoc?.authorities ?? {})) {
        if (!Object.hasOwn(allowedAuths, authSlug)) {
          c.fail('T-02', `${lang}:authority:${trId}/${authSlug}`, `Translated authority "${authSlug}" is not registered under "${trId}" in traditions.json.`)
        }
      }
    }

    for (const [subSlug, subTr] of Object.entries(overlay?.subjects ?? {})) {
      const sub = subjectBySlug.get(subSlug)
      if (!sub) {
        c.fail('T-02', `${lang}:subject:${subSlug}`, `Translated subject slug "${subSlug}" is not in subjects.json.`)
        continue
      }
      const domSlugs = new Set(list(sub.domains).map((d) => d.slug))
      for (const domSlug of Object.keys(subTr?.domains ?? {})) {
        if (!domSlugs.has(domSlug)) {
          c.fail('T-02', `${lang}:domain:${subSlug}/${domSlug}`, `Translated domain slug "${domSlug}" is not in subject "${subSlug}".`)
        }
      }
      for (const label of [subTr?.name, ...Object.values(subTr?.domains ?? {})]) {
        if (typeof label === 'string' && label.includes('\u2014')) {
          c.fail('T-05', `${lang}:subject:${subSlug}`, 'Translated subject/strand label contains an em dash.')
        }
        if (typeof label === 'string' && SACRED_QUOTE_MARKERS.test(label)) {
          c.fail('T-05', `${lang}:subject:${subSlug}`, 'Translated subject/strand label contains a sacred-text quote marker.')
        }
      }
    }

    const checkEntry = (id, entry, canonicalItem, kind) => {
      const refId = `${lang}:${id}`
      if (!canonicalItem) {
        c.fail('T-02', refId, `${fileId} translates ${id}, which does not exist in canonical data.`)
        return
      }
      const expectedSourceHash = hashOf(canonicalItem, kind)
      const sourceMatches = entry.sourceHash === expectedSourceHash
      if (!sourceMatches) {
        c.warn('T-03', refId, `Translation for ${id} (${lang}) was written against an older English sourceHash and needs re-checking.`)
      }

      if (kind === 'statement') {
        if (canonicalItem.notTaught && entry.summary !== null) {
          c.fail('T-04', refId, 'Canonical statement is marked notTaught, so translated summary must be null.')
        } else if (!canonicalItem.notTaught && !hasText(entry.summary)) {
          c.fail('T-04', refId, 'Canonical statement is taught, so translated summary must be non-empty.')
        }
      }
      if (kind === 'topic') {
        if (list(entry.evidence).length !== list(canonicalItem.evidence).length) {
          c.fail('T-04', refId, `Translated evidence count (${list(entry.evidence).length}) does not match canonical topic (${list(canonicalItem.evidence).length}).`)
        }
        if (typeof entry.assessmentPrompt === 'string' && !entry.assessmentPrompt.includes('{{name}}')) {
          c.fail('T-04', refId, 'Translated assessmentPrompt must keep the {{name}} placeholder.')
        }
      }
      if (kind !== 'link') {
        if (hasText(canonicalItem.difference) && !hasText(entry.difference)) {
          c.fail('T-04', refId, 'Canonical item has a difference note, so the translation must translate difference.')
        }
        const canonClaims = list(canonicalItem.claims).length
        const trClaims = list(entry.claims).length
        if (canonClaims > 0 && trClaims !== canonLim(canonClaims)) {
          c.fail('T-04', refId, `Translated claims count (${trClaims}) must match canonical claims count (${canonClaims}).`)
        }
      }

      for (const [field, str] of collectTranslationStrings(entry)) {
        if (str.includes('\u2014')) {
          c.fail('T-05', refId, `Translated ${field} contains an em dash (\u2014).`)
        }
        if (SACRED_QUOTE_MARKERS.test(str)) {
          c.fail('T-05', refId, `Translated ${field} contains a verse or hadith quotation marker; cite sacred texts by reference only.`)
        }
      }

      for (const [tradition, review] of Object.entries(entry.reviews ?? {})) {
        if (!review) continue
        if (!v.traditionSet.has(tradition)) {
          c.fail('T-06', refId, `Translation review key "${tradition}" is not a registered tradition.`)
          continue
        }
        if (v.traditionSet.has(canonicalItem.graph) && canonicalItem.graph !== tradition) {
          c.fail('T-06', refId, `This ${canonicalItem.graph} item carries a ${tradition} translation review.`)
        }
        checkReviewer(canonicalItem, tradition, review, v, c, { language: lang, rule: 'T-06', id: refId })
        checkReviewRecord(canonicalItem, tradition, review, c, { rule: 'T-06', id: refId })
        const current = translationReviewIsCurrent(lang, canonicalItem, entry, review, kind)
        if (!current) {
          c.warn('T-06', refId, `The ${tradition} (${lang}) translation review is out of date relative to the translation or English source.`)
        } else if (review.status === 'accepted') {
          const enReview = canonicalItem.reviews?.[tradition]
          if (!enReview || enReview.status !== 'accepted' || !reviewIsCurrent(canonicalItem, enReview, kind)) {
            c.fail(
              'T-06',
              refId,
              `The ${tradition} (${lang}) translation cannot be marked accepted while the canonical ${defaultLang} item is not accepted for ${tradition}.`,
            )
          }
        }
      }
    }

    for (const [id, entry] of Object.entries(overlay?.statements ?? {})) checkEntry(id, entry, stmtById.get(id), 'statement')
    for (const [id, entry] of Object.entries(overlay?.topics ?? {})) checkEntry(id, entry, v.topicById.get(id), 'topic')
    for (const [id, entry] of Object.entries(overlay?.dependencies ?? {})) checkEntry(id, entry, linkById.get(id), 'link')
  }
  return c.done()
}

const canonLim = (n) => n

// ---------- crosswalks: X-01 .. X-05 ----------

function checkCrosswalkTextHygiene(str, maxChars, refId, fieldLabel, c) {
  if (typeof str !== 'string') return
  if ([...str].length > maxChars) {
    c.fail('X-05', refId, `Crosswalk ${fieldLabel} exceeds ${maxChars} characters (${[...str].length}); keep public structural identifiers concise.`)
  }
  if (/[.!?]\s+[A-Z]/.test(str)) {
    c.fail('X-05', refId, `Crosswalk ${fieldLabel} looks like multi-sentence prose; record only public book/grade/unit identifiers.`)
  }
  if (SACRED_QUOTE_MARKERS.test(str)) {
    c.fail('X-05', refId, `Crosswalk ${fieldLabel} contains a sacred-text quote marker.`)
  }
  for (const run of findArabicRuns(str)) {
    if (run.words >= LONG_RUN_WORDS) {
      c.fail('X-05', refId, `Crosswalk ${fieldLabel} contains a ${run.words}-word Arabic run; keep crosswalk locators free of sacred or multi-word Arabic quotes.`)
    }
  }
}

export function checkCrosswalks(data) {
  const c = collector()
  if (data.crosswalks === undefined) return c.done()
  const v = view(data)
  if (data.schemas?.crosswalks) {
    let problems
    try {
      problems = checkSchema(data.crosswalks, data.schemas.crosswalks)
    } catch (error) {
      problems = [`the schema could not be applied (${error.message})`]
    }
    for (const p of problems) {
      c.fail('X-01', 'crosswalks.json', `crosswalks.json does not match its schema: ${p}.`)
    }
  }

  const refsBySlug = new Map(v.references.map((r) => [r.slug, r]))
  const retiredIds = new Set(v.retired.map((r) => r.id))
  const seriesBySlug = new Map()

  for (const s of list(data.crosswalks?.anchorSeries)) {
    if (!s || typeof s !== 'object') continue
    const slug = String(s.referenceSlug ?? '')
    if (seriesBySlug.has(slug)) {
      c.fail('X-01', slug || 'crosswalks.json', `Duplicate anchorSeries referenceSlug "${slug}" in crosswalks.json.`)
      continue
    }
    seriesBySlug.set(slug, s)
    const ref = refsBySlug.get(slug)
    if (!ref) {
      c.fail('X-03', slug || 'crosswalks.json', `anchorSeries "${slug}" is not in references.json.`)
    } else if (!v.traditionSet.has(s.tradition) || !used(ref).includes(s.tradition)) {
      c.fail('X-03', slug, `anchorSeries "${slug}" declares tradition "${s.tradition}", which does not match references.json usedFor ([${used(ref).join(', ')}]).`)
    }
    checkCrosswalkTextHygiene(s.shortLabel, 120, slug || 'crosswalks.json', 'shortLabel', c)
    for (const lv of list(s.levels)) {
      checkCrosswalkTextHygiene(lv, 40, slug || 'crosswalks.json', 'levels entry', c)
    }
  }

  const seenPairs = new Set()
  for (const m of list(data.crosswalks?.mappings)) {
    if (!m || typeof m !== 'object') continue
    const refId = `${m.topicId ?? '(no-topic)'}:${m.code ?? '(no-code)'}`
    const pairKey = `${m.topicId}|${m.code}`
    if (seenPairs.has(pairKey)) {
      c.fail('X-01', refId, `Duplicate crosswalk mapping for topic "${m.topicId}" and code "${m.code}".`)
    }
    seenPairs.add(pairKey)

    const series = seriesBySlug.get(m.referenceSlug)
    if (!series) {
      c.fail('X-03', refId, `Crosswalk mapping cites "${m.referenceSlug}", which is not declared in anchorSeries.`)
    } else if (!String(m.code ?? '').startsWith(`${m.referenceSlug}:`)) {
      c.fail('X-03', refId, `Crosswalk code "${m.code}" must start with "${m.referenceSlug}:".`)
    }

    const topic = v.topicById.get(m.topicId)
    if (!topic || retiredIds.has(m.topicId)) {
      c.fail('X-02', refId, `Crosswalk mapping targets "${m.topicId}", which is not an active topic in topics.json.`)
    } else if (series && topic.graph !== 'base' && topic.graph !== series.tradition) {
      c.fail('X-02', refId, `Crosswalk mapping links ${topic.graph} topic "${m.topicId}" to ${series.tradition} series "${m.referenceSlug}".`)
    }

    if (series && !list(series.levels).includes(m.level)) {
      c.fail('X-04', refId, `Crosswalk level "${m.level}" is not in "${m.referenceSlug}" levels ([${list(series.levels).join(', ')}]).`)
    }
    if ((m.granularity === 'lesson' || m.granularity === 'unit') && !hasText(m.unitOrLesson)) {
      c.fail('X-04', refId, `Crosswalk mapping with granularity "${m.granularity}" requires a non-empty unitOrLesson identifier.`)
    }

    checkCrosswalkTextHygiene(m.level, 40, refId, 'level', c)
    if (m.unitOrLesson != null) {
      checkCrosswalkTextHygiene(m.unitOrLesson, 80, refId, 'unitOrLesson', c)
    }
  }
  return c.done()
}

// ---------- all the data rules ----------

export function validateAll(data) {
  return mergeReports(
    checkShape(data),
    checkOutline(data),
    checkLinks(data),
    checkSources(data),
    checkReview(data),
    checkTranslations(data),
    checkCrosswalks(data),
  )
}

// ---------- the command line ----------

const DATA_FILES = {
  traditions: 'traditions.json',
  languages: 'languages.json',
  crosswalks: 'crosswalks.json',
  subjects: 'subjects.json', ageBands: 'age-bands.json', reviewers: 'reviewers.json',
  references: 'references.json', works: 'works.json', outline: 'outline.json',
  topics: 'topics.json', dependencies: 'dependencies.json', retired: 'retired.json',
}
const SCHEMA_NAMES = { ageBands: 'age-bands' }

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    throw new Error(`${path} could not be read: ${error.message}`)
  }
}

export function loadData(root) {
  const data = { schemas: {}, translations: {}, releasedIds: null }
  for (const [key, file] of Object.entries(DATA_FILES)) {
    const dataPath = join(root, 'data', file)
    if ((key === 'traditions' || key === 'languages' || key === 'crosswalks') && !existsSync(dataPath)) continue
    data[key] = readJson(dataPath)
    const schemaPath = join(root, 'schema', `${SCHEMA_NAMES[key] ?? key}.schema.json`)
    if (existsSync(schemaPath)) data.schemas[key] = readJson(schemaPath)
  }
  const trSchemaPath = join(root, 'schema', 'translation.schema.json')
  if (existsSync(trSchemaPath)) data.schemas.translation = readJson(trSchemaPath)
  const trDir = join(root, 'data', 'translations')
  if (existsSync(trDir)) {
    for (const name of readdirSync(trDir).sort()) {
      if (!name.endsWith('.json')) continue
      const lang = name.slice(0, -'.json'.length)
      data.translations[lang] = readJson(join(trDir, name))
    }
  }
  const released = join(root, 'releases', 'ids.json')
  if (existsSync(released)) {
    const parsed = readJson(released)
    const releaseSchemaPath = join(root, 'schema/release-ids.schema.json')
    if (!Array.isArray(parsed) && existsSync(releaseSchemaPath)) {
      const errs = checkSchema(parsed, readJson(releaseSchemaPath))
      if (errs.length) throw new Error(`releases/ids.json failed schema validation: ${errs[0]}`)
    }
    data.releasedIds = Array.isArray(parsed) ? parsed : list(parsed.ids)
  }
  return data
}

const SHOWN_O02 = 5

// The lines to print: every failure, but only the first few O-02 ones.
export function formatReport(report) {
  const lines = []
  const o02 = report.failures.filter((f) => f.rule === 'O-02')
  let shown = 0
  for (const f of report.failures) {
    if (f.rule === 'O-02' && ++shown > SHOWN_O02) continue
    lines.push(`${f.rule}  ${f.id}  ${f.message}`)
    if (f.rule === 'O-02' && shown === SHOWN_O02 && o02.length > SHOWN_O02) {
      lines.push(`... and ${o02.length - SHOWN_O02} more O-02 failures (the outline is not written yet)`)
    }
  }
  for (const w of report.warnings) lines.push(`warning  ${w.rule}  ${w.id}  ${w.message}`)
  const f = report.failures.length
  const w = report.warnings.length
  lines.push(`${f === 0 ? 'ok' : 'FAILED'}: ${f} failure${f === 1 ? '' : 's'}, ${w} warning${w === 1 ? '' : 's'}.`)
  return lines
}

function main() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  let report
  try {
    const data = loadData(root)
    report = validateAll(data)
  } catch (error) {
    console.log(`S-01  data  ${error.message}`)
    process.exit(1)
  }
  for (const line of formatReport(report)) console.log(line)
  process.exit(report.failures.length ? 1 : 0)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main()
