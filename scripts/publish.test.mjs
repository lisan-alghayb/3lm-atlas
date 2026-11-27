// Tests for the publish build: the status table, the header, draftSince,
// the published-file checks and the manifest.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hashOf } from './hash.mjs'
import {
  hasReviewer, statusFor, buildView, buildViews, markDrafts, checkPublished, manifestFor,
} from './publish.mjs'

const TODAY = '2026-03-01'
const LATER = '2026-09-09'

const statement = (over = {}) => ({
  id: 'bo_aaaaaaaaaa', subject: 'Arabic', domain: 'Vocabulary', ageRangeStart: 6, ageRangeEnd: 7,
  graph: 'base', summary: 'Knows ten words.', notTaught: false, authority: null, drawnFrom: [],
  claims: [], difference: null, ...over,
})
const topic = (over = {}) => ({
  id: 'bt_aaaaaaaaaa', type: 'CONCEPTUAL', subject: 'Arabic', domain: 'Vocabulary', name: 'Ten words',
  description: 'Says ten words.', evidence: ['a', 'b', 'c'], assessmentPrompt: 'Can {{name}} say ten words?',
  ageRangeStart: 6, ageRangeEnd: 7, agesByTradition: null, graph: 'base', claims: [], difference: null,
  counterpart: null, ...over,
})
const link = (over = {}) => ({
  id: 'bl_aaaaaaaaaa', topicId: 'bt_aaaaaaaaaa', prerequisiteId: 'bt_bbbbbbbbbb', graph: 'base',
  strength: 'hard', reason: 'Needs it first.', ...over,
})
// Gives an item a review record for a tradition, with a current hash.
const reviewed = (item, tradition, status = 'accepted', extra = {}) => ({
  ...item,
  reviews: {
    ...(item.reviews ?? {}),
    [tradition]: { status, by: `Reviewer ${tradition}`, on: '2026-02-01', checks: ['teaching'], hash: hashOf(item), ...extra },
  },
})

const R_SUNNI = { name: 'Reviewer sunni', traditions: ['sunni'] }
const R_SHIA = { name: 'Reviewer shia', traditions: ['shia'] }
const ctxNone = { reviewers: [] }
const ctxSunni = { reviewers: [R_SUNNI] }
const ctxBoth = { reviewers: [R_SUNNI, R_SHIA] }

const DRAFT = 'draft, not yet reviewed'

// One case per row of the table, run for a statement, a topic and a link.
const makers = {
  statement: (over) => statement(over),
  topic: (over) => topic(over),
  link: (over) => link(over),
}

