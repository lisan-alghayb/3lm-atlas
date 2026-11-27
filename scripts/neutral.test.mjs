// Tests for neutral strands (every strand of the Arabic subject, maintainer decision of 2026-11-22):
// a shared item there needs one registered reference, not one from each tradition.
// Rules O-05, S-13 and S-14 of validate.mjs, and the merge of drafts.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkOutline, checkShape } from './validate.mjs'
import { mergeDrafts } from './merge-drafts.mjs'
import { fixtureData, hasRule, validStatement, validTopic, withStatements, withTopics, sid } from './test-fixtures.mjs'

const NEUTRAL = { subject: 'Arabic', domain: 'Vocabulary' }
const PLAIN = { subject: "Qur'an and Hadith", domain: 'Reciting' }
const SUNNI = 'safar-learn-about-islam'
const SHIA = 'wf-tarbiyah'
const ref = (slug, extra = {}) => ({
  slug, title: slug, publisher: slug, url: `https://example.org/${slug}`, tradition: 'not-stated', authority: null,
  rights: 'Not recorded.', permission: { state: 'none', date: null }, role: 'read', usedFor: [], ...extra,
})

function withRefs(data, ...refs) {
  data.references.references.push(...refs)
  return data
}
// The outline with one base statement's drawnFrom changed.
function statementWith(where, drawnFrom, ...refs) {
  const data = withRefs(fixtureData(), ...refs)
  const s = data.outline.statements.find((x) => x.graph === 'base' && x.subject === where.subject && x.domain === where.domain)
  s.drawnFrom = drawnFrom
  return { report: checkOutline(data), id: s.id }
}
const failsO05 = ({ report, id }) => report.failures.some((f) => f.rule === 'O-05' && f.id === id)
const warnsO05 = ({ report, id }) => report.warnings.some((w) => w.rule === 'O-05' && w.id === id)

function topicWith(where, drawnFrom, ...refs) {
  const t = validTopic({ ...where, drawnFrom })
  const report = checkShape(withTopics(withRefs(fixtureData(), ...refs), t))
  return { report, id: t.id }
}
const failsS13 = ({ report, id }) => report.failures.some((f) => f.rule === 'S-13' && f.id === id)
const warnsS13 = ({ report, id }) => report.warnings.some((w) => w.rule === 'S-13' && w.id === id)

test('the real data marks every strand of the Arabic subject neutral, and no other', () => {
  const data = fixtureData()
  const neutral = data.subjects.subjects.flatMap((s) => s.domains.filter((d) => d.neutral).map((d) => `${s.name}: ${d.name}`))
  const arabic = data.subjects.subjects.find((s) => s.name === 'Arabic').domains.map((d) => `Arabic: ${d.name}`)
  assert.equal(arabic.length, 6)
  assert.deepEqual(neutral.sort(), arabic.sort())
})

test('O-05: a shared statement in a neutral strand passes with a source used for one view only', () => {
  assert.equal(failsO05(statementWith(NEUTRAL, [SUNNI])), false)
  assert.equal(failsO05(statementWith(NEUTRAL, [SHIA])), false)
})

test('O-05: a shared statement in a neutral strand passes with a source used for neither view', () => {
  assert.equal(failsO05(statementWith(NEUTRAL, ['free-ref'], ref('free-ref'))), false)
})

test('O-05: a shared statement in a neutral strand with no source fails; an unknown slug fails', () => {
  assert.equal(failsO05(statementWith(NEUTRAL, [])), true)
  assert.equal(failsO05(statementWith(NEUTRAL, ['no-such-syllabus'])), true)
})

test('O-05: a shared statement in a neutral strand on one voice is flagged, on two it is not', () => {
  assert.equal(warnsO05(statementWith(NEUTRAL, [SUNNI])), true)
  const one = statementWith(NEUTRAL, ['a-ref', 'b-ref'], ref('a-ref'), ref('b-ref', { sameVoiceAs: 'a-ref' }))
  assert.equal(warnsO05(one), true, 'sameVoiceAs groups them')
  const same = statementWith(NEUTRAL, ['a-ref', 'b-ref'], ref('a-ref', { publisher: 'P' }), ref('b-ref', { publisher: 'P' }))
  assert.equal(warnsO05(same), true, 'one publisher groups them')
  assert.equal(warnsO05(statementWith(NEUTRAL, [SUNNI, SHIA])), false)
  const msg = statementWith(NEUTRAL, [SUNNI]).report.warnings.find((w) => w.rule === 'O-05' && /shared language statement/.test(w.message))
  assert.ok(msg && msg.message.includes(SUNNI))
})

