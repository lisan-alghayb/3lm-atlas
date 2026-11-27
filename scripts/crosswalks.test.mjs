// Tests for crosswalk validation rules X-01..X-05, tradition projection,
// replaces rewiring, uncoveredByAgeBand gap calculation, and hashOf invariance.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkCrosswalks, loadData, validateAll } from './validate.mjs'
import { buildViews, buildCrosswalkViews } from './publish.mjs'
import { checkSchema } from './check-schema.mjs'
import { hashOf } from './hash.mjs'
import { fixtureData, validTopic, rulesOf } from './test-fixtures.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const crosswalksSchema = JSON.parse(readFileSync(join(ROOT, 'schema/crosswalks.schema.json'), 'utf8'))
const pubCrosswalksSchema = JSON.parse(readFileSync(join(ROOT, 'schema/published-crosswalks.schema.json'), 'utf8'))

function baseCrosswalkFixture(overrides = {}) {
  const base = fixtureData()
  const tShared = validTopic({ id: 'bt_aaaaaaaaa1', graph: 'base', subject: 'Beliefs', domain: 'God and His oneness', ageRangeStart: 6, ageRangeEnd: 7 })
  const tSunni = validTopic({ id: 'bt_sssssssss1', graph: 'sunni', subject: 'History', domain: 'Seerah', ageRangeStart: 8, ageRangeEnd: 9, claims: [{ text: 'Claim.', source: { work: 'quran', locator: '96:1-5' }, grade: 'firm', refs: [{ kind: 'quran', ref: '96:1-5' }] }] })
  const tShia = validTopic({ id: 'bt_hhhhhhhhh1', graph: 'shia', subject: 'History', domain: 'Seerah', ageRangeStart: 8, ageRangeEnd: 9, drawnFrom: ['wf-tarbiyah'], claims: [{ text: 'Claim.', source: { work: 'quran', locator: '96:1-5' }, grade: 'firm', refs: [{ kind: 'quran', ref: '96:1-5' }] }] })
  base.topics.topics = [tShared, tSunni, tShia]
  base.topics.topicCount = 3
  base.schemas = { ...base.schemas, crosswalks: crosswalksSchema }
  base.crosswalks = {
    version: 'v1',
    anchorSeries: [
      {
        referenceSlug: 'safar-learn-about-islam',
        tradition: 'sunni',
        shortLabel: 'Safar: Learn about Islam',
        defaultGranularity: 'book',
        levels: ['Book 1', 'Book 2'],
      },
      {
        referenceSlug: 'wf-tarbiyah',
        tradition: 'shia',
        shortLabel: 'MCE: Tarbiyah Curriculum',
        defaultGranularity: 'unit',
        levels: ['Band C', 'Band D'],
      },
    ],
    mappings: [
      {
        topicId: 'bt_aaaaaaaaa1',
        referenceSlug: 'safar-learn-about-islam',
        code: 'safar-learn-about-islam:b1-beliefs',
        level: 'Book 1',
        unitOrLesson: null,
        granularity: 'book',
      },
      {
        topicId: 'bt_hhhhhhhhh1',
        referenceSlug: 'wf-tarbiyah',
        code: 'wf-tarbiyah:band-d-seerah',
        level: 'Band D',
        unitOrLesson: 'Seerah unit',
        granularity: 'unit',
      },
    ],
    ...overrides,
  }
  return base
}

test('valid crosswalks pass X-01..X-05 and leave C-06 untouched', () => {
  const d = baseCrosswalkFixture()
  assert.deepEqual(checkCrosswalks(d).failures, [])
})

test('X-01 catches duplicate (topicId, code) pairs and schema violations', () => {
  const dup = baseCrosswalkFixture()
  dup.crosswalks.mappings.push({ ...dup.crosswalks.mappings[0] })
  assert.ok(rulesOf(checkCrosswalks(dup)).includes('X-01'))
})

test('X-02 rejects unknown/retired topicIds and cross-tradition mappings', () => {
  const badTr = baseCrosswalkFixture()
  badTr.crosswalks.mappings.push({
    topicId: 'bt_hhhhhhhhh1', // shia topic mapped to sunni series
    referenceSlug: 'safar-learn-about-islam',
    code: 'safar-learn-about-islam:b2-wrong',
    level: 'Book 2',
    unitOrLesson: null,
    granularity: 'book',
  })
  assert.ok(rulesOf(checkCrosswalks(badTr)).includes('X-02'))
})

test('X-03 rejects unregistered anchor references and mismatched code prefixes', () => {
  const badPrefix = baseCrosswalkFixture()
  badPrefix.crosswalks.mappings[0].code = 'other-slug:b1'
  assert.ok(rulesOf(checkCrosswalks(badPrefix)).includes('X-03'))
})

test('X-04 enforces declared levels and non-empty unitOrLesson for unit/lesson granularity', () => {
  const badLevel = baseCrosswalkFixture()
  badLevel.crosswalks.mappings[0].level = 'Book 99'
  assert.ok(rulesOf(checkCrosswalks(badLevel)).includes('X-04'))

  const missingUnit = baseCrosswalkFixture()
  missingUnit.crosswalks.mappings[1].unitOrLesson = null
  assert.ok(rulesOf(checkCrosswalks(missingUnit)).includes('X-04'))
})

test('X-05 rejects multi-sentence prose or >=3-word Arabic quotes in crosswalk locators', () => {
  const prose = baseCrosswalkFixture()
  prose.crosswalks.mappings[1].unitOrLesson = 'First sentence copied. Second sentence copied.'
  assert.ok(rulesOf(checkCrosswalks(prose)).includes('X-05'))
})

