// Tests for offline educator HTML guides and UTF-8-BOM RFC 4180 CSV exports.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildEducatorArtifacts } from './export-educator.mjs'
import { parseCsvCells, scanHtmlText, scanCsvText, classify } from './check-arabic.mjs'

const sampleView = {
  version: '0.1.0',
  language: 'en',
  tradition: 'sunni',
  traditionLabel: "Sunni (Ahl al-Sunnah wa-l-Jama'ah)",
  hasReviewer: true,
  counts: { accepted: 2, awaiting: 0, draft: 1 },
  notice: 'This graph is being reviewed. Items marked draft have not been reviewed yet.',
  authority: 'hanafi',
  authorityLabel: 'Hanafi school',
  reference: 'safar-learn-about-islam',
  retired: [],
  statements: [
    {
      id: 'bo_aaaaaaaaa1',
      subject: 'History',
      subjectSlug: 'history',
      domain: 'Seerah',
      domainSlug: 'seerah',
      ageRangeStart: 6,
      ageRangeEnd: 7,
      graph: 'sunni',
      summary: 'Early life of Prophet Muhammad ﷺ in Makkah.',
      notTaught: false,
      authority: null,
      drawnFrom: ['safar-learn-about-islam'],
      status: 'accepted',
      shared: false,
    },
  ],
  topics: [
    {
      id: 'bt_aaaaaaaaa1',
      type: 'CONCEPTUAL',
      subject: 'History',
      subjectSlug: 'history',
      domain: 'Seerah',
      domainSlug: 'seerah',
      name: 'Names the birthplace of Prophet Muhammad ﷺ',
      description: 'The child names Makkah as the city where Prophet Muhammad ﷺ was born.',
      evidence: ['Names Makkah', 'Identifies Makkah as his birthplace'],
      assessmentPrompt: 'Ask {{name}} in which city Prophet Muhammad ﷺ was born.',
      selfContainedAssessment: true,
      applicability: 'all',
      standards: [],
      ageRangeStart: 6,
      ageRangeEnd: 7,
      graph: 'base',
      drawnFrom: ['safar-learn-about-islam', 'wf-tarbiyah'],
      claims: [{ text: 'Born in Makkah.', source: { work: 'ibn-ishaq', locator: 'Guillaume p. 69' }, grade: 'firm' }],
      status: 'accepted',
      shared: true,
    },
    {
      id: 'bt_bbbbbbbbb2',
      type: 'PROCEDURAL',
      subject: 'Worship and Rulings',
      subjectSlug: 'worship-and-rulings',
      domain: 'Prayer',
      domainSlug: 'prayer',
      name: 'Prays two units with class book order',
      description: 'The child prays two units in order.',
      evidence: ['Stands and bows in order', 'Completes prostration'],
      assessmentPrompt: 'Ask {{name}} to pray two units and check against their class book.',
      selfContainedAssessment: false,
      applicability: 'all',
      authority: 'hanafi',
      standards: [],
      ageRangeStart: 8,
      ageRangeEnd: 9,
      graph: 'sunni',
      drawnFrom: ['safar-learn-about-islam'],
      status: 'draft, not yet reviewed',
      shared: false,
    },
  ],
  dependencies: [
    {
      id: 'bl_aaaaaaaaa1',
      topicId: 'bt_bbbbbbbbb2',
      prerequisiteId: 'bt_aaaaaaaaa1',
      strength: 'hard',
      reason: 'Builds on foundational recognition.',
      graph: 'sunni',
      status: 'draft, not yet reviewed',
      shared: false,
    },
  ],
}

