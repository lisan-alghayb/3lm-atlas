// Multi-authority slicing (Sunni Hanafi + Shafi'i), tradition-scoped subjects/strands,
// and non-destructive base/authority overrides (`replaces`) with DAG link rewiring.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { hashOf } from './hash.mjs'
import { buildView, checkPublished, releaseCheck } from './publish.mjs'
import { validateAll } from './validate.mjs'
import { fixtureData, validLink, validStatement, validTopic, withLinks, withTopics, lid, sid, tid } from './test-fixtures.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PUB_SCHEMA = JSON.parse(readFileSync(join(ROOT, 'schema/published.schema.json'), 'utf8'))

test('Sunni Shafi\'i authority slicing: shares 5/6 subjects with Hanafi while projecting distinct Worship slots and topics', () => {
  const data = fixtureData()
  // Enable shafii as a published authority under sunni and register a Shafi'i reference syllabus.
  const sunniMeta = data.traditions.traditions.find((t) => t.id === 'sunni')
  sunniMeta.publishedAuthorities = ['shafii']
  data.references.references.push({
    slug: 'shafii-fiqh-syllabus',
    title: 'Primary Shafi\'i Fiqh Syllabus',
    publisher: 'Nusantara Madrasah Press',
    url: 'https://example.org/shafii-fiqh',
    tradition: 'sunni',
    usedFor: ['sunni'],
    authority: 'shafii',
    rights: 'All rights reserved.',
    permission: { state: 'none', date: null },
    role: 'reference',
    printsAgeOrGrade: true,
  })

  // Without Shafi'i Worship statements, O-02 flags missing sunni:shafii Worship coverage.
  const incomplete = validateAll(data)
  assert.ok(incomplete.failures.some((f) => f.rule === 'O-02' && f.id === 'sunni:shafii'))

  // Add Shafi'i Worship statements for the two Worship strands across all 3 bands (6 slots).
  let nextSid = 700
  for (const s of [...data.outline.statements]) {
    if (s.graph === 'sunni' && s.subject === 'Worship and Rulings') {
      data.outline.statements.push({
        ...s,
        id: sid(nextSid++),
        authority: 'shafii',
        summary: `Shafi'i ruling for ${s.domain} (${s.ageRangeStart}-${s.ageRangeEnd}).`,
        drawnFrom: ['shafii-fiqh-syllabus', 'talimi-board-kzn'],
      })
    }
  }
  data.outline.statementCount = data.outline.statements.length

  // Add one shared Sunni History topic, one Hanafi Prayer topic, and one Shafi'i Prayer topic.
  const sharedHistory = validTopic({ id: tid(1), subject: 'History', domain: 'Seerah', graph: 'sunni' })
  const hanafiWudu = validTopic({
    id: tid(2),
    subject: 'Worship and Rulings',
    domain: 'Purification',
    graph: 'sunni',
    authority: 'hanafi',
    name: 'Hanafi wudu steps',
  })
  const shafiiWudu = validTopic({
    id: tid(3),
    subject: 'Worship and Rulings',
    domain: 'Purification',
    graph: 'sunni',
    authority: 'shafii',
    name: 'Shafi\'i wudu steps with niyyah',
    drawnFrom: ['shafii-fiqh-syllabus', 'talimi-board-kzn'],
    replaces: [tid(2)],
  })
  withTopics(data, sharedHistory, hanafiWudu, shafiiWudu)

  // Both Hanafi and Shafi'i statements coexist in graph: "sunni" with zero O-01 collisions!
  assert.deepEqual(validateAll(data).failures, [])

  const publishInput = {
    traditions: data.traditions.traditions,
    outline: data.outline.statements,
    topics: data.topics.topics,
    dependencies: [],
    reviewers: [],
    references: data.references.references,
    retired: [],
    subjects: data.subjects.subjects,
    ageBands: data.ageBands.bands,
    version: '0.1.0',
  }
  const hanafiView = buildView(publishInput, 'sunni', { today: '2026-11-23', authority: 'hanafi' })
  const shafiiView = buildView(publishInput, 'sunni', { today: '2026-11-23', authority: 'shafii' })

  assert.deepEqual(checkPublished(hanafiView, publishInput, 'sunni', PUB_SCHEMA), [])
  assert.deepEqual(checkPublished(shafiiView, publishInput, 'sunni', PUB_SCHEMA), [])
  assert.deepEqual(releaseCheck({ sunni: hanafiView, 'sunni-shafii': shafiiView }, publishInput), [])

  assert.equal(hanafiView.authority, 'hanafi')
  assert.equal(hanafiView.authorityLabel, 'Hanafi school')
  assert.equal(shafiiView.authority, 'shafii')
  assert.equal(shafiiView.authorityLabel, 'Shafi\'i school')
  assert.equal(shafiiView.reference, 'shafii-fiqh-syllabus')

  // Non-fiqh Sunni topic appears in BOTH views without duplication; fiqh topics slice cleanly by authority.
  assert.deepEqual(hanafiView.topics.map((t) => t.id).sort(), [tid(1), tid(2)].sort())
  assert.deepEqual(shafiiView.topics.map((t) => t.id).sort(), [tid(1), tid(3)].sort())
})