test('O-05: the same statement in a strand that is not neutral still needs both sides', () => {
  const sunniOnly = statementWith(PLAIN, [SUNNI])
  assert.equal(failsO05(sunniOnly), true)
  assert.ok(sunniOnly.report.failures.some((f) => /no shia reference/.test(f.message)))
  assert.equal(failsO05(statementWith(PLAIN, ['free-ref'], ref('free-ref'))), true)
  assert.equal(failsO05(statementWith(PLAIN, [SUNNI, SHIA])), false)
})

test('S-13: a base topic in a neutral strand passes with a source used for one view only or for neither', () => {
  assert.equal(failsS13(topicWith(NEUTRAL, [SUNNI])), false)
  assert.equal(failsS13(topicWith(NEUTRAL, ['free-ref'], ref('free-ref'))), false)
})

test('S-13: a base topic in a neutral strand with no registered source fails', () => {
  assert.equal(failsS13(topicWith(NEUTRAL, ['no-such'])), true)
})

test('S-13: a base topic in a neutral strand on one voice is flagged', () => {
  assert.equal(warnsS13(topicWith(NEUTRAL, [SUNNI])), true)
  assert.equal(warnsS13(topicWith(NEUTRAL, ['a-ref', 'b-ref'], ref('a-ref'), ref('b-ref', { sameVoiceAs: 'a-ref' }))), true)
  assert.equal(warnsS13(topicWith(NEUTRAL, [SUNNI, SHIA])), false)
})

test('S-13: the same topic in a strand that is not neutral still needs both sides', () => {
  assert.equal(failsS13(topicWith(PLAIN, [SUNNI])), true)
  assert.equal(failsS13(topicWith(PLAIN, ['free-ref'], ref('free-ref'))), true)
  assert.equal(failsS13(topicWith(PLAIN, [SUNNI, SHIA])), false)
})

test('S-13: a topic with empty drawnFrom fails in a neutral strand too', () => {
  const report = checkShape(withTopics(fixtureData(), validTopic({ ...NEUTRAL, drawnFrom: [] })))
  assert.ok(report.failures.some((f) => f.rule === 'S-13' || f.rule === 'S-01'))
})

test('S-14: neutral is allowed on a base strand and fails on any other home', () => {
  const mark = (home) => {
    const data = fixtureData()
    const strand = data.subjects.subjects[0].domains.find((d) => d.name === 'Vocabulary')
    strand.home = home
    strand.neutral = true
    return checkShape(data)
  }
  assert.ok(!hasRule(mark('base'), 'S-14'))
  assert.ok(hasRule(mark('tradition'), 'S-14'))
  assert.ok(hasRule(mark('both'), 'S-14'))
})

test('S-01: neutral must be a boolean', () => {
  const data = fixtureData()
  data.subjects.subjects[0].domains[1].neutral = 'yes'
  assert.ok(hasRule(checkShape(data), 'S-01'))
})

test('S-14: neutral false or absent is fine on any home', () => {
  const data = fixtureData()
  const strand = data.subjects.subjects.find((s) => s.name === 'Beliefs').domains[0]
  strand.neutral = false
  assert.ok(!hasRule(checkShape(data), 'S-14'))
})

// ---- merge: a draft in a neutral strand is not held for lacking one side ----
function gapped() {
  const data = fixtureData()
  const kept = data.outline.statements.filter(
    (s) => !(s.ageRangeStart === 6 && (s.domain === 'Vocabulary' || s.domain === 'Reciting')),
  )
  return withStatements(data, ...kept)
}
const draft = (id, where, drawnFrom) => validStatement({ id, ...where, ageRangeStart: 6, ageRangeEnd: 7, drawnFrom })
const noDrafts = { statements: [], topics: [], dependencies: [] }

test('merge: a neutral-strand draft on one side only is merged; the same draft elsewhere is held', () => {
  const drafts = { ...noDrafts, statements: [draft(sid(901), NEUTRAL, [SUNNI]), draft(sid(902), PLAIN, [SUNNI])] }
  const { merged, held } = mergeDrafts(gapped(), drafts)
  assert.deepEqual(merged.map((x) => x.id), [sid(901)])
  assert.deepEqual(held.map((x) => x.id), [sid(902)])
  assert.ok(held[0].why.some((w) => w.startsWith('O-05')))
})

test('merge: a neutral-strand draft with no source is still held', () => {
  const { merged, held } = mergeDrafts(gapped(), { ...noDrafts, statements: [draft(sid(901), NEUTRAL, [])] })
  assert.deepEqual(merged, [])
  assert.equal(held.length, 1)
})
