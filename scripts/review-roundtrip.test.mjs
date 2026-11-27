// Tests for review-export.mjs and review-apply.mjs: the round trip of
// contracts/review-flow.md (export, decide in the portal, apply).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildExport } from './review-export.mjs'
import { applyDecisions } from './review-apply.mjs'
import { hashOf } from './hash.mjs'
import { statusFor, STATUS } from './publish.mjs'
import {
  clone, fixtureData, withStatements, withTopics, withLinks, validStatement, validTopic, validLink,
  reviewOf, sid, tid, lid,
} from './test-fixtures.mjs'

const NOW = '2026-11-21T10:00:00.000Z'
const seerah = { subject: 'History', domain: 'Seerah' }

// A small dataset: one base, one sunni, one shia statement; two topics; one link.
function dataset() {
  const data = fixtureData()
  const base = validStatement({ id: sid(1), ...seerah })
  const sunni = validStatement({ id: sid(2), ...seerah, graph: 'sunni' })
  const shia = validStatement({ id: sid(3), ...seerah, graph: 'shia' })
  withStatements(data, base, sunni, shia)
  withTopics(data, validTopic({ id: tid(1), ...seerah }), validTopic({ id: tid(2), ...seerah, name: 'Joins letters' }))
  withLinks(data, validLink({ id: lid(1), topicId: tid(2), prerequisiteId: tid(1) }))
  return data
}

const itemsOf = (data) => [...data.outline.statements, ...data.topics.topics, ...data.dependencies.dependencies]
const find = (data, id) => itemsOf(data).find((i) => i.id === id)
const decision = (data, id, extra = {}) => {
  const item = find(data, id)
  const kind = id.startsWith('bo_') ? 'statement' : id.startsWith('bt_') ? 'topic' : 'link'
  return { id, kind, tradition: 'sunni', decision: 'accept', checks: ['teaching'], by: 'Sara Ahmed', on: '2026-11-10', hash: hashOf(item), ...extra }
}

test('the export holds every item awaiting review, each with its hash', () => {
  const data = dataset()
  const out = buildExport(data, { now: NOW, commit: 'abc123' })
  assert.equal(out.exportedAt, NOW)
  assert.equal(out.commit, 'abc123')
  assert.deepEqual(out.reviewers.map((r) => r.name), ['Sara Ahmed', 'Ali Rezai'])
  assert.deepEqual(out.items.map((i) => i.kind), ['statement', 'statement', 'statement', 'topic', 'topic', 'link'])
  for (const item of out.items) assert.equal(item.hash, hashOf(find(data, item.id)))
})

test('awaiting follows the graph: a base item awaits both, a tradition item only its own', () => {
  const out = buildExport(dataset(), { now: NOW })
  const by = Object.fromEntries(out.items.map((i) => [i.id, i.awaiting]))
  assert.deepEqual(by[sid(1)], ['sunni', 'shia'])
  assert.deepEqual(by[sid(2)], ['sunni'])
  assert.deepEqual(by[sid(3)], ['shia'])
})

test('a base item accepted by shia only awaits sunni and shows who accepted', () => {
  const data = dataset()
  const base = find(data, sid(1))
  base.reviews = { shia: reviewOf(base, 'Ali Rezai') }
  const item = buildExport(data, { now: NOW }).items.find((i) => i.id === sid(1))
  assert.deepEqual(item.awaiting, ['sunni'])
  assert.deepEqual(item.acceptedBy, { shia: { by: 'Ali Rezai', on: '2026-11-02' } })
})

test('an accepted item is still exported so a reviewer can withdraw', () => {
  const data = dataset()
  const sunni = find(data, sid(2))
  sunni.reviews = { sunni: reviewOf(sunni, 'Sara Ahmed') }
  const item = buildExport(data, { now: NOW }).items.find((i) => i.id === sid(2))
  assert.deepEqual(item.awaiting, [])
  assert.ok(item.acceptedBy.sunni)
})

test('a stale acceptance does not count: the item awaits review again', () => {
  const data = dataset()
  const sunni = find(data, sid(2))
  sunni.reviews = { sunni: reviewOf(sunni, 'Sara Ahmed') }
  sunni.summary = 'Changed after the review.'
  const item = buildExport(data, { now: NOW }).items.find((i) => i.id === sid(2))
  assert.deepEqual(item.awaiting, ['sunni'])
  assert.deepEqual(item.acceptedBy, {})
})

