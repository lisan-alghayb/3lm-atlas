// The publish build: turns the authored files into what a reader sees.
// It decides, for each item and each tradition, whether the item is shown and
// with what status, projects tradition-specific fields, writes
// published/<tradition>.json and data/manifest.json, and runs P-01 to P-09
// plus schema/published.schema.json and schema/manifest.schema.json checks.
// Note: `build()` also records per-tradition `draftSince` in data/*.json the
// first time an unreviewed item is published as a draft (`--preview` does not).
//   node scripts/publish.mjs build [--preview]
//   node scripts/publish.mjs check
//   node scripts/publish.mjs release-check [--cut <version>]
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { checkSchema } from './check-schema.mjs'
import { checkEducatorFiles, writeEducatorFiles } from './export-educator.mjs'
import { hashOf, kindOf, reviewIsCurrent, translationReviewIsCurrent } from './hash.mjs'
import { loadData as loadValidatedData, validateAll } from './validate.mjs'

export const TRADITIONS = ['sunni', 'shia']
export const CROSSWALK_NOTICE = 'Informational mappings to public textbook catalogues; not endorsed by the respective publishers.'
export const STATUS = {
  accepted: 'accepted',
  partiallyAccepted: 'partially-accepted',
  draft: 'draft, not yet reviewed',
  awaiting: () => 'partially-accepted',
}
const NOTICE_NONE = 'No one has reviewed this graph yet.'
const NOTICE_PARTIAL = 'This graph is being reviewed. Items marked draft have not been reviewed yet.'
const NOTICE_AWAITING_INITIAL = 'This graph is awaiting initial review; no items are published yet.'

const list = (x) => (Array.isArray(x) ? x : [])
function slotKeyOf(s, slugMaps = null) {
  const sub = s.subjectSlug ?? slugMaps?.subSlugByName?.get(s.subject) ?? s.subject
  const dom = s.domainSlug ?? slugMaps?.domSlugByNames?.get(`${s.subject}|${s.domain}`) ?? s.domain
  return `${sub}|${dom}|${s.ageRangeStart}`
}

function traditionsOf(data) {
  const trs = list(data?.traditions).map((t) => (typeof t === 'string' ? t : t?.id)).filter(Boolean)
  return trs.length > 0 ? trs : [...TRADITIONS]
}

function reviewerLanguages(r, defaultLang = 'en') {
  return Array.isArray(r?.languages) && r.languages.length > 0 ? r.languages : [defaultLang]
}

// True when at least one reviewer lists the tradition (and language, defaulting to 'en').
export function hasReviewer(reviewers, tradition, language = 'en') {
  return (reviewers ?? []).some(
    (r) => (r.traditions ?? []).includes(tradition) && reviewerLanguages(r).includes(language),
  )
}

function draftSinceFor(item, tradition) {
  const ds = item?.draftSince
  if (!ds) return null
  if (typeof ds === 'string') return item.graph === tradition ? ds : null
  if (typeof ds === 'object' && !Array.isArray(ds)) return ds[tradition] ?? null
  return null
}

// The record for a tradition if it counts: right status and not stale.
function currentRecord(item, tradition, wanted) {
  const rec = item.reviews?.[tradition]
  if (!rec || rec.status !== wanted) return null
  return reviewIsCurrent(item, rec) ? rec : null
}

const mark = (rec) => ({ by: rec.by, on: rec.on })

// The unreviewed rows of the table, for tradition T.
function unreviewed(item, tradition, ctx) {
  const lang = ctx.language ?? 'en'
  if (!hasReviewer(ctx.reviewers, tradition, lang)) return { include: true, status: STATUS.draft, shared: false }
  // Withdrawn items or items edited after review are withheld until re-reviewed.
  if (item.reviews?.[tradition]) return { include: false }
  if (draftSinceFor(item, tradition)) return { include: true, status: STATUS.draft, shared: false }
  return { include: false }
}

// Whether, and as what, an item appears in tradition T's file.
export function statusFor(item, tradition, ctx = {}) {
  const traditions = ctx.traditions ?? TRADITIONS
  if (item.graph !== 'base' && item.graph !== tradition) return { include: false }

  if (item.graph === tradition) {
    const ok = currentRecord(item, tradition, 'accepted')
    if (ok) return { include: true, status: STATUS.accepted, shared: false, accepted: { [tradition]: mark(ok) } }
    if (currentRecord(item, tradition, 'objected')) return { include: false }
    return unreviewed(item, tradition, ctx)
  }

  // A base item: an objection from any registered tradition removes it from all views.
  if (traditions.some((t) => currentRecord(item, t, 'objected'))) return { include: false }
  const acceptedPairs = traditions.map((t) => [t, currentRecord(item, t, 'accepted')]).filter(([, r]) => r)
  const awaiting = traditions.filter((t) => !currentRecord(item, t, 'accepted'))
  if (awaiting.length === 0) {
    return {
      include: true,
      status: STATUS.accepted,
      shared: true,
      accepted: Object.fromEntries(acceptedPairs.map(([t, r]) => [t, mark(r)])),
    }
  }
  if (currentRecord(item, tradition, 'accepted')) {
    return {
      include: true,
      status: STATUS.partiallyAccepted,
      awaitingReviewFrom: awaiting,
      shared: false,
      accepted: Object.fromEntries(acceptedPairs.map(([t, r]) => [t, mark(r)])),
    }
  }
  return unreviewed(item, tradition, ctx)
}

function filterStandardsForTradition(standards, tradition, refsBySlug) {
  if (!Array.isArray(standards) || !refsBySlug) return standards
  return standards.filter((code) => {
    const prefix = String(code).split(':')[0]
    const ref = refsBySlug.get(prefix)
    if (!ref || !Array.isArray(ref.usedFor) || ref.usedFor.length === 0) return true
    return ref.usedFor.includes(tradition)
  })
}

// An authored item projected for a single tradition view: authoring-only fields
// (`reviews`, `agesByTradition`, `counterparts`, `draftSince`) are stripped and
// `agesByTradition[tradition]` is projected onto `ageRangeStart`/`ageRangeEnd`.
export function publishedItem(item, result, tradition = null, ctx = {}) {
  const {
    reviews: _reviews,
    agesByTradition,
    counterparts: _counterparts,
    counterpart: _counterpart,
    draftSince: _draftSince,
    ...rest
  } = item
  const out = { ...rest }
  if (tradition && agesByTradition?.[tradition]) {
    out.ageRangeStart = agesByTradition[tradition].start
    out.ageRangeEnd = agesByTradition[tradition].end
  }
  if (tradition && Array.isArray(out.standards)) {
    out.standards = filterStandardsForTradition(out.standards, tradition, ctx.referencesBySlug)
  }
  out.status = result.status
  out.shared = result.shared === true
  if (result.awaitingReviewFrom?.length && result.status === STATUS.partiallyAccepted) {
    out.awaitingReviewFrom = [...result.awaitingReviewFrom]
  }
  if (result.accepted && (result.status === STATUS.accepted || result.status === STATUS.partiallyAccepted)) {
    out.accepted = result.accepted
  }
  return out
}

const referenceFor = (references, tradition, targetAuthority = null) => {
  const refs = references ?? []
  if (targetAuthority) {
    const exact = refs.find((r) => r.tradition === tradition && r.role === 'reference' && r.authority === targetAuthority)
    if (exact) return exact
  }
  return refs.find((r) => r.tradition === tradition && r.role === 'reference') ?? null
}

