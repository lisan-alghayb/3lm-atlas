// Tests for the shape rules S-01 to S-10 of validate.mjs.
// Each test breaks one thing in an otherwise valid fixture and checks that the
// rule id is reported, then (where it helps) that the corrected fixture passes.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkShape, validateAll } from './validate.mjs'
import {
  fixtureData, dataWithTopics, dataWithLinks, withStatements, withTopics,
  validTopic, validStatement, validLink, validClaim, tid, sid, lid, hasRule, rulesOf,
} from './test-fixtures.mjs'

test('a valid fixture passes every rule', () => {
  const data = dataWithLinks(
    [validTopic({ id: tid(1) }), validTopic({ id: tid(2) })],
    validLink(),
  )
  const report = validateAll(data)
  assert.deepEqual(report.failures, [])
  assert.deepEqual(report.warnings, [])
})

test('S-01: a record that breaks its schema is reported', () => {
  const bad = dataWithTopics(validTopic({ type: 'NOT_A_TYPE' }))
  assert.ok(hasRule(checkShape(bad), 'S-01'))
  assert.ok(!hasRule(checkShape(dataWithTopics(validTopic())), 'S-01'))
})

test('S-01: a date that is not on the calendar is reported', () => {
  const bad = dataWithTopics(validTopic({ draftSince: { sunni: '2026-02-31' } }))
  assert.ok(hasRule(checkShape(bad), 'S-01'))
  const fine = dataWithTopics(validTopic({ draftSince: { sunni: '2026-02-28' } }))
  assert.ok(!hasRule(checkShape(fine), 'S-01'))
})

test('S-02: counts must equal the number of records', () => {
  const bad = dataWithTopics(validTopic())
  bad.topics.topicCount = 5
  assert.deepEqual(rulesOf(checkShape(bad)), ['S-02'])
  const badEdges = dataWithLinks([validTopic({ id: tid(1) }), validTopic({ id: tid(2) })], validLink())
  badEdges.dependencies.edgeCount = 0
  assert.deepEqual(rulesOf(checkShape(badEdges)), ['S-02'])
  const badStatements = fixtureData()
  badStatements.outline.statementCount += 1
  assert.deepEqual(rulesOf(checkShape(badStatements)), ['S-02'])
  assert.deepEqual(checkShape(dataWithTopics(validTopic())).failures, [])
})

test('S-03: a repeated id is reported once for the second use', () => {
  const bad = dataWithTopics(validTopic({ id: tid(1) }), validTopic({ id: tid(1) }))
  assert.deepEqual(rulesOf(checkShape(bad)), ['S-03'])
})

test('S-03: an id with the wrong prefix or length is reported', () => {
  const badStatement = withStatements(fixtureData(), validStatement({ id: 'bo_short' }))
  assert.ok(hasRule(checkShape(badStatement), 'S-03'))
  const badTopic = dataWithTopics(validTopic({ id: 'bo_0000000001' }))
  assert.ok(hasRule(checkShape(badTopic), 'S-03'))
  const badLink = dataWithLinks([validTopic({ id: tid(1) }), validTopic({ id: tid(2) })], validLink({ id: 'bt_0000000009' }))
  assert.ok(hasRule(checkShape(badLink), 'S-03'))
})

test('S-04: an unknown subject or strand is reported', () => {
  assert.ok(hasRule(checkShape(dataWithTopics(validTopic({ subject: 'Cooking' }))), 'S-04'))
  assert.ok(hasRule(checkShape(dataWithTopics(validTopic({ domain: 'Frying' }))), 'S-04'))
  const stmt = withStatements(fixtureData(), validStatement({ domain: 'Frying' }))
  assert.ok(hasRule(checkShape(stmt), 'S-04'))
  // A real strand that belongs to a different subject is also unknown.
  assert.ok(hasRule(checkShape(dataWithTopics(validTopic({ subject: 'History' }))), 'S-04'))
})

test('S-05: a graph that disagrees with the strand home is reported', () => {
  // Arabic / Reading the script is base only.
  assert.ok(hasRule(checkShape(dataWithTopics(validTopic({ graph: 'sunni' }))), 'S-05'))
  // History / Later history is tradition only.
  const later = { subject: 'History', domain: 'Later history' }
  assert.ok(hasRule(checkShape(dataWithTopics(validTopic({ ...later, graph: 'base' }))), 'S-05'))
  assert.ok(!hasRule(checkShape(dataWithTopics(validTopic({ ...later, graph: 'shia' }))), 'S-05'))
  // History / Seerah is both: any graph.
  for (const graph of ['base', 'sunni', 'shia']) {
    const seerah = validTopic({ subject: 'History', domain: 'Seerah', graph })
    assert.ok(!hasRule(checkShape(dataWithTopics(seerah)), 'S-05'))
  }
  const stmt = withStatements(fixtureData(), validStatement({ graph: 'shia' }))
  assert.ok(hasRule(checkShape(stmt), 'S-05'))
})

test('S-06: topic ages must be ordered and inside 6 to 12', () => {
  assert.deepEqual(rulesOf(checkShape(dataWithTopics(validTopic({ ageRangeStart: 9, ageRangeEnd: 8 })))), ['S-06'])
  assert.ok(hasRule(checkShape(dataWithTopics(validTopic({ ageRangeStart: 5, ageRangeEnd: 7 }))), 'S-06'))
  assert.ok(hasRule(checkShape(dataWithTopics(validTopic({ ageRangeStart: 6, ageRangeEnd: 13 }))), 'S-06'))
  // A topic may span any range, even across bands.
  assert.deepEqual(checkShape(dataWithTopics(validTopic({ ageRangeStart: 6, ageRangeEnd: 12 }))).failures, [])
})

