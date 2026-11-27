// Tests for the release-only rules: P-07 (complete outline), P-08 (needed
// links), P-10 (accepted slice gate), seedDrafts, and the ids file written by a cut.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build, buildViews, check, releaseCheck, idsFor, seedDrafts } from './publish.mjs'
import { applyDecisions } from './review-apply.mjs'
import { exportReleaseBundle } from './export-release-bundle.mjs'
import { hashOf } from './hash.mjs'

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const subjects = [{ name: 'Arabic', domains: [{ name: 'Vocabulary', home: 'base' }, { name: 'Reading', home: 'base' }] }]
const ageBands = [{ start: 6, end: 7 }, { start: 8, end: 9 }]

const statement = (id, domain, start, over = {}) => ({
  id, subject: 'Arabic', domain, ageRangeStart: start, ageRangeEnd: start === 6 ? 7 : 9, graph: 'base',
  summary: 'x', notTaught: false, ...over,
})
// No reviewers anywhere, so every base item shows as a draft in both files.
const dataOf = (over = {}) => ({
  outline: [], topics: [], dependencies: [], reviewers: [], references: [], version: '0.1.0',
  subjects, ageBands, ...over,
})
const full = () => [
  statement('bo_aaaaaaaaa1', 'Vocabulary', 6),
  statement('bo_aaaaaaaaa2', 'Vocabulary', 8),
  statement('bo_aaaaaaaaa3', 'Reading', 6),
  statement('bo_aaaaaaaaa4', 'Reading', 8, { summary: null, notTaught: true }),
]

test('P-07 passes when every strand and band has a statement or a notTaught one', () => {
  const data = dataOf({ outline: full() })
  const fails = releaseCheck(buildViews(data, { today: '2026-03-01' }), data)
  assert.deepEqual(fails, [])
})

test('P-07 names the missing strand and band, for each file', () => {
  const data = dataOf({ outline: full().slice(0, 3) })
  const fails = releaseCheck(buildViews(data, { today: '2026-03-01' }), data)
  assert.equal(fails.length, 2)
  for (const f of fails) {
    assert.equal(f.rule, 'P-07')
    assert.match(f.message, /Reading/)
    assert.match(f.message, /Arabic/)
    assert.match(f.message, /ages 8 to 9/)
  }
  assert.deepEqual(fails.map((f) => f.tradition).sort(), ['shia', 'sunni'])
})

test('P-07 counts only statements that are in that file', () => {
  const outline = full()
  outline[0] = { ...outline[0], graph: 'shia' }
  const data = dataOf({ outline })
  const fails = releaseCheck(buildViews(data, { today: '2026-03-01' }), data)
  assert.deepEqual(fails.map((f) => f.tradition), ['sunni'])
})

const topic = (id) => ({
  id, type: 'CONCEPTUAL', subject: 'Arabic', domain: 'Vocabulary', name: id, description: 'd',
  evidence: ['a', 'b', 'c'], assessmentPrompt: 'q', ageRangeStart: 6, ageRangeEnd: 7, graph: 'base',
})
const link = (id, from, to, strength) => ({ id, topicId: from, prerequisiteId: to, graph: 'base', strength, reason: 'r' })

test('P-08 fails when a published topic has a hard link that is not published', () => {
  const data = dataOf({
    outline: full(),
    topics: [topic('bt_aaaaaaaaaa')],
    // The prerequisite topic is not in the data at all, so the link cannot be published.
    dependencies: [link('bl_aaaaaaaaaa', 'bt_aaaaaaaaaa', 'bt_bbbbbbbbbb', 'hard')],
  })
  const fails = releaseCheck(buildViews(data, { today: '2026-03-01' }), data)
  const p08 = fails.filter((f) => f.rule === 'P-08')
  assert.equal(p08.length, 2)
  assert.equal(p08[0].id, 'bl_aaaaaaaaaa')
  assert.match(p08[0].message, /bt_aaaaaaaaaa/)
})

test('P-08 passes for a missing soft link', () => {
  const data = dataOf({
    outline: full(),
    topics: [topic('bt_aaaaaaaaaa')],
    dependencies: [link('bl_aaaaaaaaaa', 'bt_aaaaaaaaaa', 'bt_bbbbbbbbbb', 'soft')],
  })
  assert.deepEqual(releaseCheck(buildViews(data, { today: '2026-03-01' }), data), [])
})

test('P-08 passes when the hard link and its topics are all published', () => {
  const data = dataOf({
    outline: full(),
    topics: [topic('bt_aaaaaaaaaa'), topic('bt_bbbbbbbbbb')],
    dependencies: [link('bl_aaaaaaaaaa', 'bt_aaaaaaaaaa', 'bt_bbbbbbbbbb', 'hard')],
  })
  assert.deepEqual(releaseCheck(buildViews(data, { today: '2026-03-01' }), data), [])
})

