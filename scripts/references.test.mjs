// Tests for references whose document states no tradition, for sources that share one
// voice, and for the date a reference was read (rules S-01, O-05, O-08 and O-09 of validate.mjs).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkOutline, checkShape } from './validate.mjs'
import { fixtureData, hasRule, validTopic, withTopics } from './test-fixtures.mjs'

const baseData = fixtureData()
const firstId = (test) => baseData.outline.statements.find(test).id

// The complete outline with one statement changed, and extra references added.
function build(id, patch, ...refs) {
  const data = fixtureData()
  if (id) Object.assign(data.outline.statements.find((s) => s.id === id), patch)
  data.references.references.push(...refs)
  return data
}
const ref = (slug, extra = {}) => ({
  slug, title: slug, publisher: null, url: `https://example.org/${slug}`, tradition: 'not-stated', authority: null,
  rights: 'Not recorded.', permission: { state: 'none', date: null }, role: 'read', usedFor: [], ...extra,
})
const sunniRef = (slug, extra = {}) => ref(slug, { tradition: 'sunni', usedFor: ['sunni'], publisher: slug, ...extra })

test('S-01: a reference may say that its document states no tradition, and nothing else new', () => {
  const shape = (extra) => checkShape(build(null, {}, ref('x-ref', extra)))
  assert.ok(!hasRule(shape({}), 'S-01'))
  assert.ok(hasRule(shape({ tradition: 'hanafi' }), 'S-01'))
  assert.ok(!hasRule(shape({ dateRead: '2026-11-21', sameVoiceAs: 'wf-tarbiyah' }), 'S-01'))
  assert.ok(hasRule(shape({ dateRead: '2026-02-31' }), 'S-01'), 'dateRead must be on the calendar')
  assert.ok(hasRule(shape({ dateRead: 'yesterday' }), 'S-01'))
  assert.ok(hasRule(shape({ sameVoiceAs: 'Not A Slug' }), 'S-01'))
})

test('S-01: usedFor is required, holds only sunni and shia, and has no repeats', () => {
  const shape = (extra) => checkShape(build(null, {}, ref('x-ref', extra)))
  assert.ok(!hasRule(shape({ usedFor: [] }), 'S-01'))
  assert.ok(!hasRule(shape({ usedFor: ['sunni', 'shia'] }), 'S-01'))
  assert.ok(hasRule(shape({ usedFor: ['hanafi'] }), 'S-01'))
  assert.ok(hasRule(shape({ usedFor: 'sunni' }), 'S-01'))
  const missing = build(null, {}, ref('x-ref'))
  delete missing.references.references.at(-1).usedFor
  assert.ok(hasRule(checkShape(missing), 'S-01'), 'usedFor is required')
  assert.ok(hasRule(checkOutline(build(null, {}, ref('x-ref', { usedFor: ['sunni', 'sunni'] }))), 'O-08'), 'a repeat fails')
})

test('O-08: a reference that states a tradition is used for that one tradition only', () => {
  const check = (extra) => checkOutline(build(null, {}, sunniRef('s-two', extra)))
  assert.ok(!hasRule(check({}), 'O-08'))
  assert.ok(hasRule(check({ usedFor: [] }), 'O-08'))
  assert.ok(hasRule(check({ usedFor: ['shia'] }), 'O-08'))
  assert.ok(hasRule(check({ usedFor: ['sunni', 'shia'] }), 'O-08'))
  const shia = checkOutline(build(null, {}, ref('s-three', { tradition: 'shia', usedFor: ['shia'] })))
  assert.ok(!shia.failures.some((f) => f.rule === 'O-08'))
})

test('O-08: a reference that states no tradition may be used for either, both or neither', () => {
  for (const usedFor of [[], ['sunni'], ['shia'], ['sunni', 'shia']]) {
    assert.ok(!hasRule(checkOutline(build(null, {}, ref('free-ref', { usedFor }))), 'O-08'))
  }
})