const sampleCw = {
  version: '0.1.0',
  tradition: 'sunni',
  notice: 'Informational mappings to public textbook catalogues; not endorsed by the respective publishers.',
  coverage: { mappedTopics: 1, totalNonLanguageTopics: 2, coveragePercent: 50 },
  series: [
    {
      referenceSlug: 'safar-learn-about-islam',
      shortLabel: 'Safar: Learn about Islam',
      defaultGranularity: 'unit',
      levels: ['Book 2', 'Book 4'],
      coverage: { mappedTopics: 1, totalNonLanguageTopics: 2, coveragePercent: 50 },
      entries: [
        {
          code: 'safar-learn-about-islam:b2-seerah',
          level: 'Book 2',
          unitOrLesson: 'History: Seerah',
          granularity: 'unit',
          topicIds: ['bt_aaaaaaaaa1'],
        },
      ],
      uncoveredByAgeBand: { '6-7': [], '8-9': ['bt_bbbbbbbbb2'], '10-12': [] },
    },
  ],
  byTopicId: {
    bt_aaaaaaaaa1: [
      {
        referenceSlug: 'safar-learn-about-islam',
        shortLabel: 'Safar: Learn about Islam',
        code: 'safar-learn-about-islam:b2-seerah',
        level: 'Book 2',
        unitOrLesson: 'History: Seerah',
        granularity: 'unit',
      },
    ],
  },
}

