// Tests for check-arabic.mjs. No real Arabic text is typed here: every Arabic
// character is written as a code point escape, and the "words" are single letters.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { findArabicRuns, scanValue, scanCsvText, scanHtmlText, scanDirectory, classify } from './check-arabic.mjs'

const BA = 'ب'
const TA = 'ت'
const THA = 'ث'
const FATHA = 'َ'
const SALLA = 'ﷺ'

test('plain English text gives nothing', () => {
  assert.deepEqual(findArabicRuns('A child learns to read and write.'), [])
  assert.deepEqual(findArabicRuns(''), [])
})

test('one letter is found as one word', () => {
  const found = findArabicRuns(`The letter ${BA} comes first.`)
  assert.equal(found.length, 1)
  assert.equal(found[0].run, BA)
  assert.equal(found[0].words, 1)
  assert.equal(found[0].index, 'The letter '.length)
})

test('a letter with its diacritic is still one word', () => {
  const found = findArabicRuns(`${BA}${FATHA}`)
  assert.equal(found.length, 1)
  assert.equal(found[0].words, 1)
  assert.equal(found[0].run, `${BA}${FATHA}`)
})

test('the honorific ligature alone gives nothing', () => {
  assert.deepEqual(findArabicRuns(SALLA), [])
})

test('the honorific ligature next to an English name gives nothing', () => {
  assert.deepEqual(findArabicRuns(`Prophet Muhammad ${SALLA}`), [])
  assert.deepEqual(findArabicRuns(`Prophet Muhammad ${SALLA} taught kindness.`), [])
})

test('a made-up run of three one-letter words is found as three words', () => {
  const text = `Say ${BA} ${TA} ${THA} now.`
  const found = findArabicRuns(text)
  assert.equal(found.length, 1)
  assert.equal(found[0].words, 3)
  assert.equal(found[0].run, `${BA} ${TA} ${THA}`)
  assert.equal(found[0].index, 4)
})

test('Arabic words separated by English text are separate runs', () => {
  const found = findArabicRuns(`${BA} and ${TA}`)
  assert.equal(found.length, 2)
  assert.deepEqual(found.map((f) => f.words), [1, 1])
})

test('the classification boundary: two words are allowed, three are flagged', () => {
  assert.equal(classify(1), 'allowed')
  assert.equal(classify(2), 'allowed')
  assert.equal(classify(3), 'confirm')
  assert.equal(classify(9), 'confirm')
})

test('nested JSON reports the path and the enclosing item id', () => {
  const data = {
    statements: [
      { id: 'bo_aaaaaaaaaa', summary: 'Plain text.' },
      { id: 'bo_bbbbbbbbbb', summary: 'Reads', claims: [{ note: `the letter ${BA}` }] },
    ],
  }
  const found = scanValue(data, 'data/outline.json')
  assert.equal(found.length, 1)
  assert.equal(found[0].id, 'bo_bbbbbbbbbb')
  assert.equal(found[0].path, 'data/outline.json.statements[1].claims[0].note')
  assert.equal(found[0].run, BA)
  assert.equal(found[0].words, 1)
})

test('a value outside any item has no id but still has a path', () => {
  const found = scanValue({ _note: `${BA} ${TA} ${THA}` }, '$')
  assert.equal(found.length, 1)
  assert.equal(found[0].id, null)
  assert.equal(found[0].path, '$._note')
  assert.equal(found[0].words, 3)
})

test('the ligature inside JSON gives nothing', () => {
  assert.deepEqual(scanValue({ id: 'bo_x', summary: `Prophet Muhammad ${SALLA}` }), [])
})

test('CSV scanner ignores UTF-8 BOM, keeps cells separate across commas, and flags 3-word runs', () => {
  const cleanCsv = `\uFEFFid,name,letter1,letter2\nbt_aaaaaaaaaa,"Prophet Muhammad ${SALLA}",${BA},${TA}\n`
  const cleanFound = scanCsvText(cleanCsv)
  assert.equal(cleanFound.length, 2)
  assert.deepEqual(cleanFound.map((f) => f.words), [1, 1])

  const badCsv = `\uFEFFid,notes\nbt_bbbbbbbbbb,"${BA} ${TA} ${THA}"\n`
  const badFound = scanCsvText(badCsv)
  assert.equal(badFound.length, 1)
  assert.equal(badFound[0].words, 3)
  assert.equal(badFound[0].where, 'row 2 col 2')
})