export function countsOf(items) {
  const counts = { accepted: 0, awaiting: 0, draft: 0 }
  for (const it of items) {
    if (it.status === STATUS.accepted) counts.accepted++
    else if (it.status === STATUS.partiallyAccepted || String(it.status ?? '').startsWith('accepted, awaiting')) counts.awaiting++
    else if (String(it.status ?? '').startsWith('draft')) counts.draft++
  }
  return counts
}

export function noticeFor(counts, reviewerPresent, notices = null) {
  const none = notices?.noReviewer ?? NOTICE_NONE
  const partial = notices?.inReview ?? NOTICE_PARTIAL
  const awaitingInit = notices?.awaitingInitialReview ?? NOTICE_AWAITING_INITIAL
  const total = counts.accepted + counts.awaiting + counts.draft
  if (total === 0) return reviewerPresent ? awaitingInit : none
  if (counts.draft === 0) return null
  return reviewerPresent ? partial : none
}

function retiredFor(retiredList, tradition) {
  return list(retiredList).map((r) => ({
    id: r.id,
    retiredIn: r.retiredIn,
    reason: r.reason,
    replacedBy: r.replacedByTradition?.[tradition] ?? list(r.replacedBy),
  }))
}

function subjectSlugMaps(subjects) {
  const subSlugByName = new Map()
  const domSlugByNames = new Map()
  for (const s of list(subjects)) {
    if (s.slug) subSlugByName.set(s.name, s.slug)
    for (const d of list(s.domains)) {
      if (s.slug && d.slug) domSlugByNames.set(`${s.name}|${d.name}`, d.slug)
    }
  }
  return { subSlugByName, domSlugByNames }
}

function currentTranslationRecord(language, canonicalItem, entry, tradition, wanted, kind) {
  const rec = entry?.reviews?.[tradition]
  if (!rec || rec.status !== wanted) return null
  if (!translationReviewIsCurrent(language, canonicalItem, entry, rec, kind)) return null
  if (wanted === 'accepted' && !currentRecord(canonicalItem, tradition, 'accepted')) return null
  return rec
}

// Review status for a translated item in a secondary language.
export function translationStatusFor(canonicalItem, entry, tradition, ctx = {}) {
  const traditions = ctx.traditions ?? TRADITIONS
  const language = ctx.language
  const kind = kindOf(canonicalItem)
  if (!entry || entry.sourceHash !== hashOf(canonicalItem, kind)) return { include: false }
  if (canonicalItem.graph !== 'base' && canonicalItem.graph !== tradition) return { include: false }

  const pseudoItem = { graph: canonicalItem.graph, reviews: entry.reviews, draftSince: entry.draftSince }
  if (canonicalItem.graph === tradition) {
    const ok = currentTranslationRecord(language, canonicalItem, entry, tradition, 'accepted', kind)
    if (ok) return { include: true, status: STATUS.accepted, shared: false, accepted: { [tradition]: mark(ok) } }
    if (currentTranslationRecord(language, canonicalItem, entry, tradition, 'objected', kind)) return { include: false }
    return unreviewed(pseudoItem, tradition, ctx)
  }

  if (traditions.some((t) => currentTranslationRecord(language, canonicalItem, entry, t, 'objected', kind))) {
    return { include: false }
  }
  const acceptedPairs = traditions
    .map((t) => [t, currentTranslationRecord(language, canonicalItem, entry, t, 'accepted', kind)])
    .filter(([, r]) => r)
  const awaiting = traditions.filter((t) => !currentTranslationRecord(language, canonicalItem, entry, t, 'accepted', kind))
  if (awaiting.length === 0) {
    return {
      include: true,
      status: STATUS.accepted,
      shared: true,
      accepted: Object.fromEntries(acceptedPairs.map(([t, r]) => [t, mark(r)])),
    }
  }
  if (currentTranslationRecord(language, canonicalItem, entry, tradition, 'accepted', kind)) {
    return {
      include: true,
      status: STATUS.partiallyAccepted,
      awaitingReviewFrom: awaiting,
      shared: false,
      accepted: Object.fromEntries(acceptedPairs.map(([t, r]) => [t, mark(r)])),
    }
  }
  return unreviewed(pseudoItem, tradition, ctx)
}

function applyLocalizedLabels(pubItem, overlaySubjects, slugMaps) {
  if (!pubItem.subject && !pubItem.subjectSlug) return pubItem
  const subSlug = pubItem.subjectSlug ?? slugMaps.subSlugByName.get(pubItem.subject) ?? null
  const domSlug = pubItem.domainSlug ?? slugMaps.domSlugByNames.get(`${pubItem.subject}|${pubItem.domain}`) ?? null
  const out = { ...pubItem }
  if (subSlug) out.subjectSlug = subSlug
  if (domSlug) out.domainSlug = domSlug
  const trSub = subSlug ? overlaySubjects?.[subSlug] : null
  if (trSub?.name) out.subject = trSub.name
  if (domSlug && trSub?.domains?.[domSlug]) out.domain = trSub.domains[domSlug]
  return out
}

function applyTranslatedProse(item, entry, kind) {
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
    if (entry.unlinkedReason !== undefined) out.unlinkedReason = entry.unlinkedReason
  } else if (kind === 'link') {
    out.reason = entry.reason
  }
  if (kind !== 'link' && Array.isArray(out.claims) && Array.isArray(entry.claims) && entry.claims.length === out.claims.length) {
    out.claims = out.claims.map((cl, idx) => ({ ...cl, text: entry.claims[idx] }))
  }
  return out
}

function allowedStrandTraditions(subj, dom, allTraditions) {
  if (Array.isArray(dom?.traditions) && dom.traditions.length > 0) return dom.traditions
  if (Array.isArray(subj?.traditions) && subj.traditions.length > 0) return subj.traditions
  return allTraditions
}

function strandAllowsTradition(subjects, item, tradition, allTraditions) {
  if (!item.subject || !Array.isArray(subjects) || subjects.length === 0) return true
  const subj = subjects.find((s) => s.name === item.subject || (item.subjectSlug && s.slug === item.subjectSlug))
  if (!subj) return true
  const dom = list(subj.domains).find((d) => d.name === item.domain || (item.domainSlug && d.slug === item.domainSlug))
  return allowedStrandTraditions(subj, dom, allTraditions).includes(tradition)
}

function buildReplacementMap(items) {
  const map = new Map()
  for (const it of items) {
    for (const targetId of list(it.replaces)) map.set(targetId, it.id)
  }
  // Follow multi-hop chains if any: A -> B -> C resolves A -> C.
  for (const [k, v] of [...map.entries()]) {
    let cur = v
    const seen = new Set([k])
    while (map.has(cur) && !seen.has(cur)) {
      seen.add(cur)
      cur = map.get(cur)
    }
    map.set(k, cur)
  }
  return map
}

function rewireDependencies(pickedLinks, topicIds, topicRepMap) {
  const byPair = new Map()
  for (const l of pickedLinks) {
    const newTopicId = topicRepMap.get(l.topicId) ?? l.topicId
    const newPrereqId = topicRepMap.get(l.prerequisiteId) ?? l.prerequisiteId
    if (newTopicId === newPrereqId) continue
    if (!topicIds.has(newTopicId) || !topicIds.has(newPrereqId)) continue
    const wasRewired = newTopicId !== l.topicId || newPrereqId !== l.prerequisiteId
    const rewired = wasRewired ? { ...l, topicId: newTopicId, prerequisiteId: newPrereqId } : l
    const key = `${newTopicId}|${newPrereqId}`
    // Prefer an explicit link authored directly on the replacement topic over a rewired inherited link.
    if (!byPair.has(key) || !wasRewired) byPair.set(key, rewired)
  }
  return [...byPair.values()]
}

