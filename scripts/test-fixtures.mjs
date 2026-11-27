// Shared fixtures for the validation tests.
// Uses the REAL JSON Schemas with a self-contained, hermetic in-memory dataset
// so schools customizing data/subjects.json or data/references.json do not
// break unit tests.
import { readFileSync } from 'node:fs'
import { hashOf } from './hash.mjs'

const root = new URL('../', import.meta.url)
const read = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'))
export const clone = (x) => structuredClone(x)

const SCHEMA_FILES = {
  traditions: 'traditions',
  subjects: 'subjects', ageBands: 'age-bands', reviewers: 'reviewers', references: 'references',
  works: 'works', outline: 'outline', topics: 'topics', dependencies: 'dependencies', retired: 'retired',
}
const SCHEMAS = Object.fromEntries(
  Object.entries(SCHEMA_FILES).map(([key, file]) => [key, read(`schema/${file}.schema.json`)]),
)

const FIXTURE_TRADITIONS = {
  version: 'v1',
  traditions: [
    {
      id: 'sunni',
      label: 'Sunni',
      fullLabel: 'Sunni (Ahl al-Sunnah wa-l-Jama\'ah)',
      defaultAuthority: 'hanafi',
      authorities: { hanafi: 'Hanafi school', shafii: 'Shafi\'i school', maliki: 'Maliki school', hanbali: 'Hanbali school' },
    },
    {
      id: 'shia',
      label: 'Twelver Shia',
      fullLabel: 'Twelver Shia (Ithna \'Ashari)',
      defaultAuthority: 'sistani',
      authorities: { sistani: 'Ayatullah al-Sistani' },
    },
  ],
}

const FIXTURE_AGE_BANDS = {
  version: 'v1',
  bands: [
    { start: 6, end: 7 },
    { start: 8, end: 9 },
    { start: 10, end: 12 },
  ],
}

const FIXTURE_SUBJECTS = {
  version: 'v1',
  subjects: [
    {
      slug: 'arabic',
      name: 'Arabic',
      domains: [
        { slug: 'reading-the-script', name: 'Reading the script', home: 'base', neutral: true },
        { slug: 'writing-letters-and-words', name: 'Writing Arabic letters and words', home: 'base', neutral: true },
        { slug: 'understanding-what-is-read', name: 'Understanding what is read', home: 'base', neutral: true },
        { slug: 'vocabulary', name: 'Vocabulary', home: 'base', neutral: true },
        { slug: 'listening-and-speaking', name: 'Listening and speaking', home: 'base', neutral: true },
        { slug: 'grammar-and-sentences', name: 'Grammar and sentence-making', home: 'base', neutral: true },
      ],
    },
    {
      slug: 'history',
      name: 'History',
      domains: [
        { slug: 'stories-of-the-prophets', name: 'Stories of the prophets', home: 'both', requiresClaims: true },
        { slug: 'seerah', name: 'Seerah', home: 'both', requiresClaims: true },
        { slug: 'later-history', name: 'Later history', home: 'tradition', requiresClaims: true },
      ],
    },
    {
      slug: 'quran-and-hadith',
      name: "Qur'an and Hadith",
      domains: [
        { slug: 'reciting', name: 'Reciting', home: 'both' },
        { slug: 'rules-of-recitation', name: 'Rules of recitation', home: 'base' },
        { slug: 'memorising-short-surahs', name: 'Memorising short surahs', home: 'both' },
        { slug: 'understanding-chosen-verses', name: 'Understanding chosen verses', home: 'both' },
        { slug: 'hadith', name: 'Hadith', home: 'tradition', requiresClaims: true },
      ],
    },
    {
      slug: 'beliefs',
      name: 'Beliefs',
      domains: [
        { slug: 'god-and-his-oneness', name: 'God and His oneness', home: 'both' },
        { slug: 'prophets-and-revelation', name: 'Prophets and revelation', home: 'both' },
        { slug: 'angels-jinn-and-shaytan', name: 'Angels, jinn and Shaytan', home: 'base' },
        { slug: 'the-hereafter', name: 'The Hereafter', home: 'both' },
        { slug: 'distinctive-creed-and-pillars', name: 'Distinctive creed and pillars', home: 'tradition' },
      ],
    },
    {
      slug: 'worship-and-rulings',
      name: 'Worship and Rulings',
      domains: [
        { slug: 'purification', name: 'Purification', home: 'both', requiresAuthority: true },
        { slug: 'prayer', name: 'Prayer', home: 'both', requiresAuthority: true },
        { slug: 'fasting-charity-and-pilgrimage', name: 'Fasting, charity and pilgrimage', home: 'both', requiresAuthority: true },
        { slug: 'lawful-and-unlawful', name: 'Lawful and unlawful', home: 'both', requiresAuthority: true },
        { slug: 'classifying-acts-and-following-a-scholar', name: 'Classifying acts and following a scholar', home: 'tradition', requiresAuthority: true },
        { slug: 'coming-of-age', name: 'Coming of age', home: 'tradition', requiresAuthority: true },
        { slug: 'duas', name: "Du'as", home: 'both', requiresAuthority: true },
        { slug: 'festivals-and-the-calendar', name: 'Festivals and the calendar', home: 'both', requiresAuthority: true },
      ],
    },
    {
      slug: 'character',
      name: 'Character',
      domains: [
        { slug: 'manners', name: 'Manners', home: 'both' },
        { slug: 'dealing-with-others', name: 'Dealing with others', home: 'both' },
        { slug: 'following-the-prophets-example', name: 'Following the example of the Prophet Muhammad ﷺ', home: 'both' },
        { slug: 'knowing-and-bettering-oneself', name: 'Knowing and bettering oneself', home: 'both' },
        { slug: 'health-animals-and-the-environment', name: 'Health, animals and the environment', home: 'both' },
      ],
    },
  ],
}

