// Multilingual overlay, fallback-tagged views, translation scholar review, and Arabic sacred-quote tests.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkSchema } from './check-schema.mjs'
import { findSacredQuotes, scanRepo } from './check-arabic.mjs'
import { exportReleaseBundle } from './export-release-bundle.mjs'
import { hashOf, translationHashOf } from './hash.mjs'
import { buildView, checkPublished } from './publish.mjs'
import { buildExport } from './review-export.mjs'
import { applyDecisions } from './review-apply.mjs'
import { checkTranslations, loadData, validateAll } from './validate.mjs'
import { fixtureData, validLink, validTopic, withLinks, withTopics, lid, tid } from './test-fixtures.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PUB_SCHEMA = JSON.parse(readFileSync(join(ROOT, 'schema/published.schema.json'), 'utf8'))
const EXPORT_SCHEMA = JSON.parse(readFileSync(join(ROOT, 'schema/review-export.schema.json'), 'utf8'))
const TR_SCHEMA = JSON.parse(readFileSync(join(ROOT, 'schema/translation.schema.json'), 'utf8'))
const LANG_SCHEMA = JSON.parse(readFileSync(join(ROOT, 'schema/languages.schema.json'), 'utf8'))

function i18nFixture() {
  const data = fixtureData()
  data.schemas.languages = LANG_SCHEMA
  data.schemas.translation = TR_SCHEMA
  data.languages = {
    version: 'v1',
    defaultLanguage: 'en',
    languages: [
      { code: 'en', name: 'English', nativeName: 'English', dir: 'ltr', script: 'Latn', publish: true },
      { code: 'ar', name: 'Arabic', nativeName: 'العربية', dir: 'rtl', script: 'Arab', publish: false },
    ],
  }
  const t1 = validTopic({
    id: tid(1),
    subject: 'History',
    domain: 'Seerah',
    graph: 'sunni',
    claims: [{ text: 'First claim in English.', source: { work: 'bukhari', locator: '1' }, grade: 'firm' }],
  })
  t1.reviews = {
    sunni: { status: 'accepted', by: 'Sara Ahmed', on: '2026-11-20', checks: ['teaching', 'sources'], hash: hashOf(t1) },
  }
  const t2 = validTopic({
    id: tid(2),
    subject: 'History',
    domain: 'Seerah',
    graph: 'sunni',
    claims: [{ text: 'Second claim in English.', source: { work: 'bukhari', locator: '2' }, grade: 'firm' }],
  })
  t2.reviews = {
    sunni: { status: 'accepted', by: 'Sara Ahmed', on: '2026-11-20', checks: ['teaching', 'sources'], hash: hashOf(t2) },
  }
  const l1 = validLink({ id: lid(1), topicId: tid(2), prerequisiteId: tid(1), graph: 'sunni', strength: 'hard' })
  l1.reviews = {
    sunni: { status: 'accepted', by: 'Sara Ahmed', on: '2026-11-20', checks: ['order'], hash: hashOf(l1) },
  }
  withLinks(withTopics(data, t1, t2), l1)
  data.translations = {
    ar: {
      version: 'v1',
      language: 'ar',
      notices: {
        noReviewer: 'لم يراجع هذا المخطط أي مراجع بعد.',
        inReview: 'هذا المخطط قيد المراجعة.',
        awaitingInitialReview: 'بانتظار المراجعة الأولية.',
      },
      traditions: {
        sunni: {
          label: 'السنة',
          fullLabel: 'أهل السنة والجماعة',
          authorities: { hanafi: 'المذهب الحنفي' },
        },
        shia: {
          label: 'الشيعة الإثنا عشرية',
          fullLabel: 'الشيعة الإمامية الإثنا عشرية',
          authorities: { sistani: 'آية الله السيستاني' },
        },
      },
      subjects: {
        history: { name: 'التاريخ', domains: { seerah: 'السيرة النبوية' } },
      },
      statements: {},
      topics: {
        [tid(1)]: {
          sourceHash: hashOf(t1),
          name: 'موضوع السيرة الأول',
          description: 'يشرح الطفل الحدث الأول كما تعلمه في الدرس.',
          evidence: [
            'يذكر الحدث الأول بوضوح',
            'يبين ترتيب الحدث كما ورد في الدرس',
            'يجيب عن سؤال المعلم دون تردد',
          ],
          assessmentPrompt: 'اطلب من {{name}} أن يوضح الحدث الأول.',
          claims: ['الادعاء الأول في السيرة مستند إلى المصدر المسجل.'],
        },
      },
      dependencies: {},
    },
  }
  return data
}

