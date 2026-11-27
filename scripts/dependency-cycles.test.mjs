import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findDependencyCycle } from './check-dependency-cycles.mjs'
import { checkLinks } from './validate.mjs'
import { dataWithLinks, validTopic, validLink, tid, lid, rulesOf } from './test-fixtures.mjs'

const edge = (topicId, prerequisiteId, strength = 'hard') => ({ topicId, prerequisiteId, strength })
const [a, b, c, d, e, f, x, y, z] = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(tid)

test('allows empty, disconnected, diamond and repeated-edge DAGs', () => {
  assert.equal(findDependencyCycle([]), null)
  assert.equal(findDependencyCycle([
    edge(a, b), edge(a, c), edge(b, d), edge(c, d),
    edge(a, b), edge(e, f),
  ]), null)
})

test('finds self, two-topic and disconnected mixed-strength cycles', () => {
  assert.deepEqual(findDependencyCycle([edge(a, a)]), [a, a])
  assert.deepEqual(findDependencyCycle([edge(a, b), edge(b, a)]), [a, b, a])
  assert.deepEqual(findDependencyCycle([
    edge(a, b), edge(x, y), edge(y, z, 'soft'), edge(z, x),
  ]), [x, y, z, x])
})

test('handles long chains without recursive stack overflow', () => {
  const name = (i) => `bt_${String(i).padStart(10, '0')}`
  const chain = Array.from({ length: 20000 }, (_, i) => edge(name(i), name(i + 1)))
  assert.equal(findDependencyCycle(chain), null)
  chain.push(edge(name(20000), name(19999), 'soft'))
  assert.deepEqual(findDependencyCycle(chain), [name(19999), name(20000), name(19999)])
})

test('the link rules reject a cycle even when the counts agree', () => {
  const topics = [validTopic({ id: a }), validTopic({ id: b })]
  const links = [
    validLink({ id: lid(1), topicId: a, prerequisiteId: b }),
    validLink({ id: lid(2), topicId: b, prerequisiteId: a, strength: 'soft' }),
  ]
  const report = checkLinks(dataWithLinks(topics, ...links))
  assert.deepEqual(rulesOf(report), ['L-04'])
  assert.ok(report.failures[0].message.includes(a))
  assert.ok(report.failures[0].message.includes(b))
})