test('HTML guide enforces strict CSP, zero external URLs, status/standalone badges, print CSS, and hidden-prerequisite warning logic', () => {
  const { html } = buildEducatorArtifacts(sampleView, sampleCw, {
    ageBands: [{ start: 6, end: 7 }, { start: 8, end: 9 }, { start: 10, end: 12 }],
  })
  assert.match(html, /http-equiv="Content-Security-Policy"/)
  assert.match(html, /default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'/)
  assert.doesNotMatch(html, /<(?:script|img|link)\b[^>]*\b(?:src|href)=["']https?:/i)
  assert.doesNotMatch(html, /\bfetch\s*\(|\bXMLHttpRequest\b/)
  assert.match(html, /@media print/)
  assert.match(html, /break-inside:\s*avoid/)
  assert.match(html, /draft, not yet reviewed/)
  assert.match(html, /Requires class word\/surah list/)
  assert.match(html, /3lm Atlas · https:\/\/bearwitness\.fyi · CC BY-NC-SA 4\.0/)
  assert.match(html, /hidden-prereq-note/)
  assert.equal(scanHtmlText(html).filter((r) => classify(r.words) === 'confirm').length, 0)
})

test('CSV exports start with UTF-8 BOM, follow exact column contracts, preserve honorifics, and emit UNMAPPED_STANDARD_GAP rows', () => {
  const { topicsCsv, outlineCsv, crosswalksCsv } = buildEducatorArtifacts(sampleView, sampleCw, {
    ageBands: [{ start: 6, end: 7 }, { start: 8, end: 9 }, { start: 10, end: 12 }],
  })
  for (const csv of [topicsCsv, outlineCsv, crosswalksCsv]) {
    assert.equal(csv.charCodeAt(0), 0xfeff, 'CSV must begin with UTF-8 BOM')
    assert.equal(scanCsvText(csv).filter((r) => classify(r.words) === 'confirm').length, 0)
  }

  const topicCells = parseCsvCells(topicsCsv)
  const topicHeaders = topicCells.filter((c) => c.row === 1).map((c) => c.value)
  assert.deepEqual(topicHeaders, [
    'id', 'status', 'shared', 'age_band', 'age_range_start', 'age_range_end',
    'subject', 'strand', 'name', 'type', 'authority', 'applicability',
    'self_contained_assessment', 'description', 'mastery_signs', 'assessment_prompt',
    'hard_prerequisites', 'soft_prerequisites', 'source_citations', 'anchor_crosswalks',
    'keep_in_school', 'target_term_or_week', 'school_notes',
  ])
  assert.ok(topicsCsv.includes('Prophet Muhammad ﷺ'))

  const outlineHeaders = parseCsvCells(outlineCsv).filter((c) => c.row === 1).map((c) => c.value)
  assert.deepEqual(outlineHeaders, [
    'id', 'status', 'shared', 'age_band', 'subject', 'strand', 'not_taught', 'authority', 'summary', 'difference',
  ])

  const cwCells = parseCsvCells(crosswalksCsv)
  const cwHeaders = cwCells.filter((c) => c.row === 1).map((c) => c.value)
  assert.deepEqual(cwHeaders, [
    'reference_slug', 'series_label', 'level', 'unit_or_lesson', 'granularity',
    'crosswalk_code', 'mapping_status', 'topic_id', 'topic_name', 'age_band',
    'subject', 'strand', 'review_status', 'self_contained_assessment',
  ])
  assert.ok(crosswalksCsv.includes('MAPPED'))
  assert.ok(crosswalksCsv.includes('UNMAPPED_STANDARD_GAP'))
})

test('Arabic RTL educator artifacts emit <html lang="ar" dir="rtl">, data-subject-slug gap invariance, and localized 23/10/14-column UTF-8-BOM CSVs', () => {
  const arView = {
    ...sampleView,
    language: 'ar',
    dir: 'rtl',
    traditionLabel: 'أهل السنة والجماعة',
    authorityLabel: 'المذهب الحنفي',
    hasReviewer: false,
    counts: { accepted: 0, awaiting: 0, draft: 4 },
    notice: 'لم يراجع هذا المخطط أي مراجع بعد.',
    statements: [
      {
        ...sampleView.statements[0],
        subject: 'التاريخ',
        domain: 'السيرة النبوية',
        summary: 'حياة النبي محمد ﷺ المبكرة في مكة.',
        status: 'draft, not yet reviewed',
      },
    ],
    topics: [
      {
        ...sampleView.topics[0],
        subject: 'التاريخ',
        domain: 'السيرة النبوية',
        name: 'تسمية مولد النبي محمد ﷺ',
        description: 'يذكر الطفل أن مكة هي المدينة التي ولد فيها النبي محمد ﷺ.',
        evidence: ['يسمي مكة', 'يحدد مكة مولداً للنبي ﷺ'],
        assessmentPrompt: 'اسأل {{name}} في أي مدينة ولد النبي محمد ﷺ.',
        status: 'draft, not yet reviewed',
      },
      {
        ...sampleView.topics[1],
        subject: 'العبادات والأحكام',
        domain: 'الصلاة',
        name: 'صلاة ركعتين بالترتيب',
        description: 'يصلي الطفل ركعتين بالترتيب.',
        evidence: ['يقوم ويركع بالترتيب', 'يتم السجود'],
        assessmentPrompt: 'اطلب من {{name}} صلاة ركعتين.',
        status: 'draft, not yet reviewed',
      },
    ],
  }
  const { html, topicsCsv, outlineCsv, crosswalksCsv } = buildEducatorArtifacts(arView, sampleCw, {
    ageBands: [{ start: 6, end: 7 }, { start: 8, end: 9 }, { start: 10, end: 12 }],
  })
  assert.match(html, /<html lang="ar" dir="rtl">/)
  assert.match(html, /data-subject-slug="history"/)
  assert.match(html, /card\.dataset\.subjectSlug !== 'arabic'/)
  assert.match(html, /دليل منهج أطلس علم: أهل السنة والجماعة/)
  assert.match(html, /مسودة لم تراجع بعد/)
  assert.equal(scanHtmlText(html, { sacredOnly: true }).length, 0)

  for (const csv of [topicsCsv, outlineCsv, crosswalksCsv]) {
    assert.equal(csv.charCodeAt(0), 0xfeff)
    assert.equal(scanCsvText(csv, { sacredOnly: true }).length, 0)
  }
  assert.equal(parseCsvCells(topicsCsv).filter((c) => c.row === 1).length, 23)
  assert.equal(parseCsvCells(outlineCsv).filter((c) => c.row === 1).length, 10)
  assert.equal(parseCsvCells(crosswalksCsv).filter((c) => c.row === 1).length, 14)
})
