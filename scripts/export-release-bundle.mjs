#!/usr/bin/env node
// export-release-bundle.mjs: packages an allowlist-only public distribution
// bundle (default: dist/public-release) and verifies fail-closed boundary hygiene
// (zero private syllabus notes, drafts, review queues, or authored raw state,
// and zero sacred-quote or >=3-word Arabic runs).
//   node scripts/export-release-bundle.mjs [--out <dir>] [--check-only]
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { scanDirectory } from './check-arabic.mjs'

const ROOT_FILES_ALLOWLIST = [
  'README.md',
  'README.ar.md',
  'CHARTER.md',
  'GOVERNANCE.md',
  'COMMERCIAL.md',
  'TRADEMARKS.md',
  'LICENSE',
  'LICENSE-CODE',
  'LICENSE-CONTENT',
  'NOTICE',
  'CLA.md',
  'CODE_OF_CONDUCT.md',
  'SECURITY.md',
  'SOURCES.md',
  'CONTRIBUTING.md',
  'CITATION.cff',
]

const FORBIDDEN_PREFIXES = [
  'internal',
  'docs/syllabus-notes',
  'drafts',
  'review',
  'data',
  '.specify',
  '.agents',
  '.env',
]

function walkFiles(dir) {
  if (!existsSync(dir)) return []
  const out = []
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) out.push(...walkFiles(p))
    else out.push(p)
  }
  return out
}

function copyAllowlistedFile(root, outDir, relPath, copied) {
  const src = join(root, relPath)
  if (!existsSync(src) || !statSync(src).isFile()) return
  const dst = join(outDir, relPath)
  mkdirSync(dirname(dst), { recursive: true })
  cpSync(src, dst)
  copied.push(relPath.replaceAll('\\', '/'))
}

function copyMatchingInDir(root, outDir, relDir, pred, copied) {
  const absDir = join(root, relDir)
  if (!existsSync(absDir)) return
  for (const file of walkFiles(absDir)) {
    const rel = relative(root, file).replaceAll('\\', '/')
    if (pred(rel)) copyAllowlistedFile(root, outDir, rel, copied)
  }
}

export function verifyReleaseBundle(outDir) {
  const problems = []
  if (!existsSync(outDir)) {
    return [`Bundle directory does not exist: ${outDir}`]
  }
  const allFiles = walkFiles(outDir).map((f) => relative(outDir, f).replaceAll('\\', '/'))
  if (allFiles.length === 0) {
    problems.push('Bundle directory is empty.')
  }
  for (const rel of allFiles) {
    for (const bad of FORBIDDEN_PREFIXES) {
      if (rel === bad || rel.startsWith(`${bad}/`) || rel.startsWith(`${bad}.`)) {
        problems.push(`Forbidden internal artifact leaked into bundle: ${rel}`)
      }
    }
  }
  const arabicRuns = scanDirectory(outDir)
  for (const r of arabicRuns.filter((x) => x.kind === 'confirm')) {
    problems.push(`Arabic / sacred-text check flagged ${r.file} (${r.where}): ${r.words} words`)
  }
  return problems
}

export function exportReleaseBundle(root, outDir) {
  rmSync(outDir, { recursive: true, force: true })
  mkdirSync(outDir, { recursive: true })
  const copied = []

  for (const f of ROOT_FILES_ALLOWLIST) copyAllowlistedFile(root, outDir, f, copied)
  copyAllowlistedFile(root, outDir, 'docs/pilot-onboarding.md', copied)
  copyMatchingInDir(root, outDir, 'docs/tutorials', (r) => r.endsWith('.md'), copied)
  copyMatchingInDir(root, outDir, '.github/ISSUE_TEMPLATE', (r) => r.endsWith('.md') || r.endsWith('.yml'), copied)
  copyMatchingInDir(root, outDir, 'schema', (r) => r.endsWith('.schema.json'), copied)
  copyAllowlistedFile(root, outDir, 'releases/reports.md', copied)
  copyAllowlistedFile(root, outDir, 'releases/ids.json', copied)
  copyMatchingInDir(
    root,
    outDir,
    'published',
    (r) => r.endsWith('.json') || r.endsWith('.html') || r.endsWith('.csv'),
    copied,
  )

  const problems = verifyReleaseBundle(outDir)
  return { outDir, copied: copied.sort(), problems }
}

function main(argv = process.argv.slice(2)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const outIdx = argv.indexOf('--out')
  const outArg = outIdx >= 0 ? argv[outIdx + 1] : 'dist/public-release'
  if (outIdx >= 0 && (!outArg || outArg.startsWith('-'))) {
    console.error('usage: node scripts/export-release-bundle.mjs [--out <dir>] [--check-only]')
    process.exit(2)
  }
  const checkOnly = argv.includes('--check-only')
  const unknown = argv.find(
    (a, i) => a.startsWith('--') && a !== '--out' && a !== '--check-only' && i !== outIdx + 1,
  )
  if (unknown) {
    console.error(`unknown option: ${unknown}. usage: node scripts/export-release-bundle.mjs [--out <dir>] [--check-only]`)
    process.exit(2)
  }

  const targetDir = resolve(root, outArg)
  if (checkOnly) {
    const problems = verifyReleaseBundle(targetDir)
    for (const p of problems) console.error(`BUNDLE-HYGIENE  ${p}`)
    if (problems.length === 0) console.log(`Verified release bundle at ${outArg}: 0 hygiene issues.`)
    process.exit(problems.length ? 1 : 0)
  }

  const { copied, problems } = exportReleaseBundle(root, targetDir)
  for (const p of problems) console.error(`BUNDLE-HYGIENE  ${p}`)
  if (problems.length > 0) process.exit(1)
  console.log(`Exported clean public release bundle to ${outArg} (${copied.length} files, 0 hygiene issues).`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main()