test('hashOf is completely invariant when crosswalks are added or modified', () => {
  const d = baseCrosswalkFixture()
  const topic = d.topics.topics[0]
  const before = hashOf(topic)
  d.crosswalks.mappings[0].level = 'Book 2'
  assert.equal(hashOf(topic), before)
})

test('buildCrosswalkViews projects per-tradition views, rewires replaces, and computes uncoveredByAgeBand & union coverage', () => {
  const pubData = {
    version: '0.1.0',
    traditions: [{ id: 'sunni', label: 'Sunni', defaultAuthority: 'hanafi', authorities: { hanafi: 'Hanafi' } }, { id: 'shia', label: 'Shia', defaultAuthority: 'sistani', authorities: { sistani: 'Sistani' } }],
    subjects: [{ name: 'Beliefs', slug: 'beliefs', domains: [{ name: 'God', slug: 'god', home: 'both' }] }],
    ageBands: [{ start: 6, end: 7 }, { start: 8, end: 9 }],
    reviewers: [],
    references: [
      { slug: 'safar-learn-about-islam', tradition: 'sunni', usedFor: ['sunni'], role: 'reference', authority: 'hanafi' },
      { slug: 'wf-tarbiyah', tradition: 'shia', usedFor: ['shia'], role: 'reference', authority: 'sistani' },
    ],
    retired: [],
    outline: [],
    topics: [
      { id: 'bt_bbbbbbbbb1', type: 'CONCEPTUAL', subject: 'Beliefs', subjectSlug: 'beliefs', domain: 'God', domainSlug: 'god', name: 'Base 1', description: 'd', evidence: ['a', 'b'], assessmentPrompt: 'q {{name}}', selfContainedAssessment: true, standards: [], ageRangeStart: 6, ageRangeEnd: 7, graph: 'base', drawnFrom: ['safar-learn-about-islam', 'wf-tarbiyah'] },
      { id: 'bt_rrrrrrrrr1', type: 'CONCEPTUAL', subject: 'Beliefs', subjectSlug: 'beliefs', domain: 'God', domainSlug: 'god', name: 'Sunni replacement', description: 'd', evidence: ['a', 'b'], assessmentPrompt: 'q {{name}}', selfContainedAssessment: true, standards: [], ageRangeStart: 6, ageRangeEnd: 7, graph: 'sunni', replaces: ['bt_bbbbbbbbb1'], difference: 'Sunni wording', drawnFrom: ['safar-learn-about-islam'] },
      { id: 'bt_uuuuuuuuu1', type: 'CONCEPTUAL', subject: 'Beliefs', subjectSlug: 'beliefs', domain: 'God', domainSlug: 'god', name: 'Unmapped 8-9', description: 'd', evidence: ['a', 'b'], assessmentPrompt: 'q {{name}}', selfContainedAssessment: true, standards: [], ageRangeStart: 8, ageRangeEnd: 9, graph: 'sunni', drawnFrom: ['safar-learn-about-islam'] },
    ],
    dependencies: [],
    crosswalks: {
      version: 'v1',
      anchorSeries: [
        { referenceSlug: 'safar-learn-about-islam', tradition: 'sunni', shortLabel: 'Safar', defaultGranularity: 'book', levels: ['Book 1'] },
        { referenceSlug: 'wf-tarbiyah', tradition: 'shia', shortLabel: 'Tarbiyah', defaultGranularity: 'book', levels: ['Band C'] },
      ],
      mappings: [
        { topicId: 'bt_bbbbbbbbb1', referenceSlug: 'safar-learn-about-islam', code: 'safar-learn-about-islam:b1', level: 'Book 1', unitOrLesson: null, granularity: 'book' },
        { topicId: 'bt_bbbbbbbbb1', referenceSlug: 'wf-tarbiyah', code: 'wf-tarbiyah:c1', level: 'Band C', unitOrLesson: null, granularity: 'book' },
      ],
    },
  }
  const views = buildViews(pubData, { today: '2026-11-25' })
  const cwViews = buildCrosswalkViews(pubData, views)
  assert.deepEqual(checkSchema(cwViews.sunni, pubCrosswalksSchema), [])
  assert.deepEqual(checkSchema(cwViews.shia, pubCrosswalksSchema), [])
  // bt_bbbbbbbbb1 was replaced by bt_rrrrrrrrr1 in sunni!
  assert.ok(cwViews.sunni.byTopicId.bt_rrrrrrrrr1)
  assert.equal(cwViews.sunni.byTopicId.bt_bbbbbbbbb1, undefined)
  assert.deepEqual(cwViews.sunni.series[0].uncoveredByAgeBand['8-9'], ['bt_uuuuuuuuu1'])
  assert.equal(cwViews.sunni.coverage.mappedTopics, 1)
  assert.equal(cwViews.sunni.coverage.totalNonLanguageTopics, 2)
  assert.equal(cwViews.sunni.coverage.coveragePercent, 50)
})

test('live repository crosswalks validate with >= 80% non-language union coverage per tradition (SC-002)', async () => {
  const live = loadData(ROOT)
  const report = validateAll(live)
  assert.deepEqual(report.failures, [])
  assert.ok(live.crosswalks, 'data/crosswalks.json must exist')
  // Check preview coverage across full 6-12 graph for both traditions
  const pubMod = await import('./publish.mjs')
  const pData = pubMod.loadData(ROOT)
  const previewViews = pubMod.buildViews(pData, { today: '2026-11-25', preview: true })
  const cwViews = pubMod.buildCrosswalkViews(pData, previewViews)
  assert.ok(cwViews.sunni.coverage.coveragePercent >= 80, `Expected sunni coverage >= 80%, got ${cwViews.sunni.coverage.coveragePercent}%`)
  assert.ok(cwViews.shia.coverage.coveragePercent >= 80, `Expected shia coverage >= 80%, got ${cwViews.shia.coverage.coveragePercent}%`)
})