for (const [kind, make] of Object.entries(makers)) {
  test(`${kind}: tradition item accepted by its tradition -> accepted with reviewer`, () => {
    const item = reviewed(make({ graph: 'sunni' }), 'sunni')
    const r = statusFor(item, 'sunni', ctxSunni)
    assert.equal(r.include, true)
    assert.equal(r.status, 'accepted')
    assert.equal(r.shared, false)
    assert.deepEqual(r.accepted, { sunni: { by: 'Reviewer sunni', on: '2026-02-01' } })
  })

  test(`${kind}: tradition item, unreviewed, no reviewer -> draft`, () => {
    const r = statusFor(make({ graph: 'shia' }), 'shia', ctxSunni)
    assert.equal(r.include, true)
    assert.equal(r.status, DRAFT)
    assert.equal(r.shared, false)
    assert.equal(r.accepted, undefined)
  })

  test(`${kind}: tradition item, unreviewed, has reviewer, draftSince set -> draft`, () => {
    const r = statusFor(make({ graph: 'sunni', draftSince: { sunni: '2026-01-01' } }), 'sunni', ctxSunni)
    assert.equal(r.include, true)
    assert.equal(r.status, DRAFT)
  })

  test(`${kind}: tradition item, unreviewed, has reviewer, never published -> left out`, () => {
    assert.equal(statusFor(make({ graph: 'sunni' }), 'sunni', ctxSunni).include, false)
  })

  test(`${kind}: tradition item objected by its tradition -> left out`, () => {
    const item = reviewed(make({ graph: 'sunni', draftSince: { sunni: '2026-01-01' } }), 'sunni', 'objected', { reason: 'wrong' })
    assert.equal(statusFor(item, 'sunni', ctxSunni).include, false)
  })

  test(`${kind}: base item accepted by both -> accepted and shared`, () => {
    const item = reviewed(reviewed(make({ graph: 'base' }), 'sunni'), 'shia')
    for (const t of ['sunni', 'shia']) {
      const r = statusFor(item, t, ctxBoth)
      assert.equal(r.status, 'accepted')
      assert.equal(r.shared, true)
      assert.deepEqual(Object.keys(r.accepted).sort(), ['shia', 'sunni'])
    }
  })

  test(`${kind}: base item accepted by this tradition only -> partially-accepted awaiting the other`, () => {
    const item = reviewed(make({ graph: 'base' }), 'sunni')
    const s = statusFor(item, 'sunni', ctxBoth)
    assert.equal(s.status, 'partially-accepted')
    assert.deepEqual(s.awaitingReviewFrom, ['shia'])
    assert.equal(s.shared, false)
    assert.deepEqual(Object.keys(s.accepted), ['sunni'])
    const h = reviewed(make({ graph: 'base' }), 'shia')
    const sh = statusFor(h, 'shia', ctxBoth)
    assert.equal(sh.status, 'partially-accepted')
    assert.deepEqual(sh.awaitingReviewFrom, ['sunni'])
  })

  test(`${kind}: base item unreviewed by this tradition follows the unreviewed rows, never shared`, () => {
    const plain = make({ graph: 'base' })
    assert.equal(statusFor(plain, 'sunni', ctxNone).status, DRAFT)
    assert.equal(statusFor(plain, 'sunni', ctxSunni).include, false)
    assert.equal(statusFor({ ...plain, draftSince: { sunni: '2026-01-01' } }, 'sunni', ctxSunni).status, DRAFT)
    // Per-tradition draftSince isolation: shia draftSince never leaks into reviewed sunni view.
    assert.equal(statusFor({ ...plain, draftSince: { shia: '2026-01-01' } }, 'sunni', ctxSunni).include, false)
    const onlyOther = reviewed(plain, 'shia')
    const r = statusFor({ ...onlyOther, draftSince: { sunni: '2026-01-01' } }, 'sunni', ctxBoth)
    assert.equal(r.status, DRAFT)
    assert.equal(r.shared, false)
    assert.equal(r.accepted, undefined)
  })

  test(`${kind}: base item objected by either tradition -> left out of both`, () => {
    const item = reviewed(reviewed(make({ graph: 'base', draftSince: { sunni: '2026-01-01', shia: '2026-01-01' } }), 'sunni'), 'shia', 'objected', { reason: 'differs' })
    assert.equal(statusFor(item, 'sunni', ctxBoth).include, false)
    assert.equal(statusFor(item, 'shia', ctxBoth).include, false)
    const item2 = reviewed(make({ graph: 'base', draftSince: { sunni: '2026-01-01', shia: '2026-01-01' } }), 'sunni', 'objected', { reason: 'differs' })
    assert.equal(statusFor(item2, 'sunni', ctxNone).include, false)
    assert.equal(statusFor(item2, 'shia', ctxNone).include, false)
  })

  test(`${kind}: the other tradition's item is never in this file`, () => {
    const item = reviewed(make({ graph: 'shia' }), 'shia')
    assert.equal(statusFor(item, 'sunni', ctxBoth).include, false)
  })
}

test('a stale hash is treated as unreviewed', () => {
  const item = reviewed(statement({ graph: 'sunni' }), 'sunni')
  const edited = { ...item, summary: 'Changed after review.' }
  assert.equal(statusFor(edited, 'sunni', ctxSunni).include, false)
  assert.equal(statusFor(edited, 'sunni', ctxNone).status, DRAFT)
  assert.equal(statusFor(edited, 'sunni', ctxNone).accepted, undefined)
})