// The published file for one tradition (and optional authority/language overlay).
export function buildView(data, tradition, { today, preview = false, language = null, authority = null } = {}) {
  const defaultLang = data.defaultLanguage ?? 'en'
  const targetLang = language ?? data.language ?? defaultLang
  const isSecondaryLang = targetLang !== defaultLang
  const overlay = isSecondaryLang ? (data.translations?.[targetLang] ?? null) : null
  const slugMaps = subjectSlugMaps(data.subjects)
  const traditions = traditionsOf(data)
  const trMeta = list(data.traditions).find((t) => (typeof t === 'object' ? t?.id === tradition : false)) ?? null
  const defaultRef = referenceFor(data.references, tradition)
  const targetAuthority = authority !== null
    ? authority
    : (trMeta?.defaultAuthority ?? defaultRef?.authority ?? null)
  const ref = referenceFor(data.references, tradition, targetAuthority)
  const referencesBySlug = new Map(list(data.references).map((r) => [r.slug, r]))
  const reviewers = preview ? [] : data.reviewers
  const enCtx = { reviewers, traditions, today, referencesBySlug, language: defaultLang }
  const langCtx = { reviewers, traditions, today, referencesBySlug, language: targetLang }

  const pick = (items, sectionName) => {
    const out = []
    for (const item of items ?? []) {
      if (sectionName !== 'dependencies' && !strandAllowsTradition(data.subjects, item, tradition, traditions)) continue
      if (item.graph === tradition && item.authority != null && targetAuthority != null && item.authority !== targetAuthority) {
        continue
      }
      const enRes = statusFor(item, tradition, enCtx)
      if (!enRes.include) continue
      if (!isSecondaryLang) {
        out.push(publishedItem(item, enRes, tradition, enCtx))
        continue
      }
      const kind = kindOf(item)
      const entry = overlay?.[sectionName]?.[item.id]
      const trRes = entry ? translationStatusFor(item, entry, tradition, langCtx) : { include: false }
      if (trRes.include) {
        const localized = applyTranslatedProse(item, entry, kind)
        const pub = applyLocalizedLabels(publishedItem(localized, trRes, tradition, langCtx), overlay?.subjects, slugMaps)
        out.push(pub)
      } else {
        // Fallback-tagged English item keeps graph and prerequisite links intact.
        const fallback = applyLocalizedLabels(publishedItem(item, enRes, tradition, enCtx), overlay?.subjects, slugMaps)
        fallback.untranslated = true
        out.push(fallback)
      }
    }
    return out
  }
  const keyOf = (s) => slotKeyOf(s, slugMaps)
  const baseStmtsById = new Map(list(data.outline).filter((s) => s.graph === 'base').map((s) => [s.id, s]))
  const baseSlotsInData = new Set([...baseStmtsById.values()].map(keyOf))
  const pickedStatements = pick(data.outline, 'statements')
  const stmtRepMap = buildReplacementMap(pickedStatements)
  const activeStatements = pickedStatements.filter((s) => !stmtRepMap.has(s.id))
  const includedBaseSlots = new Set(activeStatements.filter((s) => s.graph === 'base').map(keyOf))
  for (const replacedId of stmtRepMap.keys()) {
    const baseStmt = baseStmtsById.get(replacedId)
    if (baseStmt) includedBaseSlots.add(keyOf(baseStmt))
  }
  // Hold back tradition `difference` supplements whose shared `base` statement was withheld/objected (and not replaced).
  const statements = activeStatements.filter(
    (s) => s.graph === 'base' || list(s.replaces).length > 0 || !baseSlotsInData.has(keyOf(s)) || includedBaseSlots.has(keyOf(s)),
  )
  const pickedTopics = pick(data.topics, 'topics')
  const topicRepMap = buildReplacementMap(pickedTopics)
  const topics = pickedTopics.filter((t) => !topicRepMap.has(t.id))
  const topicIds = new Set(topics.map((t) => t.id))
  const dependencies = rewireDependencies(pick(data.dependencies, 'dependencies'), topicIds, topicRepMap)
  const reviewerPresent = hasReviewer(reviewers, tradition, targetLang)
  const counts = countsOf([...statements, ...topics, ...dependencies])
  const authoritySlug = targetAuthority ?? ref?.authority ?? null
  const trLocalized = isSecondaryLang ? overlay?.traditions?.[tradition] : null
  const traditionLabel = trLocalized?.fullLabel ?? trLocalized?.label ?? trMeta?.fullLabel ?? trMeta?.label ?? null
  const authorityLabel = authoritySlug
    ? (trLocalized?.authorities?.[authoritySlug] ?? trMeta?.authorities?.[authoritySlug] ?? null)
    : null
  const langMeta = list(data.languages).find((l) => l.code === targetLang)
  const header = {
    version: data.version,
    language: targetLang,
    ...(isSecondaryLang && langMeta?.dir ? { dir: langMeta.dir } : {}),
    tradition,
    ...(traditionLabel ? { traditionLabel } : {}),
    hasReviewer: reviewerPresent,
    counts,
    notice: noticeFor(counts, reviewerPresent, overlay?.notices ?? null),
    authority: authoritySlug,
    ...(authorityLabel ? { authorityLabel } : {}),
    reference: ref?.slug ?? null,
    retired: retiredFor(data.retired, tradition),
    statements,
    topics,
    dependencies,
  }
  return header
}

export function buildViews(data, opts) {
  return Object.fromEntries(traditionsOf(data).map((t) => [t, buildView(data, t, opts)]))
}

function ageBandKeyFor(startAge, ageBands) {
  for (const b of list(ageBands)) {
    if (startAge >= b.start && startAge <= b.end) return `${b.start}-${b.end}`
  }
  const last = list(ageBands).at(-1)
  return last ? `${last.start}-${last.end}` : `${startAge}-${startAge}`
}

function coverageSummary(mappedCount, totalCount) {
  return {
    mappedTopics: mappedCount,
    totalNonLanguageTopics: totalCount,
    coveragePercent: totalCount === 0 ? 0 : Math.round((mappedCount / totalCount) * 1000) / 10,
  }
}