test('the real references: every one has a consistent usedFor', () => {
  for (const r of baseData.references.references) {
    assert.ok(Array.isArray(r.usedFor), r.slug)
    if (r.tradition !== 'not-stated') assert.deepEqual(r.usedFor, [r.tradition], r.slug)
  }
})

test('O-05: a tradition statement may not draw on a reference not used for its tradition', () => {
  const id = firstId((s) => s.graph === 'sunni')
  const fails = (extra) => checkOutline(build(id, { drawnFrom: ['safar-learn-about-islam', 'nobody-says'] }, ref('nobody-says', extra)))
    .failures.some((f) => f.rule === 'O-05' && f.id === id && /not used for the sunni view/.test(f.message))
  assert.equal(fails({ usedFor: [] }), true, 'used for neither')
  assert.equal(fails({ usedFor: ['shia'] }), true, 'used for the other side')
  assert.equal(fails({ usedFor: ['sunni'] }), false, 'used for sunni, though its document states none')
  assert.equal(fails({ usedFor: ['sunni', 'shia'] }), false)
})

test('O-05: a shia statement draws on a reference used for shia, and not on one used for sunni only', () => {
  const id = firstId((s) => s.graph === 'shia')
  const fails = (usedFor) => checkOutline(build(id, { drawnFrom: ['wf-tarbiyah', 'nobody-says'] }, ref('nobody-says', { usedFor })))
    .failures.some((f) => f.rule === 'O-05' && f.id === id && /not used for the shia view/.test(f.message))
  assert.equal(fails(['sunni']), true)
  assert.equal(fails(['shia']), false)
})

test('O-05: a base statement may draw on a reference whose tradition is not stated', () => {
  const id = firstId((s) => s.graph === 'base')
  const data = build(id, { drawnFrom: ['safar-learn-about-islam', 'wf-tarbiyah', 'nobody-says'] }, ref('nobody-says'))
  assert.ok(!hasRule(checkOutline(data), 'O-05'))
})

test('O-05: sources that share one voice count as one, so two of them are still flagged', () => {
  const id = firstId((s) => s.graph === 'sunni')
  const flagged = (extra) => checkOutline(
    build(id, { drawnFrom: ['school-a', 'school-b'] }, sunniRef('school-a'), sunniRef('school-b', extra)),
  ).warnings.some((w) => w.rule === 'O-05' && w.id === id)
  assert.equal(flagged({}), false, 'two independent publishers: no warning')
  assert.equal(flagged({ sameVoiceAs: 'school-a' }), true, 'one voice: flagged')
})

test('O-05: a shared voice is followed along a chain', () => {
  const id = firstId((s) => s.graph === 'sunni')
  const data = build(
    id, { drawnFrom: ['school-a', 'school-c'] },
    sunniRef('school-a'), sunniRef('school-b', { sameVoiceAs: 'school-a' }), sunniRef('school-c', { sameVoiceAs: 'school-b' }),
  )
  assert.ok(checkOutline(data).warnings.some((w) => w.rule === 'O-05' && w.id === id))
})

test('O-09: sameVoiceAs must name another reference in the file', () => {
  const check = (extra) => checkOutline(build(null, {}, ref('lone', extra)))
  assert.ok(!hasRule(check({}), 'O-09'))
  assert.ok(hasRule(check({ sameVoiceAs: 'no-such-one' }), 'O-09'))
  assert.ok(hasRule(check({ sameVoiceAs: 'lone' }), 'O-09'))
  assert.ok(!hasRule(check({ sameVoiceAs: 'wf-tarbiyah' }), 'O-09'))
})

test('O-09: a ring of sameVoiceAs does not hang the check', () => {
  const data = build(null, {}, ref('a-one', { sameVoiceAs: 'a-two' }), ref('a-two', { sameVoiceAs: 'a-one' }))
  assert.ok(hasRule(checkOutline(data), 'O-09'))
})