test('a stale base acceptance does not count as awaiting', () => {
  const item = reviewed(statement({ graph: 'base' }), 'sunni')
  const edited = { ...item, summary: 'Changed.' }
  assert.equal(statusFor(edited, 'sunni', ctxNone).status, DRAFT)
})

test('a stale objection no longer removes the item', () => {
  const item = reviewed(statement({ graph: 'sunni' }), 'sunni', 'objected', { reason: 'x' })
  const edited = { ...item, summary: 'Fixed.' }
  assert.equal(statusFor(edited, 'sunni', ctxNone).status, DRAFT)
})

test('a withdrawn record withholds the item when a reviewer exists, and falls back to draft only when no reviewer exists', () => {
  const item = reviewed(statement({ graph: 'sunni' }), 'sunni', 'withdrawn', { reason: 'no longer sure' })
  assert.equal(statusFor(item, 'sunni', ctxSunni).include, false)
  assert.equal(statusFor(item, 'sunni', ctxNone).status, DRAFT)
  assert.equal(statusFor({ ...item, draftSince: { sunni: '2026-01-01' } }, 'sunni', ctxSunni).include, false)
})

test('hasReviewer', () => {
  assert.equal(hasReviewer([R_SUNNI], 'sunni'), true)
  assert.equal(hasReviewer([R_SUNNI], 'shia'), false)
  assert.equal(hasReviewer([], 'sunni'), false)
  assert.equal(hasReviewer(undefined, 'sunni'), false)
})

// ---- views ----

const refs = [
  { slug: 'safar', tradition: 'sunni', authority: 'hanafi', role: 'reference' },
  { slug: 'other-sunni', tradition: 'sunni', authority: null, role: 'read' },
  { slug: 'wf', tradition: 'shia', authority: 'sistani', role: 'reference' },
]
const dataOf = (over = {}) => ({
  outline: [], topics: [], dependencies: [], reviewers: [], references: refs, version: '0.1.0', ...over,
})

test('a tradition file never holds the other tradition items (P-04)', () => {
  const data = dataOf({
    outline: [
      statement({ id: 'bo_sssssssss1', graph: 'sunni' }),
      statement({ id: 'bo_hhhhhhhhh1', graph: 'shia' }),
      statement({ id: 'bo_bbbbbbbbb1', graph: 'base' }),
    ],
  })
  const { sunni, shia } = buildViews(data, { today: TODAY })
  assert.deepEqual(sunni.statements.map((s) => s.id), ['bo_sssssssss1', 'bo_bbbbbbbbb1'])
  assert.deepEqual(shia.statements.map((s) => s.id), ['bo_hhhhhhhhh1', 'bo_bbbbbbbbb1'])
  assert.deepEqual(checkPublished(sunni, data, 'sunni'), [])
})

test('published items have no reviews, a status, shared; a draft has no accepted and shared false (P-03)', () => {
  const data = dataOf({ outline: [statement({ graph: 'sunni' })] })
  const view = buildView(data, 'sunni', { today: TODAY })
  const s = view.statements[0]
  assert.equal('reviews' in s, false)
  assert.equal(s.status, DRAFT)
  assert.equal(s.shared, false)
  assert.equal('accepted' in s, false)
})

test('an accepted item carries who accepted it', () => {
  const data = dataOf({
    reviewers: [R_SUNNI, R_SHIA],
    outline: [reviewed(reviewed(statement({ graph: 'base' }), 'sunni'), 'shia')],
  })
  const s = buildView(data, 'shia', { today: TODAY }).statements[0]
  assert.equal(s.shared, true)
  assert.equal(s.accepted.sunni.by, 'Reviewer sunni')
  assert.equal(s.accepted.shia.on, '2026-02-01')
})

