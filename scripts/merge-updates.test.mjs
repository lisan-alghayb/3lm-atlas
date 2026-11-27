// Tests for the update and superseded parts of merge-drafts.mjs:
// proposed changes to items already in the data, and retired held drafts.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { applyUpdates, loadDrafts, mergeDrafts } from './merge-drafts.mjs'
import { hashOf } from './hash.mjs'
import { validateAll } from './validate.mjs'
import {
  clone, fixtureData, withStatements, validStatement, validTopic, validLink, reviewOf, dataWithLinks, sid, tid, lid,
} from './test-fixtures.mjs'

const noDrafts = { statements: [], topics: [], dependencies: [] }
const idsOf = (list) => list.map((x) => x.id)
const upd = (id, set, file = 'a.json', why = 'because') => ({ id, set, why, file })
const firstBase = (data) => data.outline.statements.find((s) => s.graph === 'base' && s.subject === 'Arabic')
const arabic = { subject: 'Arabic', domain: 'Reading the script' }
const find = (data, id) => data.outline.statements.find((s) => s.id === id)

test('an update changes the named field and nothing else, and the input is not changed', () => {
  const data = fixtureData()
  const target = firstBase(data)
  const snapshot = clone(data)
  const { data: out, applied, skipped, conflicts } = applyUpdates(data, [upd(target.id, { summary: 'A new summary.' })])
  assert.deepEqual(data, snapshot)
  assert.equal(find(out, target.id).summary, 'A new summary.')
  assert.deepEqual({ ...find(out, target.id), summary: target.summary }, target)
  assert.deepEqual(applied.map((a) => a.id), [target.id])
  assert.deepEqual(skipped, [])
  assert.deepEqual(conflicts, [])
})

test('an update to an id that is not in the data is reported and skipped', () => {
  const { applied, skipped } = applyUpdates(fixtureData(), [upd(sid(999), { summary: 'x' })])
  assert.deepEqual(applied, [])
  assert.equal(skipped.length, 1)
  assert.equal(skipped[0].id, sid(999))
  assert.match(skipped[0].why, /not in the data/)
})

test('set may not name id, reviews, draftSince, graph or a field the schema does not have', () => {
  const data = fixtureData()
  const target = firstBase(data)
  for (const field of ['id', 'reviews', 'draftSince', 'graph', 'colour']) {
    const { applied, skipped, data: out } = applyUpdates(data, [upd(target.id, { [field]: 'x' })])
    assert.deepEqual(applied, [], field)
    assert.equal(skipped.length, 1, field)
    assert.match(skipped[0].why, new RegExp(field))
    assert.deepEqual(find(out, target.id), target)
  }
})

test('one bad field skips the whole update, so nothing is half applied', () => {
  const data = fixtureData()
  const target = firstBase(data)
  const { data: out, applied } = applyUpdates(data, [upd(target.id, { summary: 'New.', graph: 'sunni' })])
  assert.deepEqual(applied, [])
  assert.equal(find(out, target.id).summary, target.summary)
})

test('two updates to the same field of one item from different files are a conflict and neither applies', () => {
  const data = fixtureData()
  const target = firstBase(data)
  const { data: out, applied, conflicts } = applyUpdates(data, [
    upd(target.id, { summary: 'One.' }, 'a.json'),
    upd(target.id, { summary: 'Two.' }, 'b.json'),
  ])
  assert.deepEqual(applied, [])
  assert.equal(conflicts.length, 1)
  assert.equal(conflicts[0].id, target.id)
  assert.equal(conflicts[0].field, 'summary')
  assert.deepEqual([...conflicts[0].files].sort(), ['a.json', 'b.json'])
  assert.equal(find(out, target.id).summary, target.summary)
})

test('updates to different fields of one item both apply', () => {
  const data = fixtureData()
  const target = firstBase(data)
  const { data: out, applied, conflicts } = applyUpdates(data, [
    upd(target.id, { summary: 'One.' }, 'a.json'),
    upd(target.id, { drawnFrom: ['safar-learn-about-islam', 'wf-tarbiyah', 'talimi-board-kzn'] }, 'b.json'),
  ])
  assert.deepEqual(conflicts, [])
  assert.equal(applied.length, 2)
  assert.equal(find(out, target.id).summary, 'One.')
  assert.equal(find(out, target.id).drawnFrom.length, 3)
})

test('a conflict on one field does not stop another field of the same item', () => {
  const data = fixtureData()
  const target = firstBase(data)
  const { data: out, applied, conflicts } = applyUpdates(data, [
    upd(target.id, { summary: 'One.', authority: null }, 'a.json'),
    upd(target.id, { summary: 'Two.' }, 'b.json'),
  ])
  assert.equal(conflicts.length, 1)
  assert.equal(applied.length, 1)
  assert.equal(find(out, target.id).summary, target.summary)
})