test('O-05: a base statement drawing on one side only is already a failure, not a second warning', () => {
  const id = firstId((s) => s.graph === 'base' && s.subject !== 'Arabic')
  const sunniOnly = checkOutline(build(id, { drawnFrom: ['safar-learn-about-islam'] }))
  assert.ok(sunniOnly.failures.some((f) => f.rule === 'O-05' && f.id === id && /no shia reference/.test(f.message)))
  const both = checkOutline(build(id, { drawnFrom: ['safar-learn-about-islam', 'wf-tarbiyah'] }))
  assert.ok(!both.failures.some((f) => f.rule === 'O-05' && f.id === id))
  const viaAssignment = checkOutline(build(id, { drawnFrom: ['safar-learn-about-islam', 'shia-free'] }, ref('shia-free', { usedFor: ['shia'] })))
  assert.ok(!viaAssignment.failures.some((f) => f.rule === 'O-05' && f.id === id), 'usedFor counts for a not-stated reference')
})

// ---- topics: an optional drawnFrom (rules S-11, S-12, S-13) ----
const withTopic = (topic, ...refs) => withTopics(build(null, {}, ...refs), topic)
const shapeRules = (data) => checkShape(data).failures.map((f) => f.rule)

test('S-11/S-12/S-13: a topic with no drawnFrom, or an empty one, fails validation', () => {
  const missing = validTopic()
  delete missing.drawnFrom
  assert.ok(shapeRules(withTopic(missing)).some((r) => ['S-01', 'S-13'].includes(r)))
  assert.ok(shapeRules(withTopic(validTopic({ drawnFrom: [] }))).some((r) => ['S-01', 'S-13'].includes(r)))
})

test('S-01: a topic drawnFrom is an array of non-empty strings', () => {
  assert.ok(hasRule(checkShape(withTopic(validTopic({ drawnFrom: 'safar-learn-about-islam' }))), 'S-01'))
  assert.ok(hasRule(checkShape(withTopic(validTopic({ drawnFrom: [''] }))), 'S-01'))
})

test('S-11: every slug in a topic drawnFrom is a registered reference', () => {
  assert.ok(shapeRules(withTopic(validTopic({ drawnFrom: ['safar-learn-about-islam', 'wf-tarbiyah', 'no-such'] }))).includes('S-11'))
  assert.ok(!shapeRules(withTopic(validTopic({ drawnFrom: ['safar-learn-about-islam', 'wf-tarbiyah'] }))).includes('S-11'))
})

test('S-12: a sunni or shia topic draws only on references used for its tradition', () => {
  const fails = (graph, usedFor) => checkShape(withTopic(validTopic({ graph, drawnFrom: ['x-ref'] }), ref('x-ref', { usedFor })))
    .failures.some((f) => f.rule === 'S-12')
  assert.equal(fails('sunni', []), true)
  assert.equal(fails('sunni', ['shia']), true)
  assert.equal(fails('sunni', ['sunni']), false)
  assert.equal(fails('shia', ['sunni']), true)
  assert.equal(fails('shia', ['shia', 'sunni']), false)
})

test('S-13: a base topic draws on at least one reference used for each side', () => {
  const fails = (drawnFrom, ...refs) => checkShape(withTopic(validTopic({ drawnFrom, subject: "Qur'an and Hadith", domain: 'Reciting' }), ...refs)).failures.some((f) => f.rule === 'S-13')
  assert.equal(fails(['safar-learn-about-islam']), true, 'one side only')
  assert.equal(fails(['safar-learn-about-islam', 'wf-tarbiyah']), false)
  assert.equal(fails(['safar-learn-about-islam', 'x-ref'], ref('x-ref', { usedFor: ['shia'] })), false, 'usedFor counts')
  assert.equal(fails(['x-ref', 'y-ref'], ref('x-ref'), ref('y-ref')), true, 'neutral references count for neither')
})