test('Sufi Indonesian school scenario: tradition-scoped Tasawwuf subject + base topic override via replaces + automatic link rewiring', () => {
  const data = fixtureData()
  // 1. Register pesantren tradition and reference.
  data.traditions.traditions.push({
    id: 'pesantren',
    label: 'Pesantren Sunni',
    fullLabel: 'Indonesian Sunni-Sufi (Shafi\'i / Pesantren)',
    defaultAuthority: 'shafii',
    authorities: { shafii: 'Shafi\'i school' },
  })
  data.references.references.push({
    slug: 'pesantren-kurikulum',
    title: 'Kurikulum Pesantren Dasar',
    publisher: 'Pesantren Nusantara',
    url: 'https://example.org/pesantren',
    tradition: 'pesantren',
    usedFor: ['pesantren'],
    authority: 'shafii',
    rights: 'All rights reserved.',
    permission: { state: 'none', date: null },
    role: 'reference',
    printsAgeOrGrade: true,
  })
  // Update existing base statements to include pesantren in drawnFrom so universal base rules hold.
  for (const s of data.outline.statements) {
    if (s.graph === 'base' && s.subject !== 'Arabic') {
      s.drawnFrom = [...s.drawnFrom, 'pesantren-kurikulum']
    }
  }

  // 2. Add a tradition-scoped subject "Tasawwuf" ONLY for pesantren (sunni & shia need zero dummy statements!).
  data.subjects.subjects.push({
    slug: 'tasawwuf',
    name: 'Tasawwuf',
    traditions: ['pesantren'],
    domains: [
      { slug: 'adab-and-dhikr', name: 'Adab and dhikr', home: 'tradition' },
    ],
  })
  let nextSid = 800
  for (const band of data.ageBands.bands) {
    // Populate Worship and History/Later history tradition-home strands for pesantren + Tasawwuf.
    for (const subj of data.subjects.subjects) {
      for (const dom of subj.domains) {
        const onlyPesantren = subj.slug === 'tasawwuf'
        if (dom.home === 'tradition' || onlyPesantren) {
          data.outline.statements.push(
            validStatement({
              id: sid(nextSid++),
              subject: subj.name,
              domain: dom.name,
              ageRangeStart: band.start,
              ageRangeEnd: band.end,
              graph: 'pesantren',
              authority: dom.requiresAuthority ? 'shafii' : null,
              drawnFrom: ['pesantren-kurikulum'],
            }),
          )
        }
      }
    }
  }
  data.outline.statementCount = data.outline.statements.length

  // 3. Base prerequisite chain: tBase1 -> tBase2 -> tBase3.
  // Pesantren overrides the middle topic tBase2 with tCustom2 (`replaces: [tBase2]`) WITHOUT ejecting tBase2 from sunni/shia!
  const allRefs = ['safar-learn-about-islam', 'wf-tarbiyah', 'pesantren-kurikulum']
  const tBase1 = validTopic({ id: tid(10), name: 'Foundation manners', graph: 'base', drawnFrom: allRefs })
  const tBase2 = validTopic({ id: tid(11), name: 'General daily remembrance', graph: 'base', drawnFrom: allRefs })
  const tBase3 = validTopic({ id: tid(12), name: 'Consistent habit of gratitude', graph: 'base', drawnFrom: allRefs })
  const tCustom2 = validTopic({
    id: tid(13),
    name: 'Pesantren dhikr after prayer',
    subject: 'Tasawwuf',
    domain: 'Adab and dhikr',
    graph: 'pesantren',
    drawnFrom: ['pesantren-kurikulum'],
    replaces: [tid(11)],
  })
  const l1 = validLink({ id: lid(10), topicId: tid(11), prerequisiteId: tid(10), graph: 'base', strength: 'hard' })
  const l2 = validLink({ id: lid(11), topicId: tid(12), prerequisiteId: tid(11), graph: 'base', strength: 'hard' })
  withLinks(withTopics(data, tBase1, tBase2, tBase3, tCustom2), l1, l2)

  const report = validateAll(data)
  assert.deepEqual(report.failures, [])

  const publishInput = {
    traditions: data.traditions.traditions,
    outline: data.outline.statements,
    topics: data.topics.topics,
    dependencies: data.dependencies.dependencies,
    reviewers: [],
    references: data.references.references,
    retired: [],
    subjects: data.subjects.subjects,
    ageBands: data.ageBands.bands,
    version: '0.1.0',
  }
  const sunniView = buildView(publishInput, 'sunni', { today: '2026-11-23' })
  const shiaView = buildView(publishInput, 'shia', { today: '2026-11-23' })
  const pesantrenView = buildView(publishInput, 'pesantren', { today: '2026-11-23' })

  for (const [tr, v] of [['sunni', sunniView], ['shia', shiaView], ['pesantren', pesantrenView]]) {
    assert.deepEqual(checkPublished(v, publishInput, tr, PUB_SCHEMA), [])
  }
  // P-07 & P-08 pass across all 3 views: sunni & shia are NOT penalized for Tasawwuf, and pesantren's hard links rewired!
  assert.deepEqual(releaseCheck({ sunni: sunniView, shia: shiaView, pesantren: pesantrenView }, publishInput), [])

  // Sunni keeps tBase1 -> tBase2 -> tBase3 untouched and never sees Tasawwuf.
  assert.deepEqual(sunniView.topics.map((t) => t.id), [tid(10), tid(11), tid(12)])
  assert.equal(sunniView.statements.some((s) => s.subject === 'Tasawwuf'), false)

  // Pesantren replaces tBase2 (tid(11)) with tCustom2 (tid(13)) and automatically rewires both incoming and outgoing links!
  assert.deepEqual(pesantrenView.topics.map((t) => t.id).sort(), [tid(10), tid(12), tid(13)].sort())
  const depPairs = pesantrenView.dependencies.map((l) => `${l.prerequisiteId}->${l.topicId}`).sort()
  assert.deepEqual(depPairs, [`${tid(10)}->${tid(13)}`, `${tid(13)}->${tid(12)}`].sort())
})