test('ids file content: every id in the data, sorted, no repeats', () => {
  const data = dataOf({
    outline: [statement('bo_zzzzzzzzzz', 'Vocabulary', 6), statement('bo_aaaaaaaaaa', 'Vocabulary', 8)],
    topics: [topic('bt_mmmmmmmmmm')],
    dependencies: [link('bl_kkkkkkkkkk', 'bt_mmmmmmmmmm', 'bt_mmmmmmmmmm', 'soft')],
  })
  assert.deepEqual(idsFor(data), ['bl_kkkkkkkkkk', 'bo_aaaaaaaaaa', 'bo_zzzzzzzzzz', 'bt_mmmmmmmmmm'])
})

const acceptBoth = (item) => {
  const h = hashOf(item)
  return {
    ...item,
    reviews: {
      sunni: { status: 'accepted', by: 'Sunni reviewer', on: '2026-11-25', checks: ['teaching'], hash: h },
      shia: { status: 'accepted', by: 'Shia reviewer', on: '2026-11-25', checks: ['teaching'], hash: h },
    },
  }
}

const reviewersBoth = [
  { name: 'Sunni reviewer', traditions: ['sunni'], since: '2026-11-20' },
  { name: 'Shia reviewer', traditions: ['shia'], since: '2026-11-20' },
]

test('seedDrafts stamps draftSince only on unreviewed items at or above minAge', () => {
  const s6 = statement('bo_aaaaaaaaa1', 'Vocabulary', 6)
  const s8 = statement('bo_aaaaaaaaa2', 'Vocabulary', 8)
  const t6 = topic('bt_aaaaaaaaa1')
  const t8 = { ...topic('bt_aaaaaaaaa2'), ageRangeStart: 8, ageRangeEnd: 9 }
  const l68 = link('bl_aaaaaaaaa1', 'bt_aaaaaaaaa2', 'bt_aaaaaaaaa1', 'soft')
  const data = dataOf({
    reviewers: reviewersBoth,
    outline: [s6, s8],
    topics: [t6, t8],
    dependencies: [l68],
  })
  const seeded = seedDrafts(data, { minAge: 8, date: '2026-11-25' })
  assert.deepEqual(seeded.map((x) => x.id).sort(), ['bl_aaaaaaaaa1', 'bo_aaaaaaaaa2', 'bt_aaaaaaaaa2'])
  assert.equal(s6.draftSince, undefined)
  assert.equal(t6.draftSince, undefined)
  assert.deepEqual(s8.draftSince, { sunni: '2026-11-25', shia: '2026-11-25' })
  assert.deepEqual(t8.draftSince, { sunni: '2026-11-25', shia: '2026-11-25' })
})

test('P-10 passes when 6-7 items are accepted, 8-12 are draft, and objected/stale 6-7 topics withhold cleanly', () => {
  const outline = full().map((s) => (s.ageRangeStart <= 7 ? acceptBoth(s) : s))
  const tAccepted = acceptBoth(topic('bt_aaaaaaaaa1'))
  const tPrereq = acceptBoth(topic('bt_aaaaaaaaa2'))
  const lAccepted = acceptBoth(link('bl_aaaaaaaaa1', 'bt_aaaaaaaaa1', 'bt_aaaaaaaaa2', 'hard'))
  // Re-worded (stale hash) 6-7 topic and its soft link should withhold cleanly without failing P-10.
  const tStaleRaw = topic('bt_ssssssssss')
  const tStale = { ...acceptBoth(tStaleRaw), description: 'updated wording after review' }
  const lToStale = acceptBoth(link('bl_ssssssssss', 'bt_ssssssssss', 'bt_aaaaaaaaa1', 'soft'))
  const t8Draft = { ...topic('bt_dddddddddd'), ageRangeStart: 8, ageRangeEnd: 9 }

  const data = dataOf({
    reviewers: reviewersBoth,
    outline,
    topics: [tAccepted, tPrereq, tStale, t8Draft],
    dependencies: [lAccepted, lToStale],
  })
  seedDrafts(data, { minAge: 8, date: '2026-11-25' })
  const views = buildViews(data, { today: '2026-11-25' })
  assert.equal(views.sunni.topics.some((t) => t.id === 'bt_ssssssssss'), false)
  assert.equal(views.sunni.topics.find((t) => t.id === 'bt_dddddddddd')?.status, 'draft, not yet reviewed')
  assert.deepEqual(releaseCheck(views, data, { acceptedThroughAge: 7 }), [])
})