test('header: hasReviewer, counts, authority and reference', () => {
  const data = dataOf({
    reviewers: [R_SUNNI],
    outline: [
      reviewed(statement({ id: 'bo_aaaaaaaaa1', graph: 'sunni' }), 'sunni'),
      reviewed(statement({ id: 'bo_aaaaaaaaa2', graph: 'base' }), 'sunni'),
      statement({ id: 'bo_aaaaaaaaa3', graph: 'sunni', draftSince: { sunni: '2026-01-01' } }),
    ],
  })
  const v = buildView(data, 'sunni', { today: TODAY })
  assert.equal(v.version, '0.1.0')
  assert.equal(v.language, 'en')
  assert.equal(v.tradition, 'sunni')
  assert.equal(v.hasReviewer, true)
  assert.deepEqual(v.counts, { accepted: 1, awaiting: 1, draft: 1 })
  assert.equal(v.authority, 'hanafi')
  assert.equal(v.reference, 'safar')
  const w = buildView(data, 'shia', { today: TODAY })
  assert.equal(w.hasReviewer, false)
  assert.equal(w.authority, 'sistani')
  assert.equal(w.reference, 'wf')
})

test('notice: none, no reviewer, reviewer with drafts left, and empty awaiting initial review', () => {
  const none = dataOf({ reviewers: [R_SUNNI], outline: [reviewed(statement({ graph: 'sunni' }), 'sunni')] })
  assert.equal(buildView(none, 'sunni', { today: TODAY }).notice, null)
  const noRev = dataOf({ outline: [statement({ graph: 'sunni' })] })
  assert.equal(buildView(noRev, 'sunni', { today: TODAY }).notice, 'No one has reviewed this graph yet.')
  const partial = dataOf({ reviewers: [R_SUNNI], outline: [statement({ graph: 'sunni', draftSince: { sunni: '2026-01-01' } })] })
  assert.equal(
    buildView(partial, 'sunni', { today: TODAY }).notice,
    'This graph is being reviewed. Items marked draft have not been reviewed yet.',
  )
  const emptyWithReviewer = dataOf({ reviewers: [R_SUNNI], outline: [] })
  assert.equal(
    buildView(emptyWithReviewer, 'sunni', { today: TODAY }).notice,
    'This graph is awaiting initial review; no items are published yet.',
  )
})

test('a link is dropped when one of its topics is left out (P-09)', () => {
  const a = reviewed(topic({ id: 'bt_aaaaaaaaaa', graph: 'sunni' }), 'sunni')
  const b = topic({ id: 'bt_bbbbbbbbbb', graph: 'sunni' }) // unreviewed, never published: left out
  const l = reviewed(link({ graph: 'sunni' }), 'sunni')
  const data = dataOf({ reviewers: [R_SUNNI], topics: [a, b], dependencies: [l] })
  const v = buildView(data, 'sunni', { today: TODAY })
  assert.deepEqual(v.topics.map((t) => t.id), ['bt_aaaaaaaaaa'])
  assert.deepEqual(v.dependencies, [])
  // With both topics in, the link stays.
  const b2 = reviewed(b, 'sunni')
  const v2 = buildView(dataOf({ reviewers: [R_SUNNI], topics: [a, b2], dependencies: [l] }), 'sunni', { today: TODAY })
  assert.equal(v2.dependencies.length, 1)
})

test('checkPublished reports P-02, P-03, P-04, P-05 and P-09', () => {
  const data = dataOf({ reviewers: [R_SUNNI] })
  const view = buildView(data, 'sunni', { today: TODAY })
  view.statements.push(
    { ...statement({ id: 'bo_nostatus01' }) },
    { ...statement({ id: 'bo_drafty0001', graph: 'sunni' }), status: DRAFT, shared: true },
    { ...statement({ id: 'bo_foreign001', graph: 'shia' }), status: DRAFT, shared: false, draftSince: '2026-01-01' },
    { ...statement({ id: 'bo_newdraft01', graph: 'sunni' }), status: DRAFT, shared: false },
  )
  view.dependencies.push({ ...link(), status: DRAFT, shared: false })
  const rules = checkPublished(view, data, 'sunni').map((f) => `${f.rule}:${f.id}`)
  assert.ok(rules.includes('P-02:bo_nostatus01'))
  assert.ok(rules.includes('P-03:bo_drafty0001'))
  assert.ok(rules.includes('P-04:bo_foreign001'))
  assert.ok(rules.includes('P-05:bo_newdraft01'))
  assert.ok(rules.includes('P-09:bl_aaaaaaaaaa'))
  assert.ok(checkPublished(view, data, 'sunni').every((f) => f.message.length > 20 && !f.message.includes('—')))
})