test('HTML scanner checks visible text and embedded application/json blocks', () => {
  const html = `<!doctype html><html><body><p>Prophet Muhammad ${SALLA} and ${BA}</p><script type="application/json">{"id":"bt_cccccccccc","note":"${BA} ${TA} ${THA}"}</script></body></html>`
  const found = scanHtmlText(html)
  assert.equal(found.filter((f) => classify(f.words) === 'allowed').length, 1)
  const flagged = found.filter((f) => classify(f.words) === 'confirm')
  assert.equal(flagged.length, 1)
  assert.equal(flagged[0].where, 'bt_cccccccccc')
})

test('scanDirectory scans .json, .md, .html, and .csv in a bundle directory', () => {
  const dir = mkdtempSync(join(tmpdir(), '3lm-arabic-bundle-'))
  try {
    mkdirSync(join(dir, 'published', 'guides'), { recursive: true })
    mkdirSync(join(dir, 'published', 'exports'), { recursive: true })
    writeFileSync(join(dir, 'README.md'), `# Bundle\nProphet Muhammad ${SALLA}\n`)
    writeFileSync(join(dir, 'published', 'sunni-crosswalks.json'), JSON.stringify({ version: '0.1.0', notice: 'Ok' }))
    writeFileSync(join(dir, 'published', 'guides', 'sunni.html'), `<p>${BA}</p>`)
    writeFileSync(join(dir, 'published', 'exports', 'sunni-topics.csv'), `\uFEFFid,note\nbt_aaaaaaaaaa,"${BA} ${TA} ${THA}"\n`)
    const runs = scanDirectory(dir)
    assert.equal(runs.filter((r) => r.kind === 'allowed').length, 1)
    assert.equal(runs.filter((r) => r.kind === 'confirm').length, 1)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('Arabic-script published/ar/{guides,exports} allow multi-word prose while flagging sacred-quote markers', () => {
  const dir = mkdtempSync(join(tmpdir(), '3lm-ar-pack-'))
  const ORNATE_OPEN = '\uFD3E'
  const ORNATE_CLOSE = '\uFD3F'
  try {
    mkdirSync(join(dir, 'published', 'ar', 'guides'), { recursive: true })
    mkdirSync(join(dir, 'published', 'ar', 'exports'), { recursive: true })
    writeFileSync(
      join(dir, 'published', 'ar', 'guides', 'sunni.html'),
      `<!doctype html><html lang="ar" dir="rtl"><body><p>${BA} ${TA} ${THA}</p><script type="application/json">{"id":"bt_aaaaaaaaaa","name":"${BA} ${TA} ${THA}"}</script></body></html>`,
    )
    writeFileSync(
      join(dir, 'published', 'ar', 'exports', 'sunni-topics.csv'),
      `\uFEFFid,name\nbt_aaaaaaaaaa,"${BA} ${TA} ${THA}"\n`,
    )
    assert.deepEqual(scanDirectory(dir), [])

    // Now add an ornate Qur'anic bracket marker inside both HTML and CSV and verify both are caught.
    writeFileSync(
      join(dir, 'published', 'ar', 'guides', 'sunni.html'),
      `<!doctype html><html lang="ar" dir="rtl"><body><p>${ORNATE_OPEN}${BA}${ORNATE_CLOSE}</p></body></html>`,
    )
    writeFileSync(
      join(dir, 'published', 'ar', 'exports', 'sunni-topics.csv'),
      `\uFEFFid,name\nbt_aaaaaaaaaa,"${ORNATE_OPEN}${BA}${ORNATE_CLOSE}"\n`,
    )
    const flagged = scanDirectory(dir).filter((r) => r.kind === 'confirm')
    assert.equal(flagged.length, 4)
    assert.deepEqual(
      [...new Set(flagged.map((r) => r.file))].sort(),
      ['published/ar/exports/sunni-topics.csv', 'published/ar/guides/sunni.html'],
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('Arabic-script README.<lang>.md allows multi-word prose while flagging sacred-quote markers', () => {
  const dir = mkdtempSync(join(tmpdir(), '3lm-ar-readme-'))
  try {
    writeFileSync(join(dir, 'README.ar.md'), `${BA} ${TA} ${THA}\n`)
    writeFileSync(join(dir, 'README.md'), `${BA} ${TA} ${THA}\n`)
    const confirm = scanDirectory(dir).filter((r) => r.kind === 'confirm')
    assert.deepEqual(confirm.map((r) => r.file), ['README.md'])

    writeFileSync(join(dir, 'README.ar.md'), `\uFD3E${BA}\uFD3F\n`)
    const flagged = scanDirectory(dir).filter((r) => r.kind === 'confirm' && r.file === 'README.ar.md')
    assert.equal(flagged.length, 2)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
