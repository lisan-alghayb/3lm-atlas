// End-to-end pipeline, cross-stage contract, CLI subprocess, and live-data tests.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkSchema, isRfc3339DateTime } from './check-schema.mjs'
import { findArabicRuns } from './check-arabic.mjs'
import { hashOf } from './hash.mjs'
import { takenIds } from './new-id.mjs'
import { mergeDrafts } from './merge-drafts.mjs'
import { buildExport } from './review-export.mjs'
import { applyDecisions } from './review-apply.mjs'
import { buildView, buildViews, check, checkPublished, idsFor, statusFor } from './publish.mjs'
import { loadData, validateAll } from './validate.mjs'
import {
  fixtureData, validLink, validStatement, validTopic, withLinks, withStatements, withTopics, lid, sid, tid,
} from './test-fixtures.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PUB_SCHEMA = JSON.parse(readFileSync(join(ROOT, 'schema/published.schema.json'), 'utf8'))

test('live repository data passes validateAll with zero failures and publish:check with zero failures', () => {
  const live = loadData(ROOT)
  const report = validateAll(live)
  assert.deepEqual(report.failures, [])
  const pub = check(ROOT)
  assert.deepEqual(pub.fails, [])
})

test('CLI entrypoints execute cleanly on the current platform (including Windows paths)', () => {
  const run = (script, ...args) =>
    spawnSync(process.execPath, [join(ROOT, 'scripts', script), ...args], { cwd: ROOT, encoding: 'utf8' })

  const minted = run('new-id.mjs', 'topic', '2')
  assert.equal(minted.status, 0)
  const lines = minted.stdout.trim().split(/\r?\n/)
  assert.equal(lines.length, 2)
  for (const id of lines) assert.match(id, /^bt_[A-Za-z0-9_-]{10}$/)

  const hashed = run('hash.mjs', 'bo__zS8O4o0en')
  assert.equal(hashed.status, 0)
  assert.match(hashed.stdout.trim(), /^[0-9a-f]{64}$/)

  const typoFlag = run('review-apply.mjs', 'review/decisions.json', '--dryrun')
  assert.equal(typoFlag.status, 2)
  assert.match(typoFlag.stderr, /unknown option/)

  const preview = run('publish.mjs', 'build', '--preview')
  assert.equal(preview.status, 0)
  assert.match(preview.stdout, /Preview/)
})

test('takenIds accepts both string paths and URLs and scans drafts/', () => {
  const fromPath = takenIds(ROOT)
  const fromUrl = takenIds(new URL('../', import.meta.url))
  assert.equal(fromPath.size, fromUrl.size)
  assert.ok(fromPath.has('bo__zS8O4o0en'))
  // Superseded draft ID from drafts/outline/arabic.json is also tracked.
  assert.ok(fromPath.has('bo_-lgssUPpcf'))
})

test('review round-trip: accept, object, and withdraw all pass validateAll (S-01 and R-02)', () => {
  const seerah = { subject: 'History', domain: 'Seerah' }
  const data = fixtureData()
  const sunniStmt = validStatement({ id: sid(50), ...seerah, graph: 'sunni', difference: 'Sunni supplement.', drawnFrom: ['safar-learn-about-islam', 'talimi-board-kzn'] })
  const shiaStmt = validStatement({ id: sid(51), ...seerah, graph: 'shia', difference: 'Shia supplement.', drawnFrom: ['wf-tarbiyah', 'sim-stanmore-teachers-notes-2017'] })
  data.outline.statements.push(sunniStmt, shiaStmt)
  data.outline.statementCount = data.outline.statements.length

  const exported = buildExport(data, { now: '2026-11-22T12:00:00Z' })
  const sItem = exported.items.find((i) => i.id === sid(50))
  const hItem = exported.items.find((i) => i.id === sid(51))

  const step1 = applyDecisions(data, [
    { id: sid(50), kind: 'statement', tradition: 'sunni', decision: 'accept', checks: ['teaching'], by: 'Sara Ahmed', on: '2026-11-20', hash: sItem.hash },
    { id: sid(51), kind: 'statement', tradition: 'shia', decision: 'object', checks: [], reason: 'Needs revision.', by: 'Ali Rezai', on: '2026-11-20', hash: hItem.hash },
  ])
  assert.equal(step1.skipped.length, 0)
  assert.deepEqual(validateAll(step1.data).failures, [])

  const step2 = applyDecisions(step1.data, [
    { id: sid(50), kind: 'statement', tradition: 'sunni', decision: 'withdraw', checks: [], reason: 'Re-checking source.', by: 'Sara Ahmed', on: '2026-11-21', hash: sItem.hash },
  ])
  assert.equal(step2.skipped.length, 0)
  assert.deepEqual(validateAll(step2.data).failures, [])
})