test('fallback_tagged view: translated items use Arabic + own status; untranslated items keep links intact with untranslated: true', () => {
  const data = i18nFixture()
  const publishInput = {
    traditions: data.traditions.traditions,
    languages: data.languages.languages,
    defaultLanguage: 'en',
    translations: data.translations,
    outline: data.outline.statements.map((s) => ({
      ...s,
      draftSince: { sunni: '2026-11-01', shia: '2026-11-01' },
    })),
    topics: data.topics.topics,
    dependencies: data.dependencies.dependencies,
    reviewers: data.reviewers.reviewers, // English-only reviewers so far
    references: data.references.references,
    retired: [],
    subjects: data.subjects.subjects,
    ageBands: data.ageBands.bands,
    version: '0.1.0',
  }

  const arSunni = buildView(publishInput, 'sunni', { today: '2026-11-22', language: 'ar' })
  assert.equal(arSunni.language, 'ar')
  assert.equal(arSunni.dir, 'rtl')
  assert.equal(arSunni.traditionLabel, 'أهل السنة والجماعة')
  assert.equal(arSunni.authorityLabel, 'المذهب الحنفي')
  assert.equal(arSunni.hasReviewer, false)
  assert.equal(arSunni.notice, 'لم يراجع هذا المخطط أي مراجع بعد.')
  assert.deepEqual(checkPublished(arSunni, publishInput, 'sunni', PUB_SCHEMA), [])

  const pubT1 = arSunni.topics.find((t) => t.id === tid(1))
  const pubT2 = arSunni.topics.find((t) => t.id === tid(2))
  assert.equal(pubT1.name, 'موضوع السيرة الأول')
  assert.equal(pubT1.subject, 'التاريخ')
  assert.equal(pubT1.domain, 'السيرة النبوية')
  assert.equal(pubT1.subjectSlug, 'history')
  assert.equal(pubT1.domainSlug, 'seerah')
  assert.equal(pubT1.claims[0].text, 'الادعاء الأول في السيرة مستند إلى المصدر المسجل.')
  assert.equal(pubT1.claims[0].source.work, 'bukhari')
  assert.equal('untranslated' in pubT1, false)
  // Separate scholar review: t1 is accepted in English, but its Arabic translation is unreviewed -> draft!
  assert.equal(pubT1.status, 'draft, not yet reviewed')

  // t2 has no Arabic translation yet -> fallback to English with untranslated: true and localized strand header!
  assert.equal(pubT2.untranslated, true)
  assert.equal(pubT2.subject, 'التاريخ')
  assert.equal(pubT2.status, 'accepted')
  // Hard prerequisite link l1 remains intact!
  assert.equal(arSunni.dependencies.length, 1)
  assert.equal(arSunni.dependencies[0].untranslated, true)
})

test('separate_scholar_review: Arabic review round-trip requires an Arabic-listed reviewer and promotes translated item to accepted', () => {
  const data = i18nFixture()
  // Add an Arabic Sunni scholar reviewer.
  data.reviewers.reviewers.push({
    name: 'Karim Mansour',
    traditions: ['sunni'],
    languages: ['ar'],
    since: '2026-11-22',
  })

  const exported = buildExport(data, { now: '2026-11-22T12:00:00Z', language: 'ar' })
  assert.deepEqual(checkSchema(exported, EXPORT_SCHEMA), [])
  assert.equal(exported.language, 'ar')
  assert.equal(exported.items.length, 1)
  assert.equal(exported.items[0].id, tid(1))
  assert.deepEqual(exported.reviewers.map((r) => r.name), ['Karim Mansour'])

  // English-only reviewer Sara Ahmed is rejected for Arabic review.
  const denied = applyDecisions(data, [
    {
      language: 'ar',
      id: tid(1),
      kind: 'topic',
      tradition: 'sunni',
      decision: 'accept',
      checks: ['teaching'],
      by: 'Sara Ahmed',
      on: '2026-11-22',
      hash: exported.items[0].hash,
    },
  ])
  assert.equal(denied.applied.length, 0)
  assert.match(denied.skipped[0].why, /not listed as a sunni \(ar\) reviewer/)

  // Karim Mansour (listed for sunni + ar) succeeds!
  const accepted = applyDecisions(data, [
    {
      language: 'ar',
      id: tid(1),
      kind: 'topic',
      tradition: 'sunni',
      decision: 'accept',
      checks: ['teaching', 'sources'],
      by: 'Karim Mansour',
      on: '2026-11-22',
      hash: exported.items[0].hash,
    },
  ])
  assert.equal(accepted.applied.length, 1)
  assert.deepEqual(validateAll(accepted.data).failures, [])

  const publishInput = {
    traditions: accepted.data.traditions.traditions,
    languages: accepted.data.languages.languages,
    defaultLanguage: 'en',
    translations: accepted.data.translations,
    outline: [],
    topics: accepted.data.topics.topics,
    dependencies: accepted.data.dependencies.dependencies,
    reviewers: accepted.data.reviewers.reviewers,
    references: accepted.data.references.references,
    retired: [],
    subjects: accepted.data.subjects.subjects,
    ageBands: accepted.data.ageBands.bands,
    version: '0.1.0',
  }
  const arView = buildView(publishInput, 'sunni', { today: '2026-11-22', language: 'ar' })
  const pubT1 = arView.topics.find((t) => t.id === tid(1))
  assert.equal(pubT1.status, 'accepted')
  assert.equal(pubT1.accepted.sunni.by, 'Karim Mansour')
  assert.equal('untranslated' in pubT1, false)
})

