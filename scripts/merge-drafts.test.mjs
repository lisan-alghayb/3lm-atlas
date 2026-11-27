// Tests for merge-drafts.mjs: checked draft items are merged into the
// authored data, and an item that fails a rule on its own is held back.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mergeDrafts } from './merge-drafts.mjs'
import { validateAll } from './validate.mjs'
import {
  clone, fixtureData, withStatements, validStatement, validTopic, validLink, validClaim, reviewOf, sid, tid, lid,
} from './test-fixtures.mjs'

const slotOf = (s) => `${s.subject}|${s.domain}|${s.ageRangeStart}|${s.graph}`

// The fixture outline with the Arabic "Vocabulary" slots at ages 6 and 8 left empty.
function dataWithGaps() {
  const data = fixtureData()
  const kept = data.outline.statements.filter(
    (s) => !(s.domain === 'Vocabulary' && (s.ageRangeStart === 6 || s.ageRangeStart === 8)),
  )
  return withStatements(data, ...kept)
}

const vocab = (id, start, end, extra = {}) =>
  validStatement({ id, subject: 'Arabic', domain: 'Vocabulary', ageRangeStart: start, ageRangeEnd: end, ...extra })
const noDrafts = { statements: [], topics: [], dependencies: [] }
const idsOf = (list) => list.map((x) => x.id)

test('a valid draft statement is merged and the counts are updated', () => {
  const data = dataWithGaps()
  const before = data.outline.statements.length
  const { data: out, merged, held } = mergeDrafts(data, { ...noDrafts, statements: [vocab(sid(901), 6, 7)] })
  assert.deepEqual(idsOf(merged), [sid(901)])
  assert.deepEqual(held, [])
  assert.equal(out.outline.statements.length, before + 1)
  assert.equal(out.outline.statementCount, before + 1)
  assert.equal(validateAll(out).failures.filter((f) => f.id === sid(901)).length, 0)
})

test('a missing field is filled in the authored shape', () => {
  const draft = { id: sid(901), subject: 'Arabic', domain: 'Vocabulary', ageRangeStart: 6, ageRangeEnd: 7, graph: 'base',
    summary: 'Names the letters of the alphabet.', notTaught: false, authority: null, drawnFrom: ['safar-learn-about-islam', 'wf-tarbiyah'] }
  const { merged } = mergeDrafts(dataWithGaps(), { ...noDrafts, statements: [draft] })
  assert.deepEqual(merged[0].claims, [])
  assert.equal(merged[0].difference, null)
  assert.equal(merged[0].draftSince, null)
  assert.deepEqual(merged[0].reviews, {})
})

test('a draft that fails a rule on its own is held back, with the reason', () => {
  const bad = vocab(sid(902), 8, 9, { drawnFrom: [] })
  const { data: out, merged, held } = mergeDrafts(dataWithGaps(), { ...noDrafts, statements: [bad] })
  assert.deepEqual(merged, [])
  assert.equal(held.length, 1)
  assert.equal(held[0].id, sid(902))
  assert.equal(held[0].kind, 'statement')
  assert.equal(held[0].graph, 'base')
  assert.equal(held[0].subject, 'Arabic')
  assert.equal(held[0].domain, 'Vocabulary')
  assert.equal(held[0].ages, '8 to 9')
  assert.ok(held[0].why.some((w) => w.startsWith('O-05')))
  assert.ok(!idsOf(out.outline.statements).includes(sid(902)))
})

test('one bad draft does not stop a good one', () => {
  const drafts = { ...noDrafts, statements: [vocab(sid(901), 6, 7), vocab(sid(902), 8, 9, { drawnFrom: [] })] }
  const { merged, held } = mergeDrafts(dataWithGaps(), drafts)
  assert.deepEqual(idsOf(merged), [sid(901)])
  assert.deepEqual(idsOf(held), [sid(902)])
})

test('an id already in the data is skipped, and the existing item is not changed', () => {
  const data = dataWithGaps()
  const existing = clone(data.outline.statements[0])
  const draft = { ...clone(existing), summary: 'A different summary.' }
  const { data: out, merged, held } = mergeDrafts(data, { ...noDrafts, statements: [draft] })
  assert.deepEqual(merged, [])
  assert.deepEqual(held, [])
  assert.deepEqual(out.outline.statements.find((s) => s.id === existing.id), existing)
})

test('existing items keep their reviews and draftSince', () => {
  const data = dataWithGaps()
  const first = data.outline.statements[0]
  first.draftSince = '2026-11-05'
  first.reviews = {}
  const reviewer = first.graph === 'shia' ? 'Ali Rezai' : 'Sara Ahmed'
  const tradition = first.graph === 'shia' ? 'shia' : 'sunni'
  first.reviews[tradition] = reviewOf(first, reviewer)
  const snapshot = clone(first)
  const { data: out } = mergeDrafts(data, { ...noDrafts, statements: [vocab(sid(901), 6, 7)] })
  assert.deepEqual(out.outline.statements.find((s) => s.id === first.id), snapshot)
})

test('the input data is not changed', () => {
  const data = dataWithGaps()
  const snapshot = clone(data)
  mergeDrafts(data, { ...noDrafts, statements: [vocab(sid(901), 6, 7)] })
  assert.deepEqual(data, snapshot)
})