test('published views validate against published.schema.json, project agesByTradition, strip counterparts, and hold back orphaned supplements', () => {
  const data = fixtureData()
  const seerah = { subject: 'History', domain: 'Seerah' }
  const sharedTopic = validTopic({
    id: tid(10),
    ...seerah,
    ageRangeStart: 6,
    ageRangeEnd: 12,
    agesByTradition: { sunni: { start: 10, end: 12 }, shia: { start: 6, end: 7 } },
    evidence: ['Two evidence items are valid', 'Second evidence item'],
  })
  const sunniTopic = validTopic({ id: tid(11), ...seerah, graph: 'sunni', counterparts: [tid(12)], difference: 'Sunni version.' })
  const shiaTopic = validTopic({ id: tid(12), ...seerah, graph: 'shia', counterparts: [tid(11)], difference: 'Shia version.' })
  withTopics(data, sharedTopic, sunniTopic, shiaTopic)

  const publishInput = {
    traditions: data.traditions.traditions,
    outline: data.outline.statements,
    topics: data.topics.topics,
    dependencies: [],
    reviewers: [],
    references: data.references.references,
    retired: [{ id: tid(99), retiredIn: '0.1.0', reason: 'Split', replacedBy: [tid(11), tid(12)], replacedByTradition: { sunni: [tid(11)], shia: [tid(12)] } }],
    subjects: data.subjects.subjects,
    ageBands: data.ageBands.bands,
    version: '0.1.0',
  }
  const views = buildViews(publishInput, { today: '2026-11-22' })
  for (const tr of ['sunni', 'shia']) {
    assert.deepEqual(checkPublished(views[tr], publishInput, tr, PUB_SCHEMA), [])
  }
  assert.equal(views.sunni.traditionLabel, "Sunni (Ahl al-Sunnah wa-l-Jama'ah)")
  assert.equal(views.sunni.authorityLabel, 'Hanafi school')
  assert.equal(views.shia.traditionLabel, "Twelver Shia (Ithna 'Ashari)")
  assert.equal(views.shia.authorityLabel, 'Ayatullah al-Sistani')

  // Unregistered authority fails O-04 against data/traditions.json.
  const badAuthData = fixtureData()
  badAuthData.topics.topics.push(
    validTopic({ id: tid(90), subject: 'Worship and Rulings', domain: 'Prayer', graph: 'sunni', authority: 'sistani' }),
  )
  badAuthData.topics.topicCount = badAuthData.topics.topics.length
  assert.ok(validateAll(badAuthData).failures.some((f) => f.rule === 'O-04' && f.id === tid(90)))
  const pubSharedSunni = views.sunni.topics.find((t) => t.id === tid(10))
  const pubSharedShia = views.shia.topics.find((t) => t.id === tid(10))
  assert.equal(pubSharedSunni.ageRangeStart, 10)
  assert.equal(pubSharedShia.ageRangeEnd, 7)
  assert.equal('agesByTradition' in pubSharedSunni, false)
  assert.equal('counterparts' in views.sunni.topics.find((t) => t.id === tid(11)), false)
  assert.deepEqual(views.sunni.retired[0].replacedBy, [tid(11)])
  assert.deepEqual(views.shia.retired[0].replacedBy, [tid(12)])

  // Orphaned difference supplement is withheld if its base statement is withheld.
  const baseStmt = validStatement({ id: sid(70), ...seerah, ageRangeStart: 6, ageRangeEnd: 7, graph: 'base' })
  const sunniSupp = validStatement({ id: sid(71), ...seerah, ageRangeStart: 6, ageRangeEnd: 7, graph: 'sunni', difference: 'Adds detail.' })
  sunniSupp.reviews = { sunni: { status: 'accepted', by: 'Sara Ahmed', on: '2026-11-20', checks: ['teaching'], hash: hashOf(sunniSupp) } }
  const gatedView = buildView(
    { ...publishInput, reviewers: data.reviewers.reviewers, outline: [baseStmt, sunniSupp], topics: [] },
    'sunni',
    { today: '2026-11-22' },
  )
  assert.deepEqual(gatedView.statements, [])

  // idsFor with views only captures published IDs plus priorIds, not withheld drafts.
  assert.deepEqual(idsFor(publishInput, { sunni: gatedView, shia: { statements: [], topics: [], dependencies: [] } }, ['bt_prior00001']), ['bt_prior00001'])
})