export function buildCrosswalkView(data, pubView, tradition) {
  const cw = data.crosswalks
  if (!cw || !pubView) return null
  const seriesDefs = list(cw.anchorSeries).filter((s) => s.tradition === tradition)
  const pubTopics = list(pubView.topics)
  const pubTopicIds = new Set(pubTopics.map((t) => t.id))
  const repMap = buildReplacementMap(pubTopics)
  const isNonLang = (t) => (t.subjectSlug ?? '') !== 'arabic' && t.subject !== 'Arabic'
  const nonLangTopics = pubTopics.filter(isNonLang)
  const nonLangIds = new Set(nonLangTopics.map((t) => t.id))
  const ageBands = list(data.ageBands)
  const byTopicId = {}
  const unionMappedNonLang = new Set()

  const seriesOut = seriesDefs.map((s) => {
    const entryMap = new Map()
    const mappedInSeries = new Set()
    for (const m of list(cw.mappings)) {
      if (m.referenceSlug !== s.referenceSlug) continue
      const effId = repMap.get(m.topicId) ?? m.topicId
      if (!pubTopicIds.has(effId)) continue
      mappedInSeries.add(effId)
      if (nonLangIds.has(effId)) unionMappedNonLang.add(effId)
      if (!entryMap.has(m.code)) {
        entryMap.set(m.code, {
          code: m.code,
          level: m.level,
          unitOrLesson: m.unitOrLesson ?? null,
          granularity: m.granularity,
          topicIds: [],
        })
      }
      const entry = entryMap.get(m.code)
      if (!entry.topicIds.includes(effId)) entry.topicIds.push(effId)

      if (!byTopicId[effId]) byTopicId[effId] = []
      if (!byTopicId[effId].some((r) => r.code === m.code)) {
        byTopicId[effId].push({
          referenceSlug: s.referenceSlug,
          shortLabel: s.shortLabel,
          code: m.code,
          level: m.level,
          unitOrLesson: m.unitOrLesson ?? null,
          granularity: m.granularity,
        })
      }
    }

    const uncoveredByAgeBand = {}
    for (const b of ageBands) uncoveredByAgeBand[`${b.start}-${b.end}`] = []
    for (const t of nonLangTopics) {
      if (mappedInSeries.has(t.id)) continue
      const key = ageBandKeyFor(t.ageRangeStart, ageBands)
      if (!uncoveredByAgeBand[key]) uncoveredByAgeBand[key] = []
      uncoveredByAgeBand[key].push(t.id)
    }

    const mappedNonLangCount = [...mappedInSeries].filter((id) => nonLangIds.has(id)).length
    return {
      referenceSlug: s.referenceSlug,
      shortLabel: s.shortLabel,
      defaultGranularity: s.defaultGranularity,
      levels: [...list(s.levels)],
      coverage: coverageSummary(mappedNonLangCount, nonLangTopics.length),
      entries: [...entryMap.values()],
      uncoveredByAgeBand,
    }
  })

  return {
    version: pubView.version ?? data.version ?? '0.0.0',
    tradition,
    notice: CROSSWALK_NOTICE,
    coverage: coverageSummary(unionMappedNonLang.size, nonLangTopics.length),
    series: seriesOut,
    byTopicId,
  }
}

export function buildCrosswalkViews(data, views) {
  if (!data?.crosswalks) return {}
  const out = {}
  for (const [stem, view] of Object.entries(views ?? {})) {
    if (!view) continue
    const tradition = view.tradition ?? stem
    const cwv = buildCrosswalkView(data, view, tradition)
    if (cwv) out[stem] = cwv
  }
  return out
}

// Sets per-tradition draftSince on every item about to be published as a draft
// for that tradition for the first time. Returns items newly marked.
export function markDrafts(data, today) {
  const marked = []
  const traditions = traditionsOf(data)
  const ctx = { reviewers: data.reviewers, traditions }
  for (const item of [...(data.outline ?? []), ...(data.topics ?? []), ...(data.dependencies ?? [])]) {
    let changed = false
    for (const t of traditions) {
      if (draftSinceFor(item, t)) continue
      const r = statusFor(item, t, ctx)
      if (r.include && r.status === STATUS.draft) {
        const prev = item.draftSince && typeof item.draftSince === 'object' && !Array.isArray(item.draftSince)
          ? item.draftSince
          : {}
        item.draftSince = { ...prev, [t]: today }
        changed = true
      }
    }
    if (changed) marked.push(item)
  }
  return marked
}

function projectedStartFor(item, kind, tradition, topicById) {
  if (kind === 'link') {
    const a = topicById.get(item.topicId)
    const b = topicById.get(item.prerequisiteId)
    if (!a || !b) return null
    const sa = projectedStartFor(a, 'topic', tradition, topicById)
    const sb = projectedStartFor(b, 'topic', tradition, topicById)
    return sa != null && sb != null ? Math.max(sa, sb) : null
  }
  return item?.agesByTradition?.[tradition]?.start ?? item?.ageRangeStart ?? null
}

// Stamps per-tradition draftSince on unreviewed items whose projected start age >= minAge.
export function seedDrafts(data, { minAge = 8, date = today() } = {}) {
  const seeded = []
  const traditions = traditionsOf(data)
  const topicById = new Map(list(data.topics).map((t) => [t.id, t]))
  const all = [
    ...list(data.outline).map((item) => ({ item, kind: 'statement' })),
    ...list(data.topics).map((item) => ({ item, kind: 'topic' })),
    ...list(data.dependencies).map((item) => ({ item, kind: 'link' })),
  ]
  for (const { item, kind } of all) {
    let changed = false
    for (const t of traditions) {
      if (item.graph !== 'base' && item.graph !== t) continue
      if (kind !== 'link' && !strandAllowsTradition(data.subjects, item, t, traditions)) continue
      if (draftSinceFor(item, t)) continue
      if (item.reviews?.[t]) continue
      const startAge = projectedStartFor(item, kind, t, topicById)
      if (Number.isInteger(startAge) && startAge >= minAge) {
        const prev = item.draftSince && typeof item.draftSince === 'object' && !Array.isArray(item.draftSince)
          ? item.draftSince
          : {}
        item.draftSince = { ...prev, [t]: date }
        changed = true
      }
    }
    if (changed) seeded.push(item)
  }
  return seeded
}

// P-02, P-03, P-04, P-05, P-09 (and published.schema.json when supplied) on one published file.
export function checkPublished(view, data, tradition, publishedSchema = null) {
  const fails = []
  const defaultLang = data.defaultLanguage ?? 'en'
  const viewLang = view.language ?? defaultLang
  const isSecondaryLang = viewLang !== defaultLang
  const fileLabel = isSecondaryLang ? `published/${viewLang}/${tradition}.json` : `published/${tradition}.json`
  const fail = (rule, id, message) => fails.push({ rule, id, message })
  if (publishedSchema) {
    for (const err of checkSchema(view, publishedSchema)) {
      fail('P-02', fileLabel, `${fileLabel} does not match published.schema.json: ${err}.`)
    }
  }
  const reviewerPresent = hasReviewer(data.reviewers, tradition, viewLang)
  const enReviewerPresent = hasReviewer(data.reviewers, tradition, defaultLang)
  const overlay = isSecondaryLang ? data.translations?.[viewLang] : null
  const authoredById = new Map(
    [...(data.outline ?? []), ...(data.topics ?? []), ...(data.dependencies ?? [])].map((x) => [x.id, x]),
  )
  const items = [...(view.statements ?? []), ...(view.topics ?? []), ...(view.dependencies ?? [])]
  const known = new Set([STATUS.accepted, STATUS.partiallyAccepted, STATUS.draft])
  for (const it of items) {
    if (!known.has(it.status)) {
      fail('P-02', it.id, `${it.id} in ${fileLabel} has no valid status, so a reader could not tell whether anyone has reviewed it.`)
      continue
    }
    const draft = it.status === STATUS.draft
    if (draft && (it.accepted || it.shared === true || it.awaitingReviewFrom)) {
      fail('P-03', it.id, `${it.id} is marked as a draft but also shows a reviewer or is marked shared. A draft must show neither.`)
    }
    if (it.status === STATUS.partiallyAccepted && (!Array.isArray(it.awaitingReviewFrom) || it.awaitingReviewFrom.length === 0 || it.awaitingReviewFrom.includes(tradition))) {
      fail('P-02', it.id, `${it.id} is partially-accepted in ${tradition} without a valid awaitingReviewFrom list.`)
    }
    if (it.graph !== 'base' && it.graph !== tradition) {
      fail('P-04', it.id, `${it.id} belongs to the ${it.graph} graph but appears in ${fileLabel}.`)
    }
    const authored = authoredById.get(it.id) ?? it
    if (isSecondaryLang && !it.untranslated) {
      const kind = kindOf(it)
      const sec = kind === 'statement' ? 'statements' : kind === 'topic' ? 'topics' : 'dependencies'
      const trEntry = overlay?.[sec]?.[it.id]
      if (draft && reviewerPresent && !draftSinceFor(trEntry, tradition)) {
        fail('P-05', it.id, `${it.id} is shown as a translated draft in ${fileLabel}, but ${tradition} (${viewLang}) has a reviewer and this translation was never published as a draft before.`)
      }
    } else if (draft && (isSecondaryLang ? enReviewerPresent : reviewerPresent) && !draftSinceFor(authored, tradition)) {
      fail('P-05', it.id, `${it.id} is shown as a draft in ${fileLabel}, but ${tradition} has a reviewer and this item was never published as a draft before. It should be left out until it is reviewed.`)
    }
  }
  const topicIds = new Set((view.topics ?? []).map((t) => t.id))
  for (const l of view.dependencies ?? []) {
    for (const end of [l.topicId, l.prerequisiteId]) {
      if (!topicIds.has(end)) {
        fail('P-09', l.id, `Link ${l.id} in the ${tradition} file points at ${end}, which is not in that file.`)
      }
    }
  }
  return fails
}

