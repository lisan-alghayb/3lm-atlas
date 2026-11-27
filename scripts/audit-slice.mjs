#!/usr/bin/env node
// audit-slice.mjs: inventories the review slice (default: maxStartAge = 7) for
// classical source locator checks (FR-003), single-voice / ordering warnings (FR-004),
// and per-tradition human scholar review progress.
//   node scripts/audit-slice.mjs [--max-start-age 7] [--json]
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { kindOf, reviewIsCurrent } from './hash.mjs'
import { loadData, traditionsOf, validateAll } from './validate.mjs'

const list = (x) => (Array.isArray(x) ? x : [])

export function selectReviewSlice(data, maxStartAge = 7) {
  const statements = list(data.outline?.statements ?? data.outline).filter((s) => s.ageRangeStart <= maxStartAge)
  const rawTopics = list(data.topics?.topics ?? data.topics)
  const rawLinks = list(data.dependencies?.dependencies ?? data.dependencies)
  const topicById = new Map(rawTopics.map((t) => [t.id, t]))

  const selectedTopicIds = new Set()
  for (const t of rawTopics) {
    const inSlice =
      t.ageRangeStart <= maxStartAge ||
      Object.values(t.agesByTradition ?? {}).some((sp) => sp && sp.start <= maxStartAge)
    if (inSlice) selectedTopicIds.add(t.id)
  }

  // Include any transitive hard prerequisites required by slice topics so P-08 stays whole.
  let added = true
  while (added) {
    added = false
    for (const l of rawLinks) {
      if (l.strength !== 'hard') continue
      if (selectedTopicIds.has(l.topicId) && topicById.has(l.prerequisiteId) && !selectedTopicIds.has(l.prerequisiteId)) {
        selectedTopicIds.add(l.prerequisiteId)
        added = true
      }
    }
  }

  const topics = rawTopics.filter((t) => selectedTopicIds.has(t.id))
  const links = rawLinks.filter((l) => selectedTopicIds.has(l.topicId) && selectedTopicIds.has(l.prerequisiteId))
  return {
    maxStartAge,
    statementIds: new Set(statements.map((s) => s.id)),
    topicIds: selectedTopicIds,
    linkIds: new Set(links.map((l) => l.id)),
    statements,
    topics,
    links,
  }
}

function reviewStateFor(item, tradition) {
  const rec = item.reviews?.[tradition]
  if (!rec) return 'awaiting'
  if (!reviewIsCurrent(item, rec, kindOf(item))) return 'stale'
  return rec.status
}

export function auditSlice(data, { maxStartAge = 7 } = {}) {
  const slice = selectReviewSlice(data, maxStartAge)
  const allSliceIds = new Set([...slice.statementIds, ...slice.topicIds, ...slice.linkIds])
  const report = validateAll(data)
  const traditions = traditionsOf(data)

  const claimBearingTopics = slice.topics
    .filter((t) => list(t.claims).length > 0)
    .map((t) => ({
      id: t.id,
      graph: t.graph,
      subject: t.subject,
      domain: t.domain,
      name: t.name,
      claimCount: list(t.claims).length,
      works: [...new Set(list(t.claims).map((c) => c.source?.work).filter(Boolean))],
      claims: list(t.claims).map((c) => ({
        work: c.source?.work ?? null,
        locator: c.source?.locator ?? null,
        grade: c.grade ?? null,
        refs: list(c.refs),
      })),
    }))

  const warnings = report.warnings.filter((w) => allSliceIds.has(w.id))
  const failures = report.failures.filter((f) => allSliceIds.has(f.id))

  const reviewProgress = {}
  for (const tr of traditions) {
    const counts = { accepted: 0, awaiting: 0, objected: 0, withdrawn: 0, stale: 0 }
    for (const item of [...slice.statements, ...slice.topics, ...slice.links]) {
      if (item.graph !== 'base' && item.graph !== tr) continue
      const st = reviewStateFor(item, tr)
      counts[st] = (counts[st] ?? 0) + 1
    }
    reviewProgress[tr] = counts
  }

  return {
    maxStartAge,
    counts: {
      statements: slice.statements.length,
      topics: slice.topics.length,
      links: slice.links.length,
      totalItems: allSliceIds.size,
      claimBearingTopics: claimBearingTopics.length,
      totalClaims: claimBearingTopics.reduce((n, t) => n + t.claimCount, 0),
      failures: failures.length,
      warnings: warnings.length,
    },
    warningsByRule: warnings.reduce((acc, w) => ((acc[w.rule] = (acc[w.rule] ?? 0) + 1), acc), {}),
    reviewProgress,
    failures,
    warnings,
    claimBearingTopics,
  }
}

function main(argv = process.argv.slice(2)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const ageIdx = argv.indexOf('--max-start-age')
  const maxStartAge = ageIdx >= 0 ? Number(argv[ageIdx + 1]) : 7
  if (!Number.isInteger(maxStartAge) || maxStartAge < 0) {
    console.error('usage: node scripts/audit-slice.mjs [--max-start-age <int>] [--json]')
    process.exit(2)
  }
  const asJson = argv.includes('--json')
  const unknown = argv.find(
    (a, i) => a.startsWith('--') && a !== '--max-start-age' && a !== '--json' && i !== ageIdx + 1,
  )
  if (unknown) {
    console.error(`unknown option: ${unknown}. usage: node scripts/audit-slice.mjs [--max-start-age <int>] [--json]`)
    process.exit(2)
  }
  const data = loadData(root)
  const result = auditSlice(data, { maxStartAge })
  if (asJson) {
    console.log(JSON.stringify(result, null, 2))
  } else {
    const c = result.counts
    console.log(`Slice audit (start age <= ${maxStartAge}): ${c.totalItems} items (${c.statements} statements, ${c.topics} topics, ${c.links} links)`)
    console.log(`Classical claims to verify: ${c.totalClaims} claims across ${c.claimBearingTopics} topics`)
    console.log(`Validator status in slice: ${c.failures} failures, ${c.warnings} warnings (${JSON.stringify(result.warningsByRule)})`)
    for (const [tr, prog] of Object.entries(result.reviewProgress)) {
      console.log(`Review progress [${tr}]: ${JSON.stringify(prog)}`)
    }
  }
  process.exit(result.counts.failures > 0 ? 1 : 0)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main()