test('a current objection is listed as objectedBy', () => {
  const data = dataset()
  const sunni = find(data, sid(2))
  sunni.reviews = { sunni: reviewOf(sunni, 'Sara Ahmed', { status: 'objected', checks: [], reason: 'Not taught so.' }) }
  const item = buildExport(data, { now: NOW }).items.find((i) => i.id === sid(2))
  assert.equal(item.objectedBy.sunni.reason, 'Not taught so.')
  assert.deepEqual(item.awaiting, ['sunni'])
})

test('the text is readable for each kind, and drawnFrom has slugs and titles', () => {
  const data = dataset()
  withStatements(data, validStatement({ id: sid(1), ...seerah, notTaught: true, summary: 'ignored' }), find(data, sid(2)), find(data, sid(3)))
  const items = Object.fromEntries(buildExport(data, { now: NOW }).items.map((i) => [i.id, i]))
  assert.equal(items[sid(1)].text, 'Not taught at this age.')
  assert.match(items[tid(1)].text, /^Names the letters\. The child can name every letter/)
  assert.match(items[tid(1)].text, /- Says the name of each letter/)
  assert.match(items[tid(1)].text, /Question: Ask \{\{name\}\} to say/)
  assert.equal(items[lid(1)].text, 'Joins letters stands on Names the letters (needed): The child must know the letters before joining them.')
  assert.equal(items[sid(2)].drawnFrom[0].slug, 'safar-learn-about-islam')
  assert.match(items[sid(2)].drawnFrom[0].title, /Learn about Islam/)
  assert.equal(items[tid(2)].subject, 'History')
  assert.equal(items[lid(1)].subject, 'History')
})

test('apply writes accepted, objected and withdrawn, and changes nothing else', () => {
  const data = dataset()
  const before = clone(data)
  const accept = decision(data, sid(2))
  const { data: after, applied, skipped } = applyDecisions(data, [accept])
  assert.equal(applied.length, 1)
  assert.deepEqual(skipped, [])
  assert.deepEqual(after.outline.statements[1].reviews.sunni, {
    status: 'accepted', by: 'Sara Ahmed', on: '2026-11-10', checks: ['teaching'], hash: accept.hash,
  })
  // Put the review back and the rest is identical.
  const restored = clone(after)
  restored.outline.statements[1].reviews = {}
  assert.deepEqual(restored, before)

  const object = decision(data, sid(3), { tradition: 'shia', decision: 'object', checks: [], by: 'Ali Rezai', reason: 'Not taught so.' })
  const second = applyDecisions(after, [object]).data
  assert.deepEqual(second.outline.statements[2].reviews.shia, {
    status: 'objected', by: 'Ali Rezai', on: '2026-11-10', checks: [], hash: object.hash, reason: 'Not taught so.',
  })

  const withdraw = decision(data, sid(2), { decision: 'withdraw', checks: [], reason: 'Wrong age.', on: '2026-11-12' })
  const third = applyDecisions(after, [withdraw]).data
  assert.deepEqual(third.outline.statements[1].reviews.sunni, {
    status: 'withdrawn', by: 'Sara Ahmed', on: '2026-11-12', checks: [], hash: withdraw.hash, reason: 'Wrong age.',
  })
})

test('the input is not changed (the dry-run guarantee)', () => {
  const data = dataset()
  const snapshot = clone(data)
  applyDecisions(data, [decision(data, sid(2))])
  assert.deepEqual(data, snapshot)
})

function skippedFor(data, d) {
  const result = applyDecisions(data, [d])
  assert.equal(result.applied.length, 0)
  assert.equal(result.skipped.length, 1)
  return result.skipped[0].why
}

test('a stale hash is skipped', () => {
  const data = dataset()
  const d = decision(data, sid(2))
  find(data, sid(2)).summary = 'Edited after the export.'
  assert.match(skippedFor(data, d), /changed since the export/)
})

test('a reviewer not listed for that tradition is skipped', () => {
  const data = dataset()
  assert.match(skippedFor(data, decision(data, sid(2), { by: 'Ali Rezai' })), /not listed as a sunni reviewer/)
  assert.match(skippedFor(data, decision(data, sid(2), { by: 'Nobody Known' })), /not listed/)
})

test('a sunni decision on a shia item is skipped; a base item takes either', () => {
  const data = dataset()
  assert.match(skippedFor(data, decision(data, sid(3))), /shia item cannot take a sunni review/)
  assert.equal(applyDecisions(data, [decision(data, sid(1))]).applied.length, 1)
  assert.equal(applyDecisions(data, [decision(data, sid(1), { tradition: 'shia', by: 'Ali Rezai' })]).applied.length, 1)
})