test('T-06 and review-apply block accepting a translation when the canonical English item is not yet accepted', () => {
  const data = i18nFixture()
  data.reviewers.reviewers.push({
    name: 'Karim Mansour',
    traditions: ['sunni'],
    languages: ['ar'],
    since: '2026-11-22',
  })
  const t1 = data.topics.topics.find((t) => t.id === tid(1))
  delete t1.reviews
  t1.draftSince = { sunni: '2026-11-20' }
  data.translations.ar.topics[tid(1)].draftSince = { sunni: '2026-11-20' }

  const arHash = translationHashOf('ar', data.translations.ar.topics[tid(1)], 'topic')
  const skippedRes = applyDecisions(data, [
    {
      language: 'ar',
      id: tid(1),
      kind: 'topic',
      tradition: 'sunni',
      decision: 'accept',
      checks: ['teaching', 'sources'],
      by: 'Karim Mansour',
      on: '2026-11-22',
      hash: arHash,
    },
  ])
  assert.equal(skippedRes.applied.length, 0)
  assert.match(skippedRes.skipped[0].why, /canonical en item .* is not yet accepted for sunni/)

  // Direct injection into ar.json is also caught by checkTranslations (T-06).
  data.translations.ar.topics[tid(1)].reviews = {
    sunni: {
      status: 'accepted',
      by: 'Karim Mansour',
      on: '2026-11-22',
      checks: ['teaching', 'sources'],
      hash: arHash,
    },
  }
  const report = checkTranslations(data)
  assert.ok(report.failures.some((f) => f.rule === 'T-06' && f.id === `ar:${tid(1)}`))
})

test('sourceHash drift: editing canonical English warns T-03 and falls back instead of serving stale translation', () => {
  const data = i18nFixture()
  const t1 = data.topics.topics.find((t) => t.id === tid(1))
  t1.description = 'Updated canonical English description.'

  const report = checkTranslations(data)
  assert.deepEqual(report.failures, [])
  assert.ok(report.warnings.some((w) => w.rule === 'T-03' && w.id === `ar:${tid(1)}`))

  const publishInput = {
    traditions: data.traditions.traditions,
    languages: data.languages.languages,
    defaultLanguage: 'en',
    translations: data.translations,
    outline: [],
    topics: data.topics.topics,
    dependencies: [],
    reviewers: [],
    references: data.references.references,
    retired: [],
    subjects: data.subjects.subjects,
    ageBands: data.ageBands.bands,
    version: '0.1.0',
  }
  const arView = buildView(publishInput, 'sunni', { today: '2026-11-22', language: 'ar' })
  const pubT1 = arView.topics.find((t) => t.id === tid(1))
  assert.equal(pubT1.untranslated, true)
  assert.equal(pubT1.description, 'Updated canonical English description.')
})