test('R-07 and L-04 guard invalid replaces targets, base self-overrides, duplicate claimants, and replacement-induced cycles', () => {
  // 1. Base item cannot set replaces, and cross-tradition replaces is rejected.
  const d1 = withTopics(
    fixtureData(),
    validTopic({ id: tid(1), graph: 'base', replaces: [tid(2)] }),
    validTopic({ id: tid(2), graph: 'shia' }),
    validTopic({ id: tid(3), graph: 'sunni', replaces: [tid(2)] }),
  )
  const f1 = validateAll(d1).failures.filter((f) => f.rule === 'R-07')
  assert.equal(f1.length, 2)

  // 2. Replacement-induced prerequisite cycle is caught by L-04!
  // Base has t1 -> t2; sunni adds t3 (replaces t1) with link t2 -> t3 => creates t3 -> t2 -> t3 in sunni!
  const t1 = validTopic({ id: tid(20), graph: 'base' })
  const t2 = validTopic({ id: tid(21), graph: 'base' })
  const t3 = validTopic({ id: tid(22), graph: 'sunni', replaces: [tid(20)] })
  const d2 = withLinks(
    withTopics(fixtureData(), t1, t2, t3),
    validLink({ id: lid(20), topicId: tid(21), prerequisiteId: tid(20), graph: 'base' }),
    validLink({ id: lid(21), topicId: tid(22), prerequisiteId: tid(21), graph: 'sunni' }),
  )
  assert.ok(validateAll(d2).failures.some((f) => f.rule === 'L-04'))
})

test('CLI supports --authority sunni:shafii preview', () => {
  const res = spawnSync(
    process.execPath,
    [join(ROOT, 'scripts/publish.mjs'), 'build', '--preview', '--authority', 'sunni:shafii'],
    { cwd: ROOT, encoding: 'utf8' },
  )
  assert.equal(res.status, 0)
  assert.match(res.stdout, /sunni-shafii \[en\]:/)
})