// ---- draftSince ----

test('draftSince is set per tradition to today the first time an item is published as a draft, and kept after', () => {
  const data = dataOf({ outline: [statement({ graph: 'sunni' })], topics: [topic({ graph: 'base' })] })
  const first = markDrafts(data, TODAY)
  assert.deepEqual(first.map((i) => i.id).sort(), ['bo_aaaaaaaaaa', 'bt_aaaaaaaaaa'])
  assert.deepEqual(data.outline[0].draftSince, { sunni: TODAY })
  assert.deepEqual(data.topics[0].draftSince, { sunni: TODAY, shia: TODAY })
  const again = markDrafts(data, LATER)
  assert.deepEqual(again, [])
  assert.deepEqual(data.outline[0].draftSince, { sunni: TODAY })
})

test('a base draft is returned once even though it shows in both files', () => {
  const data = dataOf({ topics: [topic({ graph: 'base' })] })
  assert.equal(markDrafts(data, TODAY).length, 1)
})

test('items that are accepted or left out do not get draftSince', () => {
  const data = dataOf({
    reviewers: [R_SUNNI],
    outline: [
      reviewed(statement({ id: 'bo_aaaaaaaaa1', graph: 'sunni' }), 'sunni'),
      statement({ id: 'bo_aaaaaaaaa2', graph: 'sunni' }),
    ],
  })
  assert.deepEqual(markDrafts(data, TODAY), [])
  assert.equal('draftSince' in data.outline[1], false)
})

test('quickstart step 3: a tradition gains a reviewer; marked drafts stay, new items are left out', () => {
  const data = dataOf({ outline: [statement({ id: 'bo_aaaaaaaaa1', graph: 'sunni' })] })
  markDrafts(data, TODAY)
  data.reviewers = [R_SUNNI]
  data.outline.push(statement({ id: 'bo_aaaaaaaaa2', graph: 'sunni' }))
  assert.deepEqual(markDrafts(data, LATER), [])
  const v = buildView(data, 'sunni', { today: LATER })
  assert.deepEqual(v.statements.map((s) => s.id), ['bo_aaaaaaaaa1'])
  assert.equal(v.statements[0].status, DRAFT)
  assert.equal(v.notice, 'This graph is being reviewed. Items marked draft have not been reviewed yet.')
  assert.deepEqual(checkPublished(v, data, 'sunni'), [])
})

// ---- manifest ----

test('manifestFor: counts, bytes and hashes; hashes change when a file changes; lists no manifest', () => {
  const files = {
    'data/outline.json': '{"statements":[1,2]}\n',
    'published/sunni.json': '{"x":1}\n',
    'data/manifest.json': 'ignored',
  }
  const a = manifestFor(files, { reviewers: [R_SUNNI] })
  assert.deepEqual(Object.keys(a.files), ['data/outline.json', 'published/sunni.json'])
  assert.equal(a.files['data/outline.json'].counts.statements, 2)
  assert.equal(a.files['data/outline.json'].bytes, 21)
  assert.match(a.files['data/outline.json'].sha256, /^[0-9a-f]{64}$/)
  assert.deepEqual(a.hasReviewer, { sunni: true, shia: false })
  const b = manifestFor({ ...files, 'published/sunni.json': '{"x":2}\n' }, { reviewers: [R_SUNNI] })
  assert.notEqual(a.files['published/sunni.json'].sha256, b.files['published/sunni.json'].sha256)
  assert.equal(a.files['data/outline.json'].sha256, b.files['data/outline.json'].sha256)
})
