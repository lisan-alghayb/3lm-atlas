import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hashOf, kindOf, reviewIsCurrent } from './hash.mjs'
import { newId, PREFIX } from './new-id.mjs'

const topic = () => ({
  id: 'bt_AAAAAAAAAA',
  type: 'PROCEDURAL',
  subject: 'Arabic',
  domain: 'Reading the script',
  name: 'Sample topic',
  description: 'A sample claim.',
  evidence: ['one', 'two', 'three'],
  assessmentPrompt: 'Can {{name}} do this?',
  ageRangeStart: 6,
  ageRangeEnd: 7,
  graph: 'base',
  claims: [],
  standards: [],
  centrality: null,
  reviews: {},
})

test('kindOf reads the kind from the id', () => {
  assert.equal(kindOf({ id: 'bo_AAAAAAAAAA' }), 'statement')
  assert.equal(kindOf({ id: 'bt_AAAAAAAAAA' }), 'topic')
  assert.equal(kindOf({ id: 'bl_AAAAAAAAAA' }), 'link')
  assert.throws(() => kindOf({ id: 'mt_AAAAAAAAAA' }))
})

test('the same item always has the same hash', () => {
  assert.equal(hashOf(topic()), hashOf(topic()))
  assert.match(hashOf(topic()), /^[0-9a-f]{64}$/)
})

test('a change to a reviewed field changes the hash', () => {
  const base = hashOf(topic())
  for (const [field, value] of [
    ['description', 'A different claim.'],
    ['evidence', ['one', 'two', 'three', 'four']],
    ['assessmentPrompt', 'Something else?'],
    ['ageRangeEnd', 9],
    ['graph', 'shia'],
    ['claims', [{ text: 'x', source: { work: 'quran', locator: '1:1' }, grade: 'firm' }]],
  ]) {
    assert.notEqual(hashOf({ ...topic(), [field]: value }), base, field)
  }
})

test('a change to reviews, standards, centrality or draftSince does not change the hash', () => {
  const base = hashOf(topic())
  assert.equal(hashOf({ ...topic(), reviews: { shia: { status: 'accepted' } } }), base)
  assert.equal(hashOf({ ...topic(), standards: ['x:1'] }), base)
  assert.equal(hashOf({ ...topic(), centrality: 0.5 }), base)
  assert.equal(hashOf({ ...topic(), draftSince: '2026-11-20' }), base)
})

test('key order inside a field does not change the hash', () => {
  const a = { ...topic(), claims: [{ text: 'x', grade: 'firm', source: { work: 'quran', locator: '1:1' } }] }
  const b = { ...topic(), claims: [{ source: { locator: '1:1', work: 'quran' }, grade: 'firm', text: 'x' }] }
  assert.equal(hashOf(a), hashOf(b))
})

test('a missing field and a null field hash alike', () => {
  const withNull = { ...topic(), difference: null }
  assert.equal(hashOf(withNull), hashOf(topic()))
})

test('a review counts only while its hash matches', () => {
  const t = topic()
  const review = { status: 'accepted', hash: hashOf(t) }
  assert.equal(reviewIsCurrent(t, review), true)
  assert.equal(reviewIsCurrent({ ...t, name: 'Changed' }, review), false)
  assert.equal(reviewIsCurrent(t, undefined), false)
})

test('new ids have the right shape and avoid ids already taken', () => {
  const taken = new Set()
  for (const kind of Object.keys(PREFIX)) {
    const id = newId(kind, taken)
    assert.match(id, new RegExp(`^${PREFIX[kind]}[A-Za-z0-9_-]{10}$`))
  }
  const many = new Set()
  for (let i = 0; i < 500; i++) many.add(newId('topic', taken))
  assert.equal(many.size, 500)
  assert.throws(() => newId('cluster', taken))
})

test('a topic drawnFrom is a reviewed field, as a statement drawnFrom is', () => {
  const a = { ...topic(), drawnFrom: ['wf-tarbiyah'] }
  const b = { ...topic(), drawnFrom: ['wf-tarbiyah', 'safar-learn-about-islam'] }
  assert.notEqual(hashOf(a, 'topic'), hashOf(b, 'topic'))
  assert.equal(hashOf(topic(), 'topic'), hashOf({ ...topic(), drawnFrom: undefined }, 'topic'))
})