test('a link update may change strength and reason, a topic update its description', () => {
  const topics = [validTopic({ id: tid(1), ...arabic }), validTopic({ id: tid(2), ...arabic, name: 'Joins letters' })]
  const data = dataWithLinks(topics, validLink({ id: lid(1), topicId: tid(2), prerequisiteId: tid(1) }))
  const { data: out, applied } = applyUpdates(data, [
    upd(lid(1), { strength: 'soft', reason: 'It helps.' }),
    upd(tid(1), { description: 'A new description.' }),
  ])
  assert.equal(applied.length, 2)
  assert.equal(out.dependencies.dependencies[0].strength, 'soft')
  assert.equal(out.topics.topics[0].description, 'A new description.')
  assert.equal(applyUpdates(data, [upd(lid(1), { topicId: tid(1) })]).skipped.length, 1)
})

test('a changed item that carries a review keeps it and is reported as needing review again', () => {
  const data = fixtureData()
  const target = firstBase(data)
  target.reviews = { sunni: reviewOf(target, 'Sara Ahmed') }
  const { data: out, applied, needsReview } = applyUpdates(data, [upd(target.id, { summary: 'Changed.' })])
  assert.equal(applied.length, 1)
  assert.deepEqual(needsReview, [target.id])
  const after = find(out, target.id)
  assert.deepEqual(after.reviews, target.reviews)
  assert.notEqual(after.reviews.sunni.hash, hashOf(after))
})

test('a changed item with no review is not reported as needing review again', () => {
  const data = fixtureData()
  assert.deepEqual(applyUpdates(data, [upd(firstBase(data).id, { summary: 'Changed.' })]).needsReview, [])
})

test('an update that sets a field to the value it already has changes nothing and is not reported as needing review', () => {
  const data = fixtureData()
  const target = firstBase(data)
  target.reviews = { sunni: reviewOf(target, 'Sara Ahmed') }
  const { needsReview } = applyUpdates(data, [upd(target.id, { summary: target.summary })])
  assert.deepEqual(needsReview, [])
})

test('through the merge, an update that makes its item fail a rule is rolled back and reported', () => {
  const data = fixtureData()
  const target = firstBase(data)
  const result = mergeDrafts(data, { ...noDrafts, updates: [upd(target.id, { drawnFrom: [] })] })
  assert.deepEqual(result.applied, [])
  assert.equal(result.rolledBack.length, 1)
  assert.equal(result.rolledBack[0].id, target.id)
  assert.ok(result.rolledBack[0].why.some((w) => w.startsWith('O-05')))
  assert.deepEqual(find(result.data, target.id), target)
})

test('a rolled-back item is rolled back whole, but another item keeps its update', () => {
  const data = fixtureData()
  const [a, b] = data.outline.statements.filter((s) => s.graph === 'base' && s.subject === 'Arabic')
  const result = mergeDrafts(data, { ...noDrafts, updates: [
    upd(a.id, { summary: 'Fine.' }), upd(a.id, { drawnFrom: [] }, 'b.json'), upd(b.id, { summary: 'Also fine.' }),
  ] })
  assert.deepEqual(idsOf(result.rolledBack), [a.id])
  assert.equal(find(result.data, a.id).summary, a.summary)
  assert.equal(find(result.data, b.id).summary, 'Also fine.')
  assert.deepEqual(result.applied.map((x) => x.id), [b.id])
})

test('a failure the item already had is not blamed on the update', () => {
  const data = fixtureData()
  const target = firstBase(data)
  target.drawnFrom = []
  const result = mergeDrafts(data, { ...noDrafts, updates: [upd(target.id, { summary: 'Fine.' })] })
  assert.equal(result.applied.length, 1)
  assert.deepEqual(result.rolledBack, [])
})

test('a good update applies through the merge', () => {
  const data = fixtureData()
  const target = firstBase(data)
  const result = mergeDrafts(data, { ...noDrafts, updates: [upd(target.id, { summary: 'Better.' })] })
  assert.deepEqual(result.applied.map((a) => a.id), [target.id])
  assert.equal(find(result.data, target.id).summary, 'Better.')
  assert.deepEqual(result.rolledBack, [])
})