test('S-06: a statement must cover exactly one age band', () => {
  const crossing = withStatements(fixtureData(), validStatement({ ageRangeStart: 6, ageRangeEnd: 8 }))
  assert.deepEqual(rulesOf(checkShape(crossing)), ['S-06'])
  const oneBand = withStatements(fixtureData(), validStatement({ ageRangeStart: 10, ageRangeEnd: 12 }))
  assert.deepEqual(checkShape(oneBand).failures, [])
})

test('S-06: ages given for one tradition are checked too', () => {
  const bad = dataWithTopics(validTopic({ ageRangeStart: 6, ageRangeEnd: 12, agesByTradition: { sunni: { start: 9, end: 7 } } }))
  assert.deepEqual(rulesOf(checkShape(bad)), ['S-06'])
  const outOfEnvelope = dataWithTopics(validTopic({ ageRangeStart: 8, ageRangeEnd: 9, agesByTradition: { shia: { start: 6, end: 9 } } }))
  assert.deepEqual(rulesOf(checkShape(outOfEnvelope)), ['S-06'])
})

test('S-07: a topic needs 2 to 5 evidence entries, a description and a prompt', () => {
  assert.ok(hasRule(checkShape(dataWithTopics(validTopic({ evidence: ['one'] }))), 'S-07'))
  assert.ok(hasRule(checkShape(dataWithTopics(validTopic({ evidence: [] }))), 'S-07'))
  assert.deepEqual(checkShape(dataWithTopics(validTopic({ evidence: ['one', 'two'] }))).failures, [])
  assert.ok(hasRule(checkShape(dataWithTopics(validTopic({ evidence: ['1', '2', '3', '4', '5', '6'] }))), 'S-07'))
  assert.ok(hasRule(checkShape(dataWithTopics(validTopic({ description: '   ' }))), 'S-07'))
  assert.ok(hasRule(checkShape(dataWithTopics(validTopic({ assessmentPrompt: '' }))), 'S-07'))
  assert.deepEqual(checkShape(dataWithTopics(validTopic({ evidence: ['1', '2', '3', '4', '5'] }))).failures, [])
})

test('S-08: ages by tradition only on a base topic', () => {
  const ages = { sunni: { start: 6, end: 7 } }
  const onTradition = validTopic({ subject: 'History', domain: 'Seerah', graph: 'sunni', agesByTradition: ages })
  assert.deepEqual(rulesOf(checkShape(dataWithTopics(onTradition))), ['S-08'])
  const onBase = validTopic({ subject: 'History', domain: 'Seerah', graph: 'base', agesByTradition: ages })
  assert.deepEqual(checkShape(dataWithTopics(onBase)).failures, [])
})

test('S-09: a retired id may not appear in the data', () => {
  const data = dataWithTopics(validTopic({ id: tid(1) }))
  data.retired.retired = [{ id: tid(1), retiredIn: 'v0.2', reason: 'Moved to the two graphs.', replacedBy: [] }]
  assert.deepEqual(rulesOf(checkShape(data)), ['S-09'])
  data.retired.retired[0].id = tid(7)
  assert.deepEqual(checkShape(data).failures, [])
})

test('S-09: an id in the last release must still exist or be retired', () => {
  const data = dataWithTopics(validTopic({ id: tid(1) }))
  data.releasedIds = [tid(1), tid(9)]
  const report = checkShape(data)
  assert.deepEqual(rulesOf(report), ['S-09'])
  assert.ok(report.failures[0].message.includes(tid(9)) || report.failures[0].id === tid(9))
  data.retired.retired = [{ id: tid(9), retiredIn: 'v0.2', reason: 'Replaced.', replacedBy: [tid(1)] }]
  assert.deepEqual(checkShape(data).failures, [])
  data.releasedIds = null
  data.retired.retired = []
  assert.deepEqual(checkShape(data).failures, [])
})

test('S-10: a link graph must agree with its two topics', () => {
  const seerah = { subject: 'History', domain: 'Seerah' }
  const topics = [validTopic({ id: tid(1) }), validTopic({ id: tid(2), ...seerah, graph: 'sunni' })]
  // Base prerequisite of a sunni topic: the link belongs to sunni.
  assert.deepEqual(rulesOf(checkShape(dataWithLinks(topics, validLink({ topicId: tid(2), prerequisiteId: tid(1), graph: 'base' })))), ['S-10'])
  assert.deepEqual(checkShape(dataWithLinks(topics, validLink({ topicId: tid(2), prerequisiteId: tid(1), graph: 'sunni' }))).failures, [])
  // Two base topics: the link is base.
  const bases = [validTopic({ id: tid(1) }), validTopic({ id: tid(2) })]
  assert.deepEqual(rulesOf(checkShape(dataWithLinks(bases, validLink({ graph: 'shia' })))), ['S-10'])
})

test('rules do not crash when a file is empty or missing', () => {
  const report = validateAll({ schemas: {} })
  assert.ok(Array.isArray(report.failures))
  withTopics(fixtureData(), validTopic({ claims: [validClaim()] }))
})