const FIXTURE_REFERENCES = {
  version: 'v1',
  references: [
    {
      slug: 'safar-learn-about-islam',
      title: 'Learn about Islam (Safar curriculum overview)',
      publisher: 'Safar Publications',
      url: 'https://docs.safarpublications.org/syllabus',
      tradition: 'sunni',
      usedFor: ['sunni'],
      authority: 'hanafi',
      rights: 'All rights reserved.',
      permission: { state: 'none', date: null },
      role: 'reference',
      printsAgeOrGrade: true,
    },
    {
      slug: 'talimi-board-kzn',
      title: "Ta'limi Board KZN maktab programme",
      publisher: 'Jamiatul Ulama KZN',
      url: 'https://talimiboardkzn.org/overview.pdf',
      tradition: 'sunni',
      usedFor: ['sunni'],
      authority: null,
      rights: 'Not recorded.',
      permission: { state: 'none', date: null },
      role: 'read',
      printsAgeOrGrade: true,
    },
    {
      slug: 'wf-tarbiyah',
      title: 'MCE Tarbiyah curriculum overview',
      publisher: 'World Federation of KSIMC',
      url: 'https://madrasahonline.org/overview.pdf',
      tradition: 'shia',
      usedFor: ['shia'],
      authority: 'sistani',
      rights: 'All Rights Reserved.',
      permission: { state: 'none', date: null },
      role: 'reference',
      printsAgeOrGrade: true,
    },
    {
      slug: 'sim-stanmore-teachers-notes-2017',
      title: "Stanmore Teacher's Notes 2017",
      publisher: 'Shia Ithna-asheri Madressa',
      url: 'https://madressa.net/notes',
      tradition: 'shia',
      usedFor: ['shia'],
      authority: null,
      rights: 'All Rights Reserved.',
      permission: { state: 'none', date: null },
      role: 'read',
      printsAgeOrGrade: true,
    },
  ],
}

const FIXTURE_WORKS = {
  version: 'v1',
  works: [
    { id: 'quran', title: "The Qur'an", author: null, tradition: 'shared', kind: 'scripture', registeredBy: 'maintainer', registeredOn: '2026-11-01' },
    { id: 'bukhari', title: 'Sahih al-Bukhari', author: 'al-Bukhari', tradition: 'sunni', kind: 'hadith', registeredBy: 'Sara Ahmed', registeredOn: '2026-11-01' },
    { id: 'kafi', title: 'al-Kafi', author: 'al-Kulayni', tradition: 'shia', kind: 'hadith', registeredBy: 'Ali Rezai', registeredOn: '2026-11-01' },
  ],
}

// Ids: a fixed prefix plus a number padded to ten characters.
const padded = (n) => String(n).padStart(10, '0')
export const tid = (n) => `bt_${padded(n)}`
export const sid = (n) => `bo_${padded(n)}`
export const lid = (n) => `bl_${padded(n)}`

const defaultDrawnFor = (graph) =>
  graph === 'sunni'
    ? ['safar-learn-about-islam', 'talimi-board-kzn']
    : graph === 'shia'
      ? ['wf-tarbiyah', 'sim-stanmore-teachers-notes-2017']
      : ['safar-learn-about-islam', 'wf-tarbiyah']

export function validTopic(overrides = {}) {
  const graph = overrides.graph ?? 'base'
  const subject = overrides.subject ?? 'Arabic'
  const domain = overrides.domain ?? 'Reading the script'
  const needsClaimDefault = (subject === 'History' || domain === 'Hadith') && !('claims' in overrides)
  const defaultClaim = graph === 'shia'
    ? [{ text: 'A narrated report.', source: { work: 'kafi', locator: 'Vol. 1, no. 1' }, grade: 'narrated', refs: [] }]
    : graph === 'sunni'
      ? [{ text: 'A narrated report.', source: { work: 'bukhari', locator: 'Book 1, no. 1' }, grade: 'narrated', refs: [] }]
      : [{ text: 'The first revelation came in a cave.', source: { work: 'quran', locator: '96:1-5' }, grade: 'firm', refs: [] }]
  const { counterpart, ...rest } = overrides
  const counterparts = rest.counterparts ?? (counterpart ? [counterpart] : [])
  return {
    id: tid(1), type: 'CONCEPTUAL', subject, domain,
    name: 'Names the letters', description: 'The child can name every letter of the alphabet.',
    evidence: ['Says the name of each letter', 'Points to a letter when it is named', 'Reads the alphabet in order'],
    assessmentPrompt: 'Ask {{name}} to say the name of each letter.',
    selfContainedAssessment: true,
    ageRangeStart: 6, ageRangeEnd: 7, standards: [], centrality: null, graph,
    authority: null,
    drawnFrom: defaultDrawnFor(graph),
    agesByTradition: null,
    claims: needsClaimDefault ? defaultClaim : [],
    difference: null,
    counterparts,
    draftSince: null,
    reviews: {},
    ...rest,
  }
}