test('statements are sorted by subject, strand, age, then graph', () => {
  const data = fixtureData()
  // Remove two slots, then add them back out of order.
  const keep = data.outline.statements.filter((s) => !(s.subject === 'Arabic' && s.domain === 'Vocabulary'))
  withStatements(data, ...keep)
  const drafts = { ...noDrafts, statements: [vocab(sid(903), 10, 12), vocab(sid(901), 6, 7), vocab(sid(902), 8, 9)] }
  const { data: out } = mergeDrafts(data, drafts)
  const slots = out.outline.statements.map(slotOf)
  const order = out.subjects.subjects.map((s) => s.name)
  const subjectIndexes = out.outline.statements.map((s) => order.indexOf(s.subject))
  assert.deepEqual(subjectIndexes, [...subjectIndexes].sort((a, b) => a - b))
  const vocabIds = out.outline.statements.filter((s) => s.domain === 'Vocabulary' && s.subject === 'Arabic').map((s) => s.id)
  assert.deepEqual(vocabIds, [sid(901), sid(902), sid(903)])
  assert.equal(new Set(slots).size, slots.length)
})

test('graphs sort base, then sunni, then shia, within an age', () => {
  const data = fixtureData()
  const worship = data.outline.statements.filter((s) => s.subject === 'Worship and Rulings')
  const strand = worship[0].domain
  const rest = data.outline.statements.filter((s) => !(s.domain === strand && s.ageRangeStart === 6))
  withStatements(data, ...rest)
  const ofGraph = (id, graph) => validStatement({
    id, graph, subject: 'Worship and Rulings', domain: strand, ageRangeStart: 6, ageRangeEnd: 7,
    drawnFrom: graph === 'shia' ? ['wf-tarbiyah'] : ['safar-learn-about-islam', 'talimi-board-kzn'],
    authority: graph === 'sunni' ? 'hanafi' : graph === 'shia' ? 'sistani' : null,
  })
  const { data: out, held } = mergeDrafts(data, { ...noDrafts, statements: [ofGraph(sid(912), 'shia'), ofGraph(sid(911), 'sunni')] })
  assert.deepEqual(held, [])
  const ids = out.outline.statements.filter((s) => s.domain === strand && s.ageRangeStart === 6).map((s) => s.id)
  assert.deepEqual(ids.slice(-2), [sid(911), sid(912)])
})

const arabic = { subject: 'Arabic', domain: 'Reading the script' }

test('a valid topic and a link between two topics are merged and counted', () => {
  const topics = [validTopic({ id: tid(1), ...arabic }), validTopic({ id: tid(2), ...arabic, name: 'Joins letters' })]
  const links = [validLink({ id: lid(1), topicId: tid(2), prerequisiteId: tid(1) })]
  const { data: out, merged, held } = mergeDrafts(fixtureData(), { statements: [], topics, dependencies: links })
  assert.deepEqual(held, [])
  assert.equal(merged.length, 3)
  assert.equal(out.topics.topicCount, 2)
  assert.equal(out.dependencies.edgeCount, 1)
  assert.equal(out.dependencies.dependencies[0].graph, 'base')
})

test('a link takes the graph of its non-base topic', () => {
  const later = { subject: 'History', domain: 'Later history', claims: [validClaim()] }
  const topics = [validTopic({ id: tid(1), ...arabic }), validTopic({ id: tid(2), ...later, graph: 'sunni', name: 'Sunni topic' })]
  const link = { id: lid(1), topicId: tid(2), prerequisiteId: tid(1), strength: 'hard', reason: 'It builds on the first.' }
  const { merged } = mergeDrafts(fixtureData(), { statements: [], topics, dependencies: [link] })
  const merged1 = merged.find((m) => m.id === lid(1))
  assert.equal(merged1.graph, 'sunni')
  assert.equal(merged1.draftSince, null)
  assert.deepEqual(merged1.reviews, {})
})

test('a link is held back when its topic is', () => {
  const badTopic = validTopic({ id: tid(2), ...arabic, name: 'Joins letters', evidence: [] })
  const topics = [validTopic({ id: tid(1), ...arabic }), badTopic]
  const links = [validLink({ id: lid(1), topicId: tid(2), prerequisiteId: tid(1) })]
  const { data: out, merged, held } = mergeDrafts(fixtureData(), { statements: [], topics, dependencies: links })
  assert.deepEqual(idsOf(merged), [tid(1)])
  assert.deepEqual(idsOf(held).sort(), [lid(1), tid(2)].sort())
  const heldLink = held.find((h) => h.id === lid(1))
  assert.equal(heldLink.kind, 'link')
  assert.match(heldLink.why.join(' '), new RegExp(tid(2)))
  assert.equal(out.dependencies.edgeCount, 0)
  assert.equal(out.topics.topicCount, 1)
})

test('topics are sorted by subject, strand, start age, then name; links by topic id', () => {
  const t = (n, extra) => validTopic({ id: tid(n), ...arabic, ...extra })
  const topics = [t(3, { name: 'Zed', ageRangeStart: 8, ageRangeEnd: 9 }), t(2, { name: 'Beta' }), t(1, { name: 'Alpha' })]
  const links = [
    validLink({ id: lid(2), topicId: tid(3), prerequisiteId: tid(1) }),
    validLink({ id: lid(1), topicId: tid(2), prerequisiteId: tid(1) }),
  ]
  const { data: out } = mergeDrafts(fixtureData(), { statements: [], topics, dependencies: links })
  assert.deepEqual(idsOf(out.topics.topics), [tid(1), tid(2), tid(3)])
  assert.deepEqual(idsOf(out.dependencies.dependencies), [lid(1), lid(2)])
})

test('nothing new to merge leaves the data as it was', () => {
  const data = dataWithGaps()
  const { data: out, merged, held } = mergeDrafts(data, noDrafts)
  assert.deepEqual(merged, [])
  assert.deepEqual(held, [])
  assert.equal(out.outline.statementCount, data.outline.statements.length)
})
