// Tests for allowlist-based public release bundle export and boundary hygiene.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { exportReleaseBundle, verifyReleaseBundle } from './export-release-bundle.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const BA = 'ب'
const TA = 'ت'
const THA = 'ث'

test('exportReleaseBundle copies allowlisted public artifacts and excludes private/working folders', () => {
  const outDir = mkdtempSync(join(tmpdir(), '3lm-public-bundle-'))
  try {
    const res = exportReleaseBundle(ROOT, outDir)
    assert.ok(res.copied.length > 15)
    assert.equal(res.problems.length, 0)

    // Required public artifacts exist
    assert.ok(existsSync(join(outDir, 'CHARTER.md')))
    assert.ok(existsSync(join(outDir, 'COMMERCIAL.md')))
    assert.ok(existsSync(join(outDir, 'TRADEMARKS.md')))
    assert.ok(existsSync(join(outDir, 'docs/pilot-onboarding.md')))
    assert.ok(existsSync(join(outDir, '.github/ISSUE_TEMPLATE/error-report.md')))
    assert.ok(existsSync(join(outDir, 'published/sunni.json')))
    assert.ok(existsSync(join(outDir, 'published/shia.json')))
    assert.ok(existsSync(join(outDir, 'published/sunni-crosswalks.json')))
    assert.ok(existsSync(join(outDir, 'published/shia-crosswalks.json')))
    assert.ok(existsSync(join(outDir, 'published/guides/sunni.html')))
    assert.ok(existsSync(join(outDir, 'published/exports/sunni-topics.csv')))

    // Forbidden private/authoring directories are absent
    for (const forbidden of ['docs/syllabus-notes', 'drafts', 'review', 'data', '.specify', '.agents']) {
      assert.equal(existsSync(join(outDir, forbidden)), false, `${forbidden} must not exist in public bundle`)
    }
  } finally {
    rmSync(outDir, { recursive: true, force: true })
  }
})

test('verifyReleaseBundle fails closed when private notes, drafts, or >=3-word Arabic runs leak into bundle', () => {
  const outDir = mkdtempSync(join(tmpdir(), '3lm-leaky-bundle-'))
  try {
    exportReleaseBundle(ROOT, outDir)

    mkdirSync(join(outDir, 'docs', 'syllabus-notes'), { recursive: true })
    writeFileSync(join(outDir, 'docs/syllabus-notes/secret.md'), 'private publisher notes\n')
    mkdirSync(join(outDir, 'drafts'), { recursive: true })
    writeFileSync(join(outDir, 'drafts/scratch.json'), '{}\n')
    writeFileSync(join(outDir, 'README.md'), `# Bad\n${BA} ${TA} ${THA}\n`)

    const problems = verifyReleaseBundle(outDir)
    assert.ok(problems.some((p) => p.includes('docs/syllabus-notes')))
    assert.ok(problems.some((p) => p.includes('drafts')))
    assert.ok(problems.some((p) => p.includes('Arabic')))
  } finally {
    rmSync(outDir, { recursive: true, force: true })
  }
})