// P-07, P-08, and P-10, for all published files.
export function releaseCheck(views, data, { acceptedThroughAge = null } = {}) {
  const fails = []
  const traditions = traditionsOf(data)
  const slugMaps = subjectSlugMaps(data.subjects)
  const keyOf = (s) => slotKeyOf(s, slugMaps)
  const baseStmtsById = new Map(list(data.outline).filter((s) => s.graph === 'base').map((s) => [s.id, s]))
  const baseSlotsInData = new Set([...baseStmtsById.values()].map(keyOf))
  for (const [viewKey, view] of Object.entries(views)) {
    if (!view) continue
    const tradition = view.tradition ?? viewKey
    const stmtRepMap = buildReplacementMap(view.statements ?? [])
    const includedBaseSlots = new Set(view.statements.filter((s) => s.graph === 'base').map(keyOf))
    for (const replacedId of stmtRepMap.keys()) {
      const b = baseStmtsById.get(replacedId)
      if (b) includedBaseSlots.add(keyOf(b))
    }
    const have = new Set(
      view.statements
        .filter((s) => s.graph === 'base' || list(s.replaces).length > 0 || !baseSlotsInData.has(keyOf(s)) || includedBaseSlots.has(keyOf(s)))
        .map(keyOf),
    )
    for (const subject of data.subjects ?? []) {
      for (const domain of subject.domains ?? []) {
        if (!allowedStrandTraditions(subject, domain, traditions).includes(tradition)) continue
        for (const band of data.ageBands ?? []) {
          if (have.has(`${subject.slug ?? subject.name}|${domain.slug ?? domain.name}|${band.start}`)) continue
          fails.push({
            rule: 'P-07', tradition,
            id: `${subject.name}/${domain.name}/${band.start}-${band.end}`,
            message: `The ${viewKey} file has no statement for "${domain.name}" (${subject.name}) at ages ${band.start} to ${band.end}, and it is not marked as not taught.`,
          })
        }
      }
    }
    const topicRepMap = buildReplacementMap(view.topics ?? [])
    const topicIds = new Set(view.topics.map((t) => t.id))
    const pubTopicById = new Map(view.topics.map((t) => [t.id, t]))
    const depPairs = new Set(view.dependencies.map((l) => `${l.topicId}|${l.prerequisiteId}`))
    for (const link of data.dependencies ?? []) {
      if (link.strength !== 'hard') continue
      if (link.graph !== 'base' && link.graph !== tradition) continue
      const effTopicId = topicRepMap.get(link.topicId) ?? link.topicId
      const effPrereqId = topicRepMap.get(link.prerequisiteId) ?? link.prerequisiteId
      if (effTopicId === effPrereqId || !topicIds.has(effTopicId)) continue
      if (!depPairs.has(`${effTopicId}|${effPrereqId}`) || !topicIds.has(effPrereqId)) {
        fails.push({
          rule: 'P-08', tradition, id: link.id,
          message: `Topic ${effTopicId} is in the ${viewKey} file but a link it needs (${link.id}, standing on ${effPrereqId}) is not. Hold the topic back or get the link reviewed.`,
        })
      }
    }
    if (Number.isInteger(acceptedThroughAge) && acceptedThroughAge > 0) {
      for (const s of view.statements ?? []) {
        if (s.ageRangeStart <= acceptedThroughAge && s.status !== STATUS.accepted) {
          fails.push({
            rule: 'P-10', tradition, id: s.id,
            message: `Statement ${s.id} in ${viewKey} starts at age ${s.ageRangeStart} (<= ${acceptedThroughAge}) with status "${s.status}", but accepted slice gating requires "accepted".`,
          })
        }
      }
      for (const t of view.topics ?? []) {
        if (t.ageRangeStart <= acceptedThroughAge && t.status !== STATUS.accepted) {
          fails.push({
            rule: 'P-10', tradition, id: t.id,
            message: `Topic ${t.id} in ${viewKey} starts at age ${t.ageRangeStart} (<= ${acceptedThroughAge}) with status "${t.status}", but accepted slice gating requires "accepted".`,
          })
        }
      }
      for (const l of view.dependencies ?? []) {
        const ta = pubTopicById.get(l.topicId)
        const tb = pubTopicById.get(l.prerequisiteId)
        if (ta && tb && Math.max(ta.ageRangeStart, tb.ageRangeStart) <= acceptedThroughAge && l.status !== STATUS.accepted) {
          fails.push({
            rule: 'P-10', tradition, id: l.id,
            message: `Link ${l.id} in ${viewKey} connects slice topics (start age <= ${acceptedThroughAge}) with status "${l.status}", but accepted slice gating requires "accepted".`,
          })
        }
      }
    }
  }
  return fails
}

