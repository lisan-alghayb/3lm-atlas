// Tests for the review rules R-01 to R-06 of validate.mjs.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkReview } from './validate.mjs'
import {
  dataWithTopics, dataWithLinks, fixtureData, withStatements, validTopic, validStatement, validLink,
  reviewOf, tid, lid, hasRule, rulesOf, warningRulesOf,
} from './test-fixtures.mjs'

const seerah = { subject: 'History', domain: 'Seerah' }
// A topic in a tradition's graph with its own tradition's review attached.
function reviewedTopic(graph, by, overrides = {}) {
  const topic = validTopic({ ...seerah, graph })
  topic.reviews = { [graph]: reviewOf(topic, by, overrides) }
  return topic
}
const failuresOf = (...topics) => checkReview(dataWithTopics(...topics))

test('a current review by a listed reviewer passes every review rule', () => {
  const report = failuresOf(reviewedTopic('sunni', 'Sara Ahmed'))
  assert.deepEqual(report.failures, [])
  assert.deepEqual(report.warnings, [])
})

test('R-01: the reviewer must be in reviewers.json', () => {
  assert.deepEqual(rulesOf(failuresOf(reviewedTopic('sunni', 'Nobody Known'))), ['R-01'])
})

test('R-01: the reviewer must list the tradition the record is filed under', () => {
  assert.deepEqual(rulesOf(failuresOf(reviewedTopic('sunni', 'Ali Rezai'))), ['R-01'])
})

test('R-01: a name that matches the model pattern is refused', () => {
  for (const name of ['Claude', 'GPT', 'Study Bot', 'jev', 'Language Model']) {
    const data = dataWithTopics(reviewedTopic('sunni', name))
    data.reviewers.reviewers.push({ name, traditions: ['sunni'], since: '2026-11-01' })
    assert.ok(hasRule(checkReview(data), 'R-01'), name)
  }
  // A name that merely contains the letters is fine.
  const data = dataWithTopics(reviewedTopic('sunni', 'Mailbox Hamid'))
  data.reviewers.reviewers.push({ name: 'Mailbox Hamid', traditions: ['sunni'], since: '2026-11-01' })
  assert.deepEqual(checkReview(data).failures, [])
})

test('R-02: the review date must be a real date', () => {
  assert.deepEqual(rulesOf(failuresOf(reviewedTopic('sunni', 'Sara Ahmed', { on: '2026-13-01' }))), ['R-02'])
  assert.deepEqual(rulesOf(failuresOf(reviewedTopic('sunni', 'Sara Ahmed', { on: '2026-02-30' }))), ['R-02'])
})

test('R-02: checks has at least one entry', () => {
  assert.deepEqual(rulesOf(failuresOf(reviewedTopic('sunni', 'Sara Ahmed', { checks: [] }))), ['R-02'])
})

test('R-02: objected and withdrawn need a reason', () => {
  assert.deepEqual(rulesOf(failuresOf(reviewedTopic('sunni', 'Sara Ahmed', { status: 'withdrawn' }))), ['R-02'])
  assert.deepEqual(rulesOf(failuresOf(reviewedTopic('sunni', 'Sara Ahmed', { status: 'objected' }))), ['R-02'])
  const withReason = reviewedTopic('sunni', 'Sara Ahmed', { status: 'withdrawn', reason: 'Wording is unclear.' })
  assert.deepEqual(failuresOf(withReason).failures, [])
})

test('R-03: a stale hash is a warning, not a failure', () => {
  const topic = reviewedTopic('shia', 'Ali Rezai')
  topic.name = 'A new name after the review'
  const report = failuresOf(topic)
  assert.deepEqual(report.failures, [])
  assert.deepEqual(warningRulesOf(report), ['R-03'])
})