export function validStatement(overrides = {}) {
  const graph = overrides.graph ?? 'base'
  return {
    id: sid(1), subject: 'Arabic', domain: 'Reading the script', ageRangeStart: 6, ageRangeEnd: 7,
    graph, summary: 'Names the letters of the alphabet.', notTaught: false, authority: null,
    drawnFrom: defaultDrawnFor(graph), claims: [], difference: null,
    draftSince: null, reviews: {},
    ...overrides,
  }
}

export function validLink(overrides = {}) {
  return {
    id: lid(1), topicId: tid(2), prerequisiteId: tid(1), graph: 'base', strength: 'hard',
    reason: 'The child must know the letters before joining them.', draftSince: null, reviews: {},
    ...overrides,
  }
}

export const validClaim = (overrides = {}) => ({
  text: 'The first revelation came in a cave.', source: { work: 'quran', locator: 'Chapter 96' },
  grade: 'firm', refs: [], ...overrides,
})

// One valid statement for every strand and band, so the outline is complete (O-02).
export function completeOutline() {
  const statements = []
  let n = 100
  const authorityOf = { sunni: 'hanafi', shia: 'sistani' }
  for (const subject of FIXTURE_SUBJECTS.subjects) {
    for (const strand of subject.domains) {
      for (const band of FIXTURE_AGE_BANDS.bands) {
        const graphs = strand.home === 'tradition' ? ['sunni', 'shia'] : ['base']
        for (const graph of graphs) {
          statements.push(validStatement({
            id: sid(n++),
            subject: subject.name,
            domain: strand.name,
            subjectSlug: subject.slug,
            domainSlug: strand.slug,
            ageRangeStart: band.start,
            ageRangeEnd: band.end,
            graph,
            drawnFrom: defaultDrawnFor(graph),
            authority: strand.requiresAuthority && graph !== 'base' ? authorityOf[graph] : null,
          }))
        }
      }
    }
  }
  return { version: 'v1', statementCount: statements.length, statements }
}

// A valid dataset with no topics and no links.
export function fixtureData() {
  return clone({
    traditions: FIXTURE_TRADITIONS,
    subjects: FIXTURE_SUBJECTS,
    ageBands: FIXTURE_AGE_BANDS,
    references: FIXTURE_REFERENCES,
    works: FIXTURE_WORKS,
    reviewers: {
      version: 'v1',
      reviewers: [
        { name: 'Sara Ahmed', traditions: ['sunni'], since: '2026-11-01' },
        { name: 'Ali Rezai', traditions: ['shia'], since: '2026-11-01' },
      ],
    },
    outline: completeOutline(),
    topics: { version: 'v1', topicCount: 0, topics: [] },
    dependencies: { version: 'v1', edgeCount: 0, dependencies: [] },
    retired: { version: 'v1', retired: [] },
    releasedIds: null,
    schemas: SCHEMAS,
  })
}

// Setters that keep the declared counts equal to the records (S-02).
export function withStatements(data, ...statements) {
  data.outline.statements = statements
  data.outline.statementCount = statements.length
  return data
}
export function withTopics(data, ...topics) {
  data.topics.topics = topics
  data.topics.topicCount = topics.length
  return data
}
export function withLinks(data, ...links) {
  data.dependencies.dependencies = links
  data.dependencies.edgeCount = links.length
  return data
}

// A fixture with only these topics (and the complete outline).
export const dataWithTopics = (...topics) => withTopics(fixtureData(), ...topics)
export const dataWithLinks = (topics, ...links) => withLinks(withTopics(fixtureData(), ...topics), ...links)

// A review record that is current for the item as it stands now.
export function reviewOf(item, by, overrides = {}) {
  const status = overrides.status ?? 'accepted'
  const base = {
    status,
    by,
    on: '2026-11-02',
    checks: status === 'accepted' ? ['teaching'] : [],
    hash: hashOf(item),
  }
  return { ...base, ...overrides }
}

// Helpers for reading a report.
export const rulesOf = (report) => [...new Set(report.failures.map((f) => f.rule))]
export const warningRulesOf = (report) => [...new Set(report.warnings.map((f) => f.rule))]
export const hasRule = (report, rule) => report.failures.some((f) => f.rule === rule)
