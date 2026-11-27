// Tests for the source rules C-01 to C-06 of validate.mjs.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkSources } from './validate.mjs'
import { dataWithTopics, withStatements, fixtureData, validTopic, validStatement, validClaim, hasRule, rulesOf } from './test-fixtures.mjs'

const seerah = { subject: 'History', domain: 'Seerah' }
const claimFrom = (work, extra = {}) => validClaim({ source: { work, locator: 'Book 1, no. 1' }, ...extra })
const check = (...topics) => checkSources(dataWithTopics(...topics))

test('a topic with a shared-work claim passes every source rule', () => {
  assert.deepEqual(check(validTopic({ ...seerah, claims: [validClaim()] })).failures, [])
})

test('C-01: a claim must cite a work in works.json', () => {
  assert.deepEqual(rulesOf(check(validTopic({ ...seerah, claims: [claimFrom('no-such-work')] }))), ['C-01'])
})

test('C-01: a claim must have a locator', () => {
  const claim = validClaim({ source: { work: 'quran', locator: '  ' } })
  assert.deepEqual(rulesOf(check(validTopic({ ...seerah, claims: [claim] }))), ['C-01'])
})

test('C-02: a tradition item cites only shared works or its own', () => {
  const sunniCitesShia = validTopic({ ...seerah, graph: 'sunni', claims: [claimFrom('kafi')] })
  assert.deepEqual(rulesOf(check(sunniCitesShia)), ['C-02'])
  const sunniOwn = validTopic({ ...seerah, graph: 'sunni', claims: [claimFrom('bukhari'), validClaim()] })
  assert.deepEqual(check(sunniOwn).failures, [])
  const shiaCitesSunni = validTopic({ ...seerah, graph: 'shia', claims: [claimFrom('bukhari')] })
  assert.ok(hasRule(check(shiaCitesSunni), 'C-02'))
})

test('C-02: a base item cites shared works, or one claim from each tradition', () => {
  const onlySunni = validTopic({ ...seerah, graph: 'base', claims: [claimFrom('bukhari')] })
  assert.deepEqual(rulesOf(check(onlySunni)), ['C-02'])
  const both = validTopic({ ...seerah, graph: 'base', claims: [claimFrom('bukhari'), claimFrom('kafi')] })
  assert.deepEqual(check(both).failures, [])
  const shared = validTopic({ ...seerah, graph: 'base', claims: [validClaim()] })
  assert.deepEqual(check(shared).failures, [])
})

test('C-02: statements are checked too', () => {
  const stmt = validStatement({ graph: 'base', claims: [claimFrom('kafi')] })
  const report = checkSources(withStatements(fixtureData(), stmt))
  assert.ok(hasRule(report, 'C-02'))
})

test('C-03: a History topic and a Hadith topic carry a claim', () => {
  assert.deepEqual(rulesOf(check(validTopic({ ...seerah, claims: [] }))), ['C-03'])
  const hadith = { subject: "Qur'an and Hadith", domain: 'Hadith', graph: 'sunni' }
  assert.deepEqual(rulesOf(check(validTopic({ ...hadith, claims: [] }))), ['C-03'])
  assert.deepEqual(check(validTopic({ ...hadith, claims: [claimFrom('bukhari')] })).failures, [])
  // Other subjects need none; outline statements are not checked by this rule.
  assert.deepEqual(check(validTopic()).failures, [])
  const noClaim = validStatement({ subject: 'History', domain: 'Seerah', claims: [] })
  assert.ok(!hasRule(checkSources(withStatements(fixtureData(), noClaim)), 'C-03'))
})

test('C-04: a verse reference is chapter:verse or chapter:verse-verse, chapter 1 to 114', () => {
  const ref = (r) => validTopic({ ...seerah, claims: [validClaim({ refs: [{ kind: 'quran', ref: r }] })] })
  assert.deepEqual(check(ref('8:30'), ).failures, [])
  assert.deepEqual(check(ref('114:1-6')).failures, [])
  for (const bad of ['115:1', '0:3', '8', '8:x', '8:30-', 'a:1']) {
    assert.ok(hasRule(check(ref(bad)), 'C-04'), bad)
  }
})

test('C-05: grade is firm, narrated, varies or context', () => {
  assert.deepEqual(rulesOf(check(validTopic({ ...seerah, claims: [validClaim({ grade: 'certain' })] }))), ['C-05'])
  for (const grade of ['firm', 'narrated', 'varies', 'context']) {
    assert.deepEqual(check(validTopic({ ...seerah, claims: [validClaim({ grade })] })).failures, [])
  }
})

test('C-06: standards stay empty unless the reference grants permission', () => {
  const withStandard = (standards) => validTopic({ standards })
  assert.deepEqual(rulesOf(check(withStandard(['safar-learn-about-islam:1.2']))), ['C-06'])
  assert.deepEqual(rulesOf(check(withStandard(['not-a-reference:1.2']))), ['C-06'])
  assert.deepEqual(check(withStandard([])).failures, [])
  const data = dataWithTopics(withStandard(['safar-learn-about-islam:1.2']))
  data.references.references.find((r) => r.slug === 'safar-learn-about-islam').permission = { state: 'granted', date: '2026-11-10' }
  assert.deepEqual(checkSources(data).failures, [])
  // One slug without permission is enough to fail.
  const mixed = dataWithTopics(withStandard(['safar-learn-about-islam:1.2', 'wf-tarbiyah:A3']))
  mixed.references.references.find((r) => r.slug === 'safar-learn-about-islam').permission = { state: 'granted', date: '2026-11-10' }
  assert.deepEqual(rulesOf(checkSources(mixed)), ['C-06'])
})