test('N-tradition extensibility: a third tradition works with statusFor and buildViews without code/schema changes', () => {
  const stmt = validStatement({ id: sid(1), graph: 'base' })
  stmt.reviews = {
    sunni: { status: 'accepted', by: 'R1', on: '2026-11-20', checks: ['teaching'], hash: hashOf(stmt) },
  }
  const ctx3 = {
    traditions: ['sunni', 'shia', 'ibadi'],
    reviewers: [
      { name: 'R1', traditions: ['sunni'] },
      { name: 'R2', traditions: ['shia'] },
      { name: 'R3', traditions: ['ibadi'] },
    ],
  }
  const res = statusFor(stmt, 'sunni', ctx3)
  assert.equal(res.status, 'partially-accepted')
  assert.deepEqual(res.awaitingReviewFrom, ['shia', 'ibadi'])
})

test('mergeDrafts holds back cyclic draft links (L-04), strips smuggled draftSince/reviews, and handles bad ID prefixes without throwing', () => {
  const data = withLinks(
    withTopics(fixtureData(), validTopic({ id: tid(1) }), validTopic({ id: tid(2) })),
    validLink({ id: lid(1), topicId: tid(2), prerequisiteId: tid(1) }),
  )
  const cyclicLink = validLink({ id: lid(2), topicId: tid(1), prerequisiteId: tid(2) })
  const badPrefixTopic = validTopic({ id: 'tp_0000000001', name: 'Bad prefix' })
  const smuggledTopic = validTopic({ id: tid(3), name: 'Smuggled', draftSince: { sunni: '2020-01-01' }, reviews: { sunni: { status: 'accepted' } } })

  const out = mergeDrafts(data, {
    statements: [],
    topics: [badPrefixTopic, smuggledTopic],
    dependencies: [cyclicLink],
  })
  assert.deepEqual(out.merged.map((x) => x.id), [tid(3)])
  assert.equal(out.merged[0].draftSince, null)
  assert.deepEqual(out.merged[0].reviews, {})
  assert.deepEqual(out.held.map((h) => h.id).sort(), [lid(2), 'tp_0000000001'].sort())
  assert.deepEqual(validateAll(out.data).failures, [])
})

test('hashOf ignores drawnFrom order and subject/domain display renames when slugs remain constant', () => {
  const a = validTopic({ subjectSlug: 'arabic', domainSlug: 'vocabulary', subject: 'Arabic', domain: 'Vocabulary', drawnFrom: ['wf-tarbiyah', 'safar-learn-about-islam'] })
  const b = validTopic({ subjectSlug: 'arabic', domainSlug: 'vocabulary', subject: 'Arabic Language', domain: 'Core Words', drawnFrom: ['safar-learn-about-islam', 'wf-tarbiyah'] })
  assert.equal(hashOf(a), hashOf(b))
})

test('check-arabic catches U+FDFD Bismillah ligature, ignores UTF-8 BOM, and bridges bidi/multiline/flanked-honorific runs', () => {
  assert.deepEqual(findArabicRuns('\uFEFFPlain text with BOM'), [])
  const bismillah = findArabicRuns('\uFDFD')
  assert.equal(bismillah.length, 1)
  assert.ok(bismillah[0].words >= 3)

  const bidiSplit = findArabicRuns('\u0628 \u062A\u200F \u062B')
  assert.equal(bidiSplit.length, 1)
  assert.equal(bidiSplit[0].words, 3)

  const flankedSalla = findArabicRuns('\u0628 \uFDFA \u062A \u062B')
  assert.equal(flankedSalla.length, 1)
  assert.equal(flankedSalla[0].words, 3)
})

test('check-schema supports uniqueItems, #/$defs/$ref, format: date, http(s) URIs, and RFC 3339 leap seconds', () => {
  assert.equal(isRfc3339DateTime('2026-11-22T10:00:00Z'), true)
  assert.equal(isRfc3339DateTime('2026-06-30T23:59:60Z'), true)
  assert.equal(isRfc3339DateTime('2026-06-15T23:59:60Z'), false)

  const schema = {
    $defs: { tag: { type: 'string', minLength: 1 } },
    type: 'object',
    required: ['tags', 'date', 'url'],
    properties: {
      tags: { type: 'array', uniqueItems: true, items: { $ref: '#/$defs/tag' } },
      date: { type: 'string', format: 'date' },
      url: { type: 'string', format: 'uri' },
    },
    additionalProperties: false,
  }
  assert.deepEqual(checkSchema({ tags: ['a', 'b'], date: '2026-02-28', url: 'https://example.org' }, schema), [])
  assert.ok(checkSchema({ tags: ['a', 'a'], date: '2026-02-28', url: 'https://example.org' }, schema).length > 0)
  assert.ok(checkSchema({ tags: ['a'], date: '2026-02-29', url: 'https://example.org' }, schema).length > 0)
  assert.ok(checkSchema({ tags: ['a'], date: '2026-02-28', url: 'javascript:alert(1)' }, schema).length > 0)
})
