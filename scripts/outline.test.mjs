// Tests for the outline rules O-01 to O-07 of validate.mjs.
// Each test breaks one thing in a complete, valid outline and checks the rule id.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkOutline } from './validate.mjs'
import {
  fixtureData, dataWithTopics, withStatements, validStatement, validTopic, tid, sid,
  hasRule, rulesOf,
} from './test-fixtures.mjs'

// The complete outline with one statement changed or replaced.
function changed(id, patch) {
  const data = fixtureData()
  const at = data.outline.statements.findIndex((s) => s.id === id)
  Object.assign(data.outline.statements[at], patch)
  return data
}
const firstId = (data, test) => data.outline.statements.find(test).id
const baseData = fixtureData()
const worshipSunni = firstId(baseData, (s) => s.subject === 'Worship and Rulings' && s.graph === 'base')

test('a complete, valid outline passes every outline rule', () => {
  assert.deepEqual(checkOutline(fixtureData()).failures, [])
})

test('O-01: two statements for the same graph, strand and band are reported', () => {
  const data = fixtureData()
  data.outline.statements.push(validStatement({ id: sid(9999) }))
  data.outline.statementCount += 1
  assert.deepEqual(rulesOf(checkOutline(data)), ['O-01'])
})

test('O-02: every missing tradition, strand and band is reported', () => {
  const empty = withStatements(fixtureData())
  const report = checkOutline(empty)
  const o2 = report.failures.filter((f) => f.rule === 'O-02')
  const strands = empty.subjects.subjects.reduce((n, s) => n + s.domains.length, 0)
  assert.equal(o2.length, 2 * strands * 3)
  const one = o2.find((f) => /sunni/.test(f.message) && /Prayer/.test(f.message) && /10 to 12/.test(f.message))
  assert.ok(one, 'the message names tradition, subject, strand and ages')
  assert.ok(one.message.includes('Worship and Rulings'))
})

test('O-02: a base statement covers both traditions, a not-taught one counts', () => {
  const data = fixtureData()
  // Remove the shia Later history statement for 6 to 7 only.
  const at = data.outline.statements.findIndex((s) => s.graph === 'shia' && s.domain === 'Later history' && s.ageRangeStart === 6)
  const removed = data.outline.statements.splice(at, 1)[0]
  data.outline.statementCount -= 1
  const report = checkOutline(data)
  const o2 = report.failures.filter((f) => f.rule === 'O-02')
  assert.equal(o2.length, 1)
  assert.match(o2[0].message, /shia/)
  assert.match(o2[0].message, /Later history/)
  // Put it back as a not-taught statement: covered again.
  data.outline.statements.push({ ...removed, summary: null, notTaught: true })
  data.outline.statementCount += 1
  assert.ok(!hasRule(checkOutline(data), 'O-02'))
})

test('O-03: a statement has a summary or is not taught, never both, never neither', () => {
  const id = firstId(baseData, () => true)
  assert.ok(hasRule(checkOutline(changed(id, { summary: 'Some words.', notTaught: true })), 'O-03'))
  assert.ok(hasRule(checkOutline(changed(id, { summary: null, notTaught: false })), 'O-03'))
  assert.ok(hasRule(checkOutline(changed(id, { summary: '  ', notTaught: false })), 'O-03'))
  assert.ok(!hasRule(checkOutline(changed(id, { summary: null, notTaught: true })), 'O-03'))
})

test('O-04: a Worship and Rulings statement in a tradition graph names its authority', () => {
  const data = fixtureData()
  const worship = data.outline.statements.find((s) => s.subject === 'Worship and Rulings')
  const traditionOne = {
    ...worship, id: sid(8001), graph: 'sunni', authority: null, difference: 'Differs in the washing.',
    drawnFrom: ['safar-learn-about-islam', 'talimi-board-kzn'],
  }
  data.outline.statements.push(traditionOne)
  data.outline.statementCount += 1
  assert.deepEqual(rulesOf(checkOutline(data)), ['O-04'])
  traditionOne.authority = 'hanafi'
  assert.deepEqual(checkOutline(data).failures, [])
  // A base statement needs no authority.
  assert.ok(worshipSunni)
})

test('O-05: a drawnFrom slug must exist', () => {
  const id = firstId(baseData, (s) => s.graph === 'base')
  assert.ok(hasRule(checkOutline(changed(id, { drawnFrom: ['safar-learn-about-islam', 'wf-tarbiyah', 'no-such-syllabus'] })), 'O-05'))
})