test('T-04 and T-05 catch missing {{name}}, mismatched evidence/claims counts, em dashes, and sacred quotes in Arabic translations', () => {
  const data = i18nFixture()
  const entry = data.translations.ar.topics[tid(1)]
  entry.assessmentPrompt = 'اطلب من الطالب التوضيح — الآن'
  entry.evidence = ['علامة واحدة فقط', 'علامة ثانية']
  entry.claims = ['قال الله تعالى ﴿الحمد لله﴾']

  const res = checkTranslations(data)
  const rules = new Set(res.failures.map((f) => f.rule))
  assert.ok(rules.has('T-04'))
  assert.ok(rules.has('T-05'))

  // check-arabic sacred-quote scanner catches Qur'anic brackets and hadith formulas while allowing normal Arabic prose.
  assert.deepEqual(findSacredQuotes('يشرح الطفل خطوات الوضوء بالترتيب كما تعلمها في الصف.'), [])
  assert.ok(findSacredQuotes('﴿قُلْ هُوَ اللَّهُ أَحَدٌ﴾').length > 0)
  assert.ok(findSacredQuotes('قال رسول الله ﷺ: «إنما الأعمال بالنيات»').length > 0)

  // Live repo scan (including multi-word Arabic labels in data/translations/ar.json) has 0 confirm runs.
  const repoRuns = scanRepo(ROOT)
  assert.deepEqual(repoRuns.filter((r) => r.kind === 'confirm'), [])
})

test('CLI supports --lang ar on publish preview and hash lookup', () => {
  const preview = spawnSync(process.execPath, [join(ROOT, 'scripts/publish.mjs'), 'build', '--preview', '--lang', 'ar'], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  assert.equal(preview.status, 0)
  assert.match(preview.stdout, /sunni \[ar\]:/)
  assert.doesNotMatch(preview.stdout, /fallback/)

  const hashRes = spawnSync(process.execPath, [join(ROOT, 'scripts/hash.mjs'), 'bt_h20lhpmOUT', '--lang', 'ar'], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  assert.equal(hashRes.status, 0)
  assert.match(hashRes.stdout.trim(), /^[0-9a-f]{64}$/)
})

test('live Arabic edition covers all 772 items with 0 drift warnings, 0 fallbacks, valid review export, and clean public bundle', () => {
  const live = loadData(ROOT)
  const trReport = checkTranslations(live)
  assert.deepEqual(trReport.failures, [])
  assert.deepEqual(trReport.warnings.filter((w) => w.rule === 'T-03'), [])

  const ar = live.translations.ar
  assert.equal(Object.keys(ar.statements).length, live.outline.statements.length)
  assert.equal(Object.keys(ar.topics).length, live.topics.topics.length)
  assert.equal(Object.keys(ar.dependencies).length, live.dependencies.dependencies.length)

  for (const stem of ['sunni', 'shia']) {
    const pubEn = JSON.parse(readFileSync(join(ROOT, `published/${stem}.json`), 'utf8'))
    const pubAr = JSON.parse(readFileSync(join(ROOT, `published/ar/${stem}.json`), 'utf8'))
    assert.equal(pubAr.language, 'ar')
    assert.equal(pubAr.dir, 'rtl')
    assert.equal(pubAr.hasReviewer, true)
    assert.equal(pubAr.notice, ar.notices.inReview)
    assert.deepEqual(pubAr.counts, pubEn.counts)
    const allEn = new Map([...pubEn.statements, ...pubEn.topics, ...pubEn.dependencies].map((x) => [x.id, x]))
    const allItems = [...pubAr.statements, ...pubAr.topics, ...pubAr.dependencies]
    assert.equal(allItems.length, allEn.size)
    assert.equal(allItems.filter((x) => x.untranslated === true).length, 0)
    for (const item of allItems) {
      assert.equal(item.status, allEn.get(item.id)?.status, `${stem} status parity for ${item.id}`)
    }
  }

  const reviewAr = JSON.parse(readFileSync(join(ROOT, 'review/taxonomy-content.ar.json'), 'utf8'))
  assert.deepEqual(checkSchema(reviewAr, EXPORT_SCHEMA), [])
  assert.equal(reviewAr.language, 'ar')
  assert.equal(reviewAr.items.length, 772)

  const outDir = mkdtempSync(join(tmpdir(), '3lm-ar-release-bundle-'))
  try {
    const bundle = exportReleaseBundle(ROOT, outDir)
    assert.deepEqual(bundle.problems, [])
    assert.ok(existsSync(join(outDir, 'published/ar/sunni.json')))
    assert.ok(existsSync(join(outDir, 'published/ar/shia.json')))
    assert.ok(existsSync(join(outDir, 'published/ar/guides/sunni.html')))
    assert.ok(existsSync(join(outDir, 'published/ar/guides/shia.html')))
    assert.ok(existsSync(join(outDir, 'published/ar/exports/sunni-topics.csv')))
    assert.ok(existsSync(join(outDir, 'published/ar/exports/shia-topics.csv')))
    assert.equal(existsSync(join(outDir, 'review/taxonomy-content.ar.json')), false)
  } finally {
    rmSync(outDir, { recursive: true, force: true })
  }
})