test('an unknown id is skipped', () => {
  const data = dataset()
  assert.match(skippedFor(data, decision(data, sid(2), { id: sid(99) })), /no item with the id/)
})

test('accept with no checks is skipped', () => {
  const data = dataset()
  assert.match(skippedFor(data, decision(data, sid(2), { checks: [] })), /at least one check/)
  assert.match(skippedFor(data, decision(data, sid(2), { checks: ['vibes'] })), /at least one check/)
})

test('object and withdraw need a reason', () => {
  const data = dataset()
  assert.match(skippedFor(data, decision(data, sid(2), { decision: 'object', checks: [] })), /needs a reason/)
})

test('withdraw with no prior acceptance or objection is skipped, and withdraw from objected succeeds', () => {
  const data = dataset()
  assert.match(skippedFor(data, decision(data, sid(2), { decision: 'withdraw', reason: 'Wrong.' })), /no sunni acceptance or objection to withdraw/)
  const objected = applyDecisions(data, [decision(data, sid(2), { on: '2026-11-10', decision: 'object', checks: [], reason: 'Initial concern.' })]).data
  const retracted = applyDecisions(objected, [decision(data, sid(2), { on: '2026-11-11', decision: 'withdraw', checks: [], reason: 'Concern resolved.' })])
  assert.equal(retracted.applied.length, 1)
  assert.equal(find(retracted.data, sid(2)).reviews.sunni.status, 'withdrawn')
})

test('a later decision for the same item and tradition replaces an earlier one', () => {
  const data = dataset()
  const first = decision(data, sid(2), { on: '2026-11-10' })
  const second = decision(data, sid(2), { on: '2026-11-11', decision: 'object', checks: [], reason: 'Changed my mind.' })
  // The later one is listed first in the file; order of `on` still wins.
  const { data: after, applied } = applyDecisions(data, [second, first])
  assert.equal(applied.length, 2)
  assert.equal(find(after, sid(2)).reviews.sunni.status, 'objected')
})

test('a withdrawal in the same file works after the acceptance it undoes', () => {
  const data = dataset()
  const accept = decision(data, sid(2), { on: '2026-11-10' })
  const withdraw = decision(data, sid(2), { on: '2026-11-11', decision: 'withdraw', checks: [], reason: 'Wrong age.' })
  const { data: after, skipped } = applyDecisions(data, [accept, withdraw])
  assert.deepEqual(skipped, [])
  assert.equal(find(after, sid(2)).reviews.sunni.status, 'withdrawn')
})

test('full round trip: export, decide from the export, apply, and the item is accepted', () => {
  const data = dataset()
  const exported = buildExport(data, { now: NOW })
  const decisions = exported.items
    .filter((i) => i.id === sid(2))
    .map((i) => ({
      id: i.id, kind: i.kind, tradition: i.awaiting[0], decision: 'accept',
      checks: ['teaching', 'sources'], by: 'Sara Ahmed', on: '2026-11-15', hash: i.hash,
    }))
  const { data: after, applied } = applyDecisions(data, decisions)
  assert.equal(applied.length, 1)
  const ctx = { reviewers: after.reviewers.reviewers }
  const result = statusFor(find(after, sid(2)), 'sunni', ctx)
  assert.equal(result.status, STATUS.accepted)
  // And the next export shows who accepted it.
  const next = buildExport(after, { now: NOW }).items.find((i) => i.id === sid(2))
  assert.deepEqual(next.acceptedBy, { sunni: { by: 'Sara Ahmed', on: '2026-11-15' } })
})

test('a base item accepted by both traditions is shared', () => {
  const data = dataset()
  const decisions = [
    decision(data, sid(1)),
    decision(data, sid(1), { tradition: 'shia', by: 'Ali Rezai' }),
  ]
  const { data: after } = applyDecisions(data, decisions)
  const ctx = { reviewers: after.reviewers.reviewers }
  const result = statusFor(find(after, sid(1)), 'sunni', ctx)
  assert.equal(result.status, STATUS.accepted)
  assert.equal(result.shared, true)
})

test('CLI accepts <file> --dry-run when --lang is omitted', () => {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const tmp = mkdtempSync(join(tmpdir(), '3lm-review-cli-'))
  try {
    const file = join(tmp, 'decisions.json')
    writeFileSync(file, JSON.stringify({ decisions: [] }))
    const out = execFileSync(process.execPath, [join(root, 'scripts/review-apply.mjs'), file, '--dry-run'], { encoding: 'utf8' })
    assert.match(out, /Dry run: applied 0, skipped 0\./)
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
})