test('P-10 fails if a 6-7 item appears as draft or partially-accepted', () => {
  const s6PartialRaw = statement('bo_aaaaaaaaa1', 'Vocabulary', 6)
  const s6Partial = {
    ...s6PartialRaw,
    reviews: {
      sunni: { status: 'accepted', by: 'Sunni reviewer', on: '2026-11-25', checks: ['teaching'], hash: hashOf(s6PartialRaw) },
    },
  }
  const restOutline = full().slice(1).map((s) => (s.ageRangeStart <= 7 ? acceptBoth(s) : s))
  const data = dataOf({
    reviewers: reviewersBoth,
    outline: [s6Partial, ...restOutline],
  })
  seedDrafts(data, { minAge: 8, date: '2026-11-25' })
  // Force draftSince on shia for s6Partial so P-07 passes while P-10 catches both partially-accepted (sunni) and draft (shia).
  data.outline[0].draftSince = { shia: '2026-11-25' }
  const views = buildViews(data, { today: '2026-11-25' })
  const fails = releaseCheck(views, data, { acceptedThroughAge: 7 })
  assert.ok(fails.some((f) => f.rule === 'P-10' && f.tradition === 'sunni' && f.id === 'bo_aaaaaaaaa1'))
  assert.ok(fails.some((f) => f.rule === 'P-10' && f.tradition === 'shia' && f.id === 'bo_aaaaaaaaa1'))
})

test('end-to-end v0.1.0 cut simulation on isolated clone passes P-01..P-10, X-01..X-05, educator build, and bundle hygiene', async () => {
  const tmp = mkdtempSync(join(tmpdir(), '3lm-v010-cut-'))
  try {
    for (const rel of ['data', 'schema', 'docs', '.github', 'releases']) {
      if (existsSync(join(REPO_ROOT, rel))) cpSync(join(REPO_ROOT, rel), join(tmp, rel), { recursive: true })
    }
    for (const f of ['README.md', 'CHARTER.md', 'GOVERNANCE.md', 'COMMERCIAL.md', 'TRADEMARKS.md', 'LICENSE', 'LICENSE-CODE', 'LICENSE-CONTENT', 'NOTICE', 'CLA.md', 'CODE_OF_CONDUCT.md', 'SECURITY.md', 'SOURCES.md', 'CONTRIBUTING.md', 'CITATION.cff', 'package.json']) {
      if (existsSync(join(REPO_ROOT, f))) cpSync(join(REPO_ROOT, f), join(tmp, f))
    }

    // Bump version to 0.1.0 in isolated clone
    const pkg = JSON.parse(readFileSync(join(tmp, 'package.json'), 'utf8'))
    pkg.version = '0.1.0'
    writeFileSync(join(tmp, 'package.json'), `${JSON.stringify(pkg, null, 2)}\n`)
    const cff = readFileSync(join(tmp, 'CITATION.cff'), 'utf8').replace(/^version:\s*\S+$/m, 'version: 0.1.0')
    writeFileSync(join(tmp, 'CITATION.cff'), cff)

    // Simulate human reviewer decisions for the exported 6-7 slice in the isolated clone only
    const exported = JSON.parse(readFileSync(join(REPO_ROOT, 'review/taxonomy-content.json'), 'utf8'))
    const decisions = []
    for (const item of exported.items) {
      for (const tr of item.awaiting) {
        decisions.push({
          id: item.id,
          kind: item.kind,
          tradition: tr,
          decision: 'accept',
          by: tr === 'sunni' ? 'Sunni reviewer' : 'Shia reviewer',
          on: '2026-11-25',
          checks: ['teaching', 'placement', 'sources', 'order'],
          hash: item.hash,
        })
      }
    }
    const { loadData: loadValidated, validateAll } = await import('./validate.mjs')
    const applied = applyDecisions(loadValidated(tmp), decisions)
    assert.equal(applied.skipped.length, 0)
    writeFileSync(join(tmp, 'data/outline.json'), `${JSON.stringify(applied.data.outline, null, 2)}\n`)
    writeFileSync(join(tmp, 'data/topics.json'), `${JSON.stringify(applied.data.topics, null, 2)}\n`)
    writeFileSync(join(tmp, 'data/dependencies.json'), `${JSON.stringify(applied.data.dependencies, null, 2)}\n`)

    build(tmp, '2026-11-25')
    const chk = check(tmp, '2026-11-25')
    assert.deepEqual(chk.fails, [])
    assert.deepEqual(validateAll(loadValidated(tmp)).failures, [])
    assert.deepEqual(releaseCheck(chk.views, chk.data, { acceptedThroughAge: 7 }), [])

    const bundleOut = join(tmp, 'dist/public-release')
    const bundleRes = exportReleaseBundle(tmp, bundleOut)
    assert.deepEqual(bundleRes.problems, [])
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})