test('O-05: a tradition statement draws only on its own tradition', () => {
  const sunniId = firstId(baseData, (s) => s.graph === 'sunni')
  const bad = changed(sunniId, { drawnFrom: ['safar-learn-about-islam', 'wf-tarbiyah'] })
  assert.ok(hasRule(checkOutline(bad), 'O-05'))
  const shiaId = firstId(baseData, (s) => s.graph === 'shia')
  assert.ok(hasRule(checkOutline(changed(shiaId, { drawnFrom: ['safar-learn-about-islam'] })), 'O-05'))
})

test('O-05: a tradition statement needs one syllabus; resting on only one is a warning', () => {
  const sunniId = firstId(baseData, (s) => s.graph === 'sunni')
  // Sunni has several references. One is allowed, but it is flagged for the reviewer.
  const one = checkOutline(changed(sunniId, { drawnFrom: ['safar-learn-about-islam'] }))
  assert.ok(!one.failures.some((f) => f.rule === 'O-05'))
  assert.ok(one.warnings.some((w) => w.rule === 'O-05' && w.id === sunniId))
  // Two or more: no warning.
  const two = checkOutline(changed(sunniId, { drawnFrom: ['safar-learn-about-islam', 'talimi-board-kzn'] }))
  assert.ok(!two.warnings.some((w) => w.rule === 'O-05' && w.id === sunniId))
  // None at all is a failure, for either tradition.
  assert.ok(checkOutline(changed(sunniId, { drawnFrom: [] })).failures.some((f) => f.rule === 'O-05'))
  const shiaId = firstId(baseData, (s) => s.graph === 'shia')
  assert.ok(checkOutline(changed(shiaId, { drawnFrom: [] })).failures.some((f) => f.rule === 'O-05'))
})

test('O-05: a base statement draws on each tradition that has a reference', () => {
  const id = firstId(baseData, (s) => s.graph === 'base' && s.subject !== 'Arabic')
  assert.ok(hasRule(checkOutline(changed(id, { drawnFrom: ['safar-learn-about-islam', 'talimi-board-kzn'] })), 'O-05'))
  assert.ok(hasRule(checkOutline(changed(id, { drawnFrom: ['wf-tarbiyah'] })), 'O-05'))
  assert.ok(!hasRule(checkOutline(changed(id, { drawnFrom: ['safar-learn-about-islam', 'wf-tarbiyah'] })), 'O-05'))
})

test('O-06: a tradition statement beside a base statement needs a difference', () => {
  const data = fixtureData()
  const base = data.outline.statements.find((s) => s.graph === 'base' && s.subject === 'History' && s.domain === 'Seerah' && s.ageRangeStart === 6)
  const sunni = {
    ...base, id: sid(8002), graph: 'sunni', difference: null,
    drawnFrom: ['safar-learn-about-islam', 'talimi-board-kzn'],
  }
  data.outline.statements.push(sunni)
  data.outline.statementCount += 1
  assert.deepEqual(rulesOf(checkOutline(data)), ['O-06'])
  sunni.difference = 'The Sunni account names the companions who travelled.'
  assert.deepEqual(checkOutline(data).failures, [])
})

test('O-06: a topic with a counterpart needs a difference', () => {
  const seerah = { subject: 'History', domain: 'Seerah' }
  const a = validTopic({ id: tid(1), ...seerah, graph: 'sunni', counterpart: tid(2), difference: null })
  const b = validTopic({ id: tid(2), ...seerah, graph: 'shia', counterpart: tid(1), difference: 'Names the Imams.' })
  const data = dataWithTopics(a, b)
  const report = checkOutline(data)
  assert.deepEqual(rulesOf(report), ['O-06'])
  assert.equal(report.failures[0].id, tid(1))
  a.difference = 'Differs on the successor.'
  assert.deepEqual(checkOutline(data).failures, [])
})

test('O-07: exactly one reference syllabus for each tradition', () => {
  const data = fixtureData()
  const wf = data.references.references.find((r) => r.slug === 'wf-tarbiyah')
  wf.role = 'read'
  assert.ok(hasRule(checkOutline(data), 'O-07'))
  wf.role = 'reference'
  const talimi = data.references.references.find((r) => r.slug === 'talimi-board-kzn')
  talimi.role = 'reference'
  assert.ok(hasRule(checkOutline(data), 'O-07'))
  talimi.role = 'read'
  assert.ok(!hasRule(checkOutline(data), 'O-07'))
})