test('R-04: a tradition item carries only its own tradition review', () => {
  const topic = validTopic({ ...seerah, graph: 'sunni' })
  topic.reviews = { shia: reviewOf(topic, 'Ali Rezai') }
  assert.deepEqual(rulesOf(failuresOf(topic)), ['R-04'])
  const shiaTopic = validTopic({ ...seerah, graph: 'shia' })
  shiaTopic.reviews = { sunni: reviewOf(shiaTopic, 'Sara Ahmed') }
  assert.deepEqual(rulesOf(failuresOf(shiaTopic)), ['R-04'])
})

test('R-04: a base item may carry both reviews', () => {
  const topic = validTopic({ ...seerah, graph: 'base' })
  topic.reviews = { sunni: reviewOf(topic, 'Sara Ahmed'), shia: reviewOf(topic, 'Ali Rezai') }
  assert.deepEqual(failuresOf(topic).failures, [])
})

test('R-04 and R-05 apply to statements and links too', () => {
  const stmt = validStatement({ graph: 'base' })
  stmt.reviews = { shia: reviewOf(stmt, 'Ali Rezai', { status: 'objected', reason: 'Not shared.' }) }
  assert.ok(hasRule(checkReview(withStatements(fixtureData(), stmt)), 'R-05'))
  const a = validTopic({ id: tid(1) })
  const b = validTopic({ id: tid(2) })
  const link = validLink({ graph: 'base' })
  link.reviews = { sunni: reviewOf(link, 'Sara Ahmed', { status: 'objected', reason: 'Wrong order.' }) }
  assert.ok(hasRule(checkReview(dataWithLinks([a, b], link)), 'R-05'))
  void lid
})

test('R-05: a base item with a current objection from either tradition fails', () => {
  for (const [by, tradition] of [['Sara Ahmed', 'sunni'], ['Ali Rezai', 'shia']]) {
    const topic = validTopic({ ...seerah, graph: 'base' })
    topic.reviews = { [tradition]: reviewOf(topic, by, { status: 'objected', reason: 'This is not shared.' }) }
    const report = failuresOf(topic)
    assert.deepEqual(rulesOf(report), ['R-05'])
    assert.match(report.failures[0].message, /moved out of the shared base/)
  }
})

test('R-05: a stale objection is only a warning', () => {
  const topic = validTopic({ ...seerah, graph: 'base' })
  topic.reviews = { sunni: reviewOf(topic, 'Sara Ahmed', { status: 'objected', reason: 'Not shared.' }) }
  topic.name = 'Changed after the objection'
  const report = failuresOf(topic)
  assert.deepEqual(report.failures, [])
  assert.deepEqual(warningRulesOf(report), ['R-03'])
})

test('R-06: counterparts are topics of other traditions that point back (1-to-1 and M-to-N)', () => {
  const sunni = validTopic({ id: tid(1), ...seerah, graph: 'sunni', counterparts: [tid(2)], difference: 'Differs.' })
  const shia = validTopic({ id: tid(2), ...seerah, graph: 'shia', counterparts: [tid(1)], difference: 'Differs.' })
  assert.deepEqual(failuresOf(sunni, shia).failures, [])
  // 1-to-2 M-to-N counterpart relationship also passes when symmetric.
  const shiaB = validTopic({ id: tid(4), ...seerah, graph: 'shia', counterparts: [tid(1)], difference: 'Second part.' })
  sunni.counterparts = [tid(2), tid(4)]
  assert.deepEqual(failuresOf(sunni, shia, shiaB).failures, [])
  // Does not point back.
  sunni.counterparts = [tid(2)]
  shia.counterparts = []
  assert.deepEqual(rulesOf(failuresOf(sunni, shia)), ['R-06'])
  // Points at a topic that does not exist.
  shia.counterparts = [tid(1)]
  sunni.counterparts = [tid(55)]
  assert.ok(hasRule(failuresOf(sunni, shia), 'R-06'))
  // Points at a topic of the same tradition.
  const other = validTopic({ id: tid(3), ...seerah, graph: 'sunni', counterparts: [tid(1)], difference: 'Differs.' })
  sunni.counterparts = [tid(3)]
  assert.ok(hasRule(failuresOf(sunni, shia, other), 'R-06'))
})
