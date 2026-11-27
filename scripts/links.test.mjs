// Tests for the link rules L-01 to L-05 of validate.mjs.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkLinks } from './validate.mjs'
import { dataWithLinks, validTopic, validLink, tid, lid, rulesOf, hasRule } from './test-fixtures.mjs'

const seerah = { subject: 'History', domain: 'Seerah' }
const two = () => [validTopic({ id: tid(1) }), validTopic({ id: tid(2) })]

test('a valid link passes every link rule', () => {
  assert.deepEqual(checkLinks(dataWithLinks(two(), validLink())).failures, [])
})

test('L-01: both ends must exist', () => {
  const missingEnd = validLink({ prerequisiteId: tid(77) })
  assert.deepEqual(rulesOf(checkLinks(dataWithLinks(two(), missingEnd))), ['L-01'])
  const missingStart = validLink({ topicId: tid(88) })
  assert.deepEqual(rulesOf(checkLinks(dataWithLinks(two(), missingStart))), ['L-01'])
})

test('L-01: a topic does not stand on itself', () => {
  const self = validLink({ topicId: tid(1), prerequisiteId: tid(1) })
  const report = checkLinks(dataWithLinks(two(), self))
  assert.ok(hasRule(report, 'L-01'))
})

test('L-02: strength is hard or soft', () => {
  assert.ok(hasRule(checkLinks(dataWithLinks(two(), validLink({ strength: 'medium' }))), 'L-02'))
  assert.ok(!hasRule(checkLinks(dataWithLinks(two(), validLink({ strength: 'soft' }))), 'L-02'))
})

test('L-03: a reason is present and not empty', () => {
  assert.ok(hasRule(checkLinks(dataWithLinks(two(), validLink({ reason: '   ' }))), 'L-03'))
  assert.ok(hasRule(checkLinks(dataWithLinks(two(), validLink({ reason: null }))), 'L-03'))
})

test('L-04: a loop over hard and soft links together is reported', () => {
  const topics = [...two(), validTopic({ id: tid(3) })]
  const links = [
    validLink({ id: lid(1), topicId: tid(1), prerequisiteId: tid(2) }),
    validLink({ id: lid(2), topicId: tid(2), prerequisiteId: tid(3), strength: 'soft' }),
    validLink({ id: lid(3), topicId: tid(3), prerequisiteId: tid(1) }),
  ]
  const report = checkLinks(dataWithLinks(topics, ...links))
  assert.deepEqual(rulesOf(report), ['L-04'])
  assert.ok(report.failures[0].message.includes(tid(3)))
  assert.deepEqual(checkLinks(dataWithLinks(topics, ...links.slice(0, 2))).failures, [])
})

test('L-05: a base topic stands only on base topics', () => {
  const topics = [validTopic({ id: tid(1), ...seerah, graph: 'sunni' }), validTopic({ id: tid(2) })]
  const link = validLink({ topicId: tid(2), prerequisiteId: tid(1), graph: 'sunni' })
  assert.ok(hasRule(checkLinks(dataWithLinks(topics, link)), 'L-05'))
})

test('L-05: a tradition topic may stand on base or its own tradition', () => {
  const sunniA = validTopic({ id: tid(1), ...seerah, graph: 'sunni' })
  const sunniB = validTopic({ id: tid(2), ...seerah, graph: 'sunni' })
  const base = validTopic({ id: tid(3) })
  const onBase = validLink({ id: lid(1), topicId: tid(1), prerequisiteId: tid(3), graph: 'sunni' })
  const onOwn = validLink({ id: lid(2), topicId: tid(2), prerequisiteId: tid(1), graph: 'sunni' })
  assert.deepEqual(checkLinks(dataWithLinks([sunniA, sunniB, base], onBase, onOwn)).failures, [])
})

test('L-05: no link crosses between traditions', () => {
  const sunni = validTopic({ id: tid(1), ...seerah, graph: 'sunni' })
  const shia = validTopic({ id: tid(2), ...seerah, graph: 'shia' })
  const cross = validLink({ topicId: tid(2), prerequisiteId: tid(1), graph: 'shia' })
  assert.ok(hasRule(checkLinks(dataWithLinks([sunni, shia], cross)), 'L-05'))
})