// Every published id in the views (union any prior released ids), sorted, for releases/ids.json.
// When called with `data` alone (no `views`), returns all authored ids sorted.
export function idsFor(data, views = null, priorIds = []) {
  if (views) {
    const ids = [...priorIds]
    for (const v of Object.values(views)) {
      for (const x of [...(v.statements ?? []), ...(v.topics ?? []), ...(v.dependencies ?? [])]) ids.push(x.id)
    }
    return [...new Set(ids)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
  }
  const ids = [...(data.outline ?? []), ...(data.topics ?? []), ...(data.dependencies ?? [])].map((x) => x.id)
  return [...new Set(ids)].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
}

// Counts and SHA-256 for each file (LF-normalized). files = { path: text }. Lists itself never.
export function manifestFor(files, { reviewers, traditions } = {}) {
  const trs = traditionsOf({ traditions })
  const out = {}
  for (const path of Object.keys(files).sort()) {
    if (path === 'data/manifest.json') continue
    const text = String(files[path]).replaceAll('\r\n', '\n')
    const entry = { bytes: Buffer.byteLength(text), sha256: createHash('sha256').update(text).digest('hex') }
    try {
      const parsed = JSON.parse(text)
      const counts = {}
      for (const [k, v] of Object.entries(parsed)) if (Array.isArray(v)) counts[k] = v.length
      if (Object.keys(counts).length) entry.counts = counts
    } catch { /* not JSON: no counts */ }
    out[path] = entry
  }
  return {
    hasReviewer: Object.fromEntries(trs.map((t) => [t, hasReviewer(reviewers, t)])),
    files: out,
  }
}

export const toText = (obj) => `${JSON.stringify(obj, null, 2)}\n`

// ---- files ----

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const BASE_DATA_FILES = ['age-bands', 'dependencies', 'outline', 'references', 'retired', 'reviewers', 'subjects', 'topics', 'works']

const readJson = (root, rel) => JSON.parse(readFileSync(join(root, rel), 'utf8'))

// Reads the authored files, cloning item arrays so pure callers cannot mutate `raw` by accident.
export function loadData(root = ROOT) {
  const outlineRaw = readJson(root, 'data/outline.json')
  const topicsRaw = readJson(root, 'data/topics.json')
  const dependenciesRaw = readJson(root, 'data/dependencies.json')
  const traditionsPath = join(root, 'data/traditions.json')
  const traditions = existsSync(traditionsPath) ? JSON.parse(readFileSync(traditionsPath, 'utf8')).traditions : null
  const languagesPath = join(root, 'data/languages.json')
  const languagesObj = existsSync(languagesPath) ? JSON.parse(readFileSync(languagesPath, 'utf8')) : null
  const crosswalksPath = join(root, 'data/crosswalks.json')
  const crosswalks = existsSync(crosswalksPath) ? JSON.parse(readFileSync(crosswalksPath, 'utf8')) : null
  const defaultLanguage = languagesObj?.defaultLanguage ?? 'en'
  const languages = languagesObj?.languages ?? [{ code: defaultLanguage, name: 'English', nativeName: 'English', dir: 'ltr', script: 'Latn', publish: true }]
  const translations = {}
  const trDir = join(root, 'data/translations')
  if (existsSync(trDir)) {
    for (const l of languages) {
      if (l.code === defaultLanguage) continue
      const p = join(trDir, `${l.code}.json`)
      if (existsSync(p)) translations[l.code] = JSON.parse(readFileSync(p, 'utf8'))
    }
  }
  return {
    raw: { outline: outlineRaw, topics: topicsRaw, dependencies: dependenciesRaw, translations: structuredClone(translations) },
    traditions: traditions ?? TRADITIONS.map((id) => ({ id, label: id })),
    languages,
    defaultLanguage,
    ...(crosswalks ? { crosswalks } : {}),
    translations: structuredClone(translations),
    outline: structuredClone(outlineRaw.statements),
    topics: structuredClone(topicsRaw.topics),
    dependencies: structuredClone(dependenciesRaw.dependencies),
    reviewers: readJson(root, 'data/reviewers.json').reviewers,
    references: readJson(root, 'data/references.json').references,
    retired: readJson(root, 'data/retired.json').retired,
    subjects: readJson(root, 'data/subjects.json').subjects,
    ageBands: readJson(root, 'data/age-bands.json').bands,
    version: readJson(root, 'package.json').version,
    language: defaultLanguage,
  }
}

const today = () => new Date().toISOString().slice(0, 10)

export function markTranslationDrafts(data, language, todayDate) {
  const overlay = data.translations?.[language]
  if (!overlay) return []
  const marked = []
  const traditions = traditionsOf(data)
  const ctx = { reviewers: data.reviewers, traditions, language }
  const sections = [
    ['statements', data.outline],
    ['topics', data.topics],
    ['dependencies', data.dependencies],
  ]
  for (const [sec, items] of sections) {
    const byId = new Map(list(items).map((x) => [x.id, x]))
    for (const [id, entry] of Object.entries(overlay[sec] ?? {})) {
      const canonical = byId.get(id)
      if (!canonical) continue
      let changed = false
      for (const t of traditions) {
        if (draftSinceFor(entry, t)) continue
        const r = translationStatusFor(canonical, entry, t, ctx)
        if (r.include && r.status === STATUS.draft) {
          const prev = entry.draftSince && typeof entry.draftSince === 'object' && !Array.isArray(entry.draftSince)
            ? entry.draftSince
            : {}
          entry.draftSince = { ...prev, [t]: todayDate }
          changed = true
        }
      }
      if (changed) marked.push(`${language}:${id}`)
    }
  }
  return marked
}

function writeAuthored(root, data) {
  writeFileSync(join(root, 'data/outline.json'), toText({ ...data.raw.outline, statements: data.outline }))
  writeFileSync(join(root, 'data/topics.json'), toText({ ...data.raw.topics, topics: data.topics }))
  writeFileSync(join(root, 'data/dependencies.json'), toText({ ...data.raw.dependencies, dependencies: data.dependencies }))
  for (const [lang, overlay] of Object.entries(data.translations ?? {})) {
    if (data.raw?.translations?.[lang] && toText(data.raw.translations[lang]) !== toText(overlay)) {
      writeFileSync(join(root, 'data/translations', `${lang}.json`), toText(overlay))
    }
  }
}

function publishedSecondaryLanguages(data) {
  const def = data.defaultLanguage ?? 'en'
  return list(data.languages).filter((l) => l.code !== def && l.publish === true).map((l) => l.code)
}

function extraAuthorityTargets(data) {
  const out = []
  for (const t of list(data?.traditions)) {
    if (!t || typeof t !== 'object') continue
    for (const auth of list(t.publishedAuthorities)) {
      if (auth && auth !== t.defaultAuthority) {
        out.push({ tradition: t.id, authority: auth, stem: `${t.id}-${auth}` })
      }
    }
  }
  return out
}

function allPublishedTargets(traditions, data) {
  return [
    ...traditions.map((t) => ({ tradition: t, authority: null, stem: t })),
    ...extraAuthorityTargets(data),
  ]
}

function buildAllTargetViews(data, opts = {}) {
  const targets = allPublishedTargets(traditionsOf(data), data)
  return Object.fromEntries(
    targets.map(({ tradition, authority, stem }) => [
      stem,
      buildView(data, tradition, { ...opts, ...(authority ? { authority } : {}) }),
    ]),
  )
}

function manifestFiles(root, traditions, data = null) {
  const files = {}
  const extraData = [
    ...(existsSync(join(root, 'data/traditions.json')) ? ['traditions'] : []),
    ...(existsSync(join(root, 'data/languages.json')) ? ['languages'] : []),
    ...(existsSync(join(root, 'data/crosswalks.json')) ? ['crosswalks'] : []),
  ]
  for (const n of [...extraData, ...BASE_DATA_FILES].sort()) {
    files[`data/${n}.json`] = readFileSync(join(root, `data/${n}.json`), 'utf8').replaceAll('\r\n', '\n')
  }
  const trDir = join(root, 'data/translations')
  if (existsSync(trDir)) {
    for (const l of list(data?.languages)) {
      if (l.code === (data?.defaultLanguage ?? 'en')) continue
      const p = join(trDir, `${l.code}.json`)
      if (existsSync(p)) files[`data/translations/${l.code}.json`] = readFileSync(p, 'utf8').replaceAll('\r\n', '\n')
    }
  }
  const targets = allPublishedTargets(traditions, data)
  for (const { stem } of targets) {
    const p = join(root, `published/${stem}.json`)
    if (existsSync(p)) files[`published/${stem}.json`] = readFileSync(p, 'utf8').replaceAll('\r\n', '\n')
    if (data?.crosswalks) {
      const cp = join(root, `published/${stem}-crosswalks.json`)
      if (existsSync(cp)) files[`published/${stem}-crosswalks.json`] = readFileSync(cp, 'utf8').replaceAll('\r\n', '\n')
    }
  }
  for (const lang of publishedSecondaryLanguages(data)) {
    for (const { stem } of targets) {
      const p = join(root, `published/${lang}/${stem}.json`)
      if (existsSync(p)) files[`published/${lang}/${stem}.json`] = readFileSync(p, 'utf8').replaceAll('\r\n', '\n')
    }
  }
  return files
}

export function build(root = ROOT, date = today(), { preview = false, language = null, authoritySpec = null } = {}) {
  const data = loadData(root)
  const traditions = traditionsOf(data)
  const defLang = data.defaultLanguage ?? 'en'
  if (preview && authoritySpec) {
    const [tr, auth] = authoritySpec.split(':')
    const v = buildView(data, tr, { today: date, preview: true, language: language ?? defLang, authority: auth })
    return { marked: [], views: { [`${tr}-${auth}`]: v }, preview: true, language: language ?? defLang }
  }
  if (preview) {
    const views = buildAllTargetViews(data, { today: date, preview: true, language: language ?? defLang })
    return { marked: [], views, preview: true, language: language ?? defLang }
  }
  if (language && language !== defLang) {
    const marked = markTranslationDrafts(data, language, date)
    if (marked.length) writeAuthored(root, data)
    const views = buildAllTargetViews(data, { today: date, language })
    mkdirSync(join(root, 'published', language), { recursive: true })
    for (const [stem, v] of Object.entries(views)) writeFileSync(join(root, `published/${language}/${stem}.json`), toText(v))
    const secCwViews = data.crosswalks ? buildCrosswalkViews(data, views) : {}
    writeEducatorFiles(root, views, secCwViews, data.ageBands, { language })
    writeFileSync(join(root, 'data/manifest.json'), toText(manifestFor(manifestFiles(root, traditions, data), data)))
    return { marked, views, preview: false, language }
  }
  const marked = markDrafts(data, date)
  for (const secLang of publishedSecondaryLanguages(data)) {
    marked.push(...markTranslationDrafts(data, secLang, date))
  }
  if (marked.length) writeAuthored(root, data)
  const views = buildAllTargetViews(data, { today: date })
  mkdirSync(join(root, 'published'), { recursive: true })
  for (const [stem, v] of Object.entries(views)) writeFileSync(join(root, `published/${stem}.json`), toText(v))
  const cwViews = data.crosswalks ? buildCrosswalkViews(data, views) : {}
  if (data.crosswalks) {
    for (const [stem, cwv] of Object.entries(cwViews)) writeFileSync(join(root, `published/${stem}-crosswalks.json`), toText(cwv))
  }
  writeEducatorFiles(root, views, cwViews, data.ageBands)
  for (const secLang of publishedSecondaryLanguages(data)) {
    const secViews = buildAllTargetViews(data, { today: date, language: secLang })
    mkdirSync(join(root, 'published', secLang), { recursive: true })
    for (const [stem, v] of Object.entries(secViews)) writeFileSync(join(root, `published/${secLang}/${stem}.json`), toText(v))
    const secCwViews = data.crosswalks ? buildCrosswalkViews(data, secViews) : {}
    writeEducatorFiles(root, secViews, secCwViews, data.ageBands, { language: secLang })
  }
  writeFileSync(join(root, 'data/manifest.json'), toText(manifestFor(manifestFiles(root, traditions, data), data)))
  return { marked, views, preview: false, language: defLang }
}

const safeParse = (text) => { try { return JSON.parse(text) } catch { return null } }

// P-01 to P-06 and P-09 against the files on disk. Returns failures.
export function check(root = ROOT, date = today()) {
  const data = loadData(root)
  const traditions = traditionsOf(data)
  const targets = allPublishedTargets(traditions, data)
  const pubSchemaPath = join(root, 'schema/published.schema.json')
  const publishedSchema = existsSync(pubSchemaPath) ? JSON.parse(readFileSync(pubSchemaPath, 'utf8')) : null
  const pubCwSchemaPath = join(root, 'schema/published-crosswalks.schema.json')
  const publishedCwSchema = existsSync(pubCwSchemaPath) ? JSON.parse(readFileSync(pubCwSchemaPath, 'utf8')) : null
  const manifestSchemaPath = join(root, 'schema/manifest.schema.json')
  const manifestSchema = existsSync(manifestSchemaPath) ? JSON.parse(readFileSync(manifestSchemaPath, 'utf8')) : null
  const fails = []
  const clone = structuredClone(data)
  const marked = markDrafts(clone, date)
  for (const it of marked) {
    fails.push({ rule: 'P-01', id: it.id, message: `${it.id} would be published as a draft for the first time. Run "node scripts/publish.mjs build" to record it.` })
  }
  for (const secLang of publishedSecondaryLanguages(data)) {
    for (const trId of markTranslationDrafts(clone, secLang, date)) {
      fails.push({ rule: 'P-01', id: trId, message: `${trId} would be published as a translated draft for the first time. Run "node scripts/publish.mjs build" to record it.` })
    }
  }
  const views = buildAllTargetViews(data, { today: date })
  for (const { tradition, stem } of targets) {
    const p = join(root, `published/${stem}.json`)
    const onDisk = existsSync(p) ? readFileSync(p, 'utf8').replaceAll('\r\n', '\n') : null
    if (onDisk !== toText(views[stem])) {
      fails.push({ rule: 'P-01', id: `published/${stem}.json`, message: `published/${stem}.json does not match the authored data. Run "node scripts/publish.mjs build" and commit the result. Never edit published files by hand.` })
    }
    const onDiskView = onDisk ? safeParse(onDisk) : null
    if (onDiskView) fails.push(...checkPublished(onDiskView, data, tradition, publishedSchema))
  }
  const cwViews = data.crosswalks ? buildCrosswalkViews(data, views) : {}
  if (data.crosswalks) {
    for (const { stem } of targets) {
      const rel = `published/${stem}-crosswalks.json`
      const cp = join(root, rel)
      const onDiskCw = existsSync(cp) ? readFileSync(cp, 'utf8').replaceAll('\r\n', '\n') : null
      if (onDiskCw !== toText(cwViews[stem])) {
        fails.push({ rule: 'P-01', id: rel, message: `${rel} does not match the authored crosswalk data. Run "node scripts/publish.mjs build".` })
      }
      const parsedCw = onDiskCw ? safeParse(onDiskCw) : null
      if (parsedCw && publishedCwSchema) {
        for (const err of checkSchema(parsedCw, publishedCwSchema)) {
          fails.push({ rule: 'P-02', id: rel, message: `${rel} does not match published-crosswalks.schema.json: ${err}.` })
        }
      }
    }
  }
  if (data.crosswalks || existsSync(join(root, 'published/guides')) || existsSync(join(root, 'published/exports'))) {
    fails.push(...checkEducatorFiles(root, views, cwViews, data.ageBands))
  }
  for (const secLang of publishedSecondaryLanguages(data)) {
    const secViews = buildAllTargetViews(data, { today: date, language: secLang })
    for (const { tradition, stem } of targets) {
      const rel = `published/${secLang}/${stem}.json`
      const p = join(root, rel)
      const onDisk = existsSync(p) ? readFileSync(p, 'utf8').replaceAll('\r\n', '\n') : null
      if (onDisk !== toText(secViews[stem])) {
        fails.push({ rule: 'P-01', id: rel, message: `${rel} does not match the authored data. Run "node scripts/publish.mjs build".` })
      }
      const onDiskView = onDisk ? safeParse(onDisk) : null
      if (onDiskView) fails.push(...checkPublished(onDiskView, data, tradition, publishedSchema))
    }
    const secCwViews = data.crosswalks ? buildCrosswalkViews(data, secViews) : {}
    fails.push(...checkEducatorFiles(root, secViews, secCwViews, data.ageBands, { language: secLang }))
  }
  const mpath = join(root, 'data/manifest.json')
  const expected = toText(manifestFor(manifestFiles(root, traditions, data), data))
  const onDiskManifest = existsSync(mpath) ? readFileSync(mpath, 'utf8').replaceAll('\r\n', '\n') : null
  if (onDiskManifest !== expected) {
    fails.push({ rule: 'P-06', id: 'data/manifest.json', message: 'data/manifest.json does not match the files it describes. Run "node scripts/publish.mjs build".' })
  } else if (manifestSchema) {
    const parsedManifest = safeParse(onDiskManifest)
    for (const err of parsedManifest ? checkSchema(parsedManifest, manifestSchema) : ['invalid JSON']) {
      fails.push({ rule: 'P-06', id: 'data/manifest.json', message: `data/manifest.json failed schema validation: ${err}.` })
    }
  }
  return { fails, views, data }
}

function report(fails) {
  for (const f of fails) console.error(`${f.rule}  ${f.id}  ${f.message}`)
}

function checkCitationVersion(root, expectedVersion) {
  const cffPath = join(root, 'CITATION.cff')
  if (!existsSync(cffPath)) return null
  const text = readFileSync(cffPath, 'utf8')
  const m = /^version:\s*(\S+)\s*$/m.exec(text)
  const cffVer = m ? m[1].replace(/^["']|["']$/g, '') : null
  if (cffVer && cffVer !== expectedVersion) {
    return {
      rule: 'P-01',
      id: 'CITATION.cff',
      message: `CITATION.cff states version ${cffVer}, which does not match version ${expectedVersion}.`,
    }
  }
  return null
}

function cli(argv, root = ROOT) {
  const [cmd, ...rest] = argv
  if (cmd === 'seed-drafts') {
    const minIdx = rest.indexOf('--min-age')
    const minAge = minIdx >= 0 ? Number(rest[minIdx + 1]) : null
    if (minIdx < 0 || !Number.isInteger(minAge) || minAge < 0) {
      console.error('usage: node scripts/publish.mjs seed-drafts --min-age <int> [--date YYYY-MM-DD] [--dry-run]')
      return 2
    }
    const dateIdx = rest.indexOf('--date')
    const dateVal = dateIdx >= 0 ? rest[dateIdx + 1] : today()
    if (!dateVal || !/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
      console.error('--date requires YYYY-MM-DD')
      return 2
    }
    const dryRun = rest.includes('--dry-run')
    const unknown = rest.find(
      (a, i) =>
        a.startsWith('--') &&
        a !== '--min-age' &&
        a !== '--date' &&
        a !== '--dry-run' &&
        i !== minIdx + 1 &&
        i !== dateIdx + 1,
    )
    if (unknown) { console.error(`unknown option: ${unknown}`); return 2 }
    const data = loadData(root)
    const seeded = seedDrafts(data, { minAge, date: dateVal })
    if (dryRun) {
      console.log(`Dry run: ${seeded.length} unreviewed item(s) with projected start age >= ${minAge} would be stamped draftSince=${dateVal}.`)
      return 0
    }
    if (seeded.length) writeAuthored(root, data)
    console.log(`Seeded draftSince=${dateVal} on ${seeded.length} unreviewed item(s) with projected start age >= ${minAge}.`)
    return 0
  }
  if (cmd === 'build') {
    const langIdx = rest.indexOf('--lang')
    const language = langIdx >= 0 ? rest[langIdx + 1] : null
    if (langIdx >= 0 && (!language || language.startsWith('-'))) {
      console.error('--lang requires a language code, for example: --lang ar')
      return 2
    }
    const authIdx = rest.indexOf('--authority')
    const authoritySpec = authIdx >= 0 ? rest[authIdx + 1] : null
    if (authIdx >= 0 && (!authoritySpec || !/^[a-z0-9-]+:[a-z0-9-]+$/.test(authoritySpec))) {
      console.error('--authority requires <tradition>:<authority>, for example: --authority sunni:shafii')
      return 2
    }
    const unknown = rest.find(
      (a, i) => a.startsWith('--') && a !== '--preview' && a !== '--lang' && a !== '--authority' && i !== langIdx + 1 && i !== authIdx + 1,
    )
    if (unknown) { console.error(`unknown option: ${unknown}`); return 2 }
    const preview = rest.includes('--preview')
    const { marked, views, language: builtLang } = build(root, today(), { preview, language, authoritySpec })
    if (preview) {
      const summary = Object.entries(views).map(([t, v]) => {
        const all = [...v.statements, ...v.topics, ...v.dependencies]
        const fallbackCount = all.filter((x) => x.untranslated === true).length
        const fbNote = fallbackCount > 0 ? ` (${all.length - fallbackCount} translated, ${fallbackCount} fallback)` : ''
        return `${t} [${builtLang}]: ${v.statements.length} statements, ${v.topics.length} topics, ${v.dependencies.length} links${fbNote}`
      }).join('; ')
      console.log(`Preview (unreviewed items included in memory, nothing written): ${summary}.`)
      return 0
    }
    const prefix = language && language !== 'en' ? `published/${language}` : 'published'
    const trList = Object.keys(views).map((t) => `${prefix}/${t}.json`).join(', ')
    console.log(`Wrote ${trList} and data/manifest.json. ${marked.length} item(s) newly marked as drafts.`)
    return 0
  }
  if (cmd === 'check' || cmd === 'release-check') {
    const { fails, views, data } = check(root)
    const cffProblem = checkCitationVersion(root, data.version)
    if (cffProblem) fails.push(cffProblem)
    if (cmd === 'release-check') {
      const sliceIdx = rest.indexOf('--accepted-through-age')
      const acceptedThroughAge = sliceIdx >= 0 ? Number(rest[sliceIdx + 1]) : 7
      if (!Number.isInteger(acceptedThroughAge) || acceptedThroughAge < 0) {
        console.error('--accepted-through-age requires a non-negative integer, for example: --accepted-through-age 7')
        return 2
      }
      const validated = validateAll(loadValidatedData(root))
      fails.push(...validated.failures)
      const release = releaseCheck(views, data, { acceptedThroughAge })
      fails.push(...release)
      const cutAt = rest.indexOf('--cut')
      const version = cutAt >= 0 ? rest[cutAt + 1] : null
      if (cutAt >= 0 && (!version || version.startsWith('-'))) {
        console.error('--cut needs a SemVer version, for example: --cut 0.1.0')
        return 2
      }
      if (version && version !== data.version) {
        fails.push({ rule: 'P-01', id: 'package.json', message: `package.json version "${data.version}" does not match --cut "${version}".` })
      }
      for (const t of new Set(release.filter((f) => f.rule === 'P-07').map((f) => f.tradition))) {
        console.error(`The ${t} file is not complete (${t} fails P-07).`)
      }
      report(fails)
      if (version && fails.length === 0) {
        const priorPath = join(root, 'releases/ids.json')
        const priorRaw = existsSync(priorPath) ? safeParse(readFileSync(priorPath, 'utf8')) : null
        const priorIds = Array.isArray(priorRaw) ? priorRaw : list(priorRaw?.ids)
        mkdirSync(join(root, 'releases'), { recursive: true })
        writeFileSync(join(root, 'releases/ids.json'), toText({ version, ids: idsFor(data, views, priorIds) }))
        console.log(`Wrote releases/ids.json for ${version}.`)
      } else if (version) {
        console.error('Nothing was cut, because the checks above failed.')
      }
      if (fails.length === 0) console.log(`${cmd}: all checks passed.`)
      return fails.length ? 1 : 0
    }
    report(fails)
    if (fails.length === 0) console.log(`${cmd}: all checks passed.`)
    return fails.length ? 1 : 0
  }
  console.error('usage: node scripts/publish.mjs build [--preview] | seed-drafts --min-age <int> | check | release-check [--cut <version>] [--accepted-through-age <int>]')
  return 2
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exit(cli(process.argv.slice(2)))
}