test('an update that gives an existing tradition statement a difference line is in place when a new shared statement is checked (O-06)', () => {
  const data = fixtureData()
  const strand = 'Health, animals and the environment'
  assert.equal(data.subjects.subjects.find((s) => s.name === 'Character').domains.find((d) => d.name === strand).home, 'both')
  const place = (graph) => ({ subject: 'Character', domain: strand, ageRangeStart: 10, ageRangeEnd: 12, graph })
  const oldBase = data.outline.statements.find((s) => s.subject === 'Character' && s.domain === strand && s.ageRangeStart === 10)
  const sunni = validStatement({ id: sid(801), ...place('sunni'), drawnFrom: ['safar-learn-about-islam', 'talimi-board-kzn'] })
  withStatements(data, ...data.outline.statements.filter((s) => s.id !== oldBase.id), sunni)
  const shared = validStatement({ id: sid(802), ...place('base') })
  const o06 = (d) => validateAll(d).failures.filter((f) => f.rule === 'O-06').length
  const withoutUpdate = mergeDrafts(data, { ...noDrafts, statements: [shared] })
  assert.equal(o06(withoutUpdate.data), 0)
  assert.deepEqual(idsOf(withoutUpdate.held), [shared.id])
  const result = mergeDrafts(data, {
    ...noDrafts, statements: [shared],
    updates: [upd(sunni.id, { difference: 'The Sunni notes add lessons on water and waste.' })],
  })
  assert.deepEqual(result.held, [])
  assert.deepEqual(idsOf(result.merged), [shared.id])
  assert.equal(o06(result.data), 0)
})

test('an update from not taught to taught is in place before new items are checked', () => {
  const data = fixtureData()
  const target = firstBase(data)
  Object.assign(target, { notTaught: true, summary: null })
  const result = mergeDrafts(data, { ...noDrafts, updates: [upd(target.id, { notTaught: false, summary: 'Names the letters.' })] })
  assert.equal(find(result.data, target.id).notTaught, false)
  assert.equal(result.applied.length, 1)
})

test('the update folders are read: an array, or an object with updates, and each is named by its file', () => {
  const root = mkdtempSync(join(tmpdir(), 'bwt-'))
  mkdirSync(join(root, 'drafts/outline-updates'), { recursive: true })
  mkdirSync(join(root, 'drafts/topic-updates'), { recursive: true })
  const write = (f, v) => writeFileSync(join(root, 'drafts', f), JSON.stringify(v))
  write('outline-updates/a.json', [{ id: sid(1), set: { summary: 'x' }, why: 'y' }])
  write('outline-updates/b.json', { _note: 'n', updates: [{ id: sid(2), set: { summary: 'z' }, why: 'y' }] })
  write('topic-updates/t.json', [{ id: tid(1), set: { name: 'q' }, why: 'y' }])
  write('SUPERSEDED.json', { superseded: [{ id: sid(3), by: sid(4), why: 'r' }] })
  const drafts = loadDrafts(root)
  assert.deepEqual(drafts.updates.map((u) => [u.id, u.file]), [
    [sid(1), 'outline-updates/a.json'], [sid(2), 'outline-updates/b.json'], [tid(1), 'topic-updates/t.json'],
  ])
  assert.deepEqual(drafts.superseded.map((s) => s.id), [sid(3)])
})

test('a missing SUPERSEDED.json or update folder reads as empty', () => {
  const drafts = loadDrafts(mkdtempSync(join(tmpdir(), 'bwt-')))
  assert.deepEqual(drafts.updates, [])
  assert.deepEqual(drafts.superseded, [])
})

// ---------- superseded drafts ----------

const dataWithGaps = () => {
  const data = fixtureData()
  return withStatements(data, ...data.outline.statements.filter((s) => !(s.domain === 'Vocabulary' && s.ageRangeStart === 6)))
}
const vocab = (id, extra = {}) =>
  validStatement({ id, subject: 'Arabic', domain: 'Vocabulary', ageRangeStart: 6, ageRangeEnd: 7, ...extra })

test('a draft listed as superseded is ignored: not merged, not held', () => {
  const result = mergeDrafts(dataWithGaps(), {
    ...noDrafts, statements: [vocab(sid(901), { drawnFrom: [] }), vocab(sid(902))],
    superseded: [{ id: sid(901), by: sid(902), why: 'replaced' }],
  })
  assert.deepEqual(idsOf(result.merged), [sid(902)])
  assert.deepEqual(result.held, [])
  assert.deepEqual(idsOf(result.superseded), [sid(901)])
})

test('a superseded draft no longer holds its replacement back as a duplicate place (O-01)', () => {
  const drafts = { ...noDrafts, statements: [vocab(sid(901)), vocab(sid(902))] }
  assert.ok(mergeDrafts(dataWithGaps(), drafts).held.length > 0)
  const result = mergeDrafts(dataWithGaps(), { ...drafts, superseded: [{ id: sid(901), by: sid(902), why: 'r' }] })
  assert.deepEqual(result.held, [])
  assert.deepEqual(idsOf(result.merged), [sid(902)])
})

test('a superseded entry that names no draft, or whose replacement exists nowhere, is reported', () => {
  const result = mergeDrafts(dataWithGaps(), {
    ...noDrafts, statements: [vocab(sid(901))],
    superseded: [{ id: sid(901), by: sid(950), why: 'r' }, { id: sid(951), by: firstBase(dataWithGaps()).id, why: 'r' }],
  })
  assert.deepEqual(idsOf(result.supersededProblems).sort(), [sid(901), sid(951)].sort())
  assert.match(result.supersededProblems.find((p) => p.id === sid(951)).why, /nothing to retire/)
})
