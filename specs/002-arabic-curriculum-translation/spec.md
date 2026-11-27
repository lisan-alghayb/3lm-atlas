# Feature Specification: Complete Arabic Curriculum Edition & Educator Packs

**Feature Branch**: `002-arabic-curriculum-translation`

**Created**: 2026-11-25

**Status**: Draft

**Input**: User description: "Translate the full Ages 6–12 3lm Atlas curriculum corpus (all 195 outline statements, 328 learning topics, and 249 prerequisite links) into Modern Standard Arabic, publish the Arabic Sunni and Twelver Shia curriculum views, and generate right-to-left offline educator guides, spreadsheet packs, and scholar review exports."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Complete Ages 6–12 Arabic Curriculum Map for Sunni and Twelver Shia Views (Priority: P1)

An Arabic-speaking madrasah coordinator, Islamic school teacher, parent, or curriculum builder opens the published Arabic edition of 3lm Atlas for their tradition (Sunni following the Hanafi school, or Twelver Shia following Ayatullah al-Sistani) and reads every outline statement, learning topic, mastery sign, parent/teacher check prompt, classical source-backed claim summary, tradition difference note, and prerequisite learning-order rationale across Ages 6 to 12 in clear, natural Modern Standard Arabic — with zero untranslated English fallbacks, accurate classical terminology, respectful Arabic honorifics, and zero verbatim Qur'an verses or hadith quotations.

**Why this priority**: Without complete, accurate Arabic prose across all 772 curriculum items, Arabic-medium Islamic schools, weekend madaris, and families in the Arab world and diaspora cannot adopt or evaluate the standard in their language of instruction.

**Independent Test**: Open the published Arabic Sunni and Twelver Shia curriculum editions and verify that 100% of included outline statements, topics, claims, difference notes, and prerequisite reasons appear in Arabic with zero untranslated fallback items, preserved permanent item identifiers, and zero sacred-text or structural validation failures.

**Acceptance Scenarios**:

1. **Given** the complete canonical English curriculum across Ages 6–7, 8–9, and 10–12 (six subjects, shared base plus Sunni and Twelver Shia graphs), **When** the Arabic edition is published for Sunni and Twelver Shia views, **Then** every published statement, topic, claim summary, difference note, and prerequisite link displays localized Modern Standard Arabic prose with `0` untranslated fallback entries and explicit right-to-left reading direction metadata.
2. **Given** a topic with multiple observable mastery signs, a parent/teacher check prompt containing the learner-name placeholder, and classical source-backed claims, **When** its Arabic translation is validated and published, **Then** the Arabic topic preserves the exact count and order of mastery signs and claims, retains the learner-name placeholder in natural Arabic phrasing, and keeps canonical source work identifiers, locators, and reliability grades intact.
3. **Given** tradition-specific terminology and revered figures across Sunni and Twelver Shia items (including Prophet Muhammad ﷺ, Lady Fatima al-Zahra, the Companions, and the Twelve Imams such as Imam al-Hasan and Imam al-Husayn), **When** rendered in Arabic, **Then** each item uses authentic Arabic names and tradition-appropriate honorifics without transliteration ambiguity, sectarian blending, or religious rulings.

---

### User Story 2 - Right-to-Left Offline Printable Guides and Spreadsheet Packs for Arabic Educators (Priority: P2)

A non-technical school principal, curriculum lead, or parent who works in Arabic opens a self-contained, offline-ready, right-to-left printable Arabic curriculum guide in any standard browser — or opens Arabic scope-and-sequence, outline, and textbook-crosswalk spreadsheets in common spreadsheet software — to filter outcomes by age band, subject, review status, textbook alignment, or mastery-check type and customize their school's term plan without developer tools.

**Why this priority**: Schools and weekend madaris adopting an Arabic curriculum standard need ready-to-print right-to-left guides and spreadsheet tables they can share with teachers and boards immediately, matching the usability of the English educator packs.

**Independent Test**: Open the Arabic Sunni and Twelver Shia printable curriculum guides offline and verify right-to-left layout, localized Arabic headings/badges/filters, accurate hidden-prerequisite warnings, and clean print output; open the Arabic topics, outline, and crosswalk spreadsheet exports and verify clean Arabic character rendering, localized curriculum prose, and editable school-planning columns.

**Acceptance Scenarios**:

1. **Given** a non-technical Arabic-speaking educator opening the Arabic Sunni or Twelver Shia printable guide offline, **When** they filter by age band, subject, review status, anchor textbook series, or self-contained check type, **Then** the page renders in right-to-left Arabic layout with localized headings, status badges, filter controls, and dynamic warnings whenever a topic's hard prerequisite is hidden by the active filter.
2. **Given** a curriculum coordinator importing the Arabic topics, outline, or textbook-crosswalk spreadsheet file into standard spreadsheet software, **When** the file loads, **Then** Arabic script renders without character corruption, every row displays the localized Arabic topic/statement prose alongside its permanent curriculum identifier and classical citations, and blank school-customization columns are ready for local term planning.

---

### User Story 3 - Independent Arabic Scholar Review Readiness and Public Bundle Integrity (Priority: P3)

A qualified Arabic-speaking Sunni or Twelver Shia human scholar receives a structured Arabic review package containing every translated item for their tradition alongside its canonical source linkage, while public readers clearly see honest draft review status on Arabic translations until human scholar sign-off is recorded — and the public distribution bundle ships all Arabic views and educator packs cleanly with zero leaked internal notes.

**Why this priority**: In Islamic creed, history, and worship, translation choices carry doctrinal weight; preserving strict human-only scholar review per language and tradition upholds Charter integrity while enabling immediate public draft evaluation and scholar onboarding.

**Independent Test**: Export the Arabic scholar review queue and verify all 772 translated items are represented with current translation hashes; verify that published Arabic items carry explicit draft status with zero automated or fabricated scholar approvals; generate the public release bundle and verify that Arabic editions and educator packs are included with zero leaked internal files or sacred-text violations.

**Acceptance Scenarios**:

1. **Given** all 772 curriculum items are translated into Arabic and no human Arabic reviewer has signed off yet, **When** the Arabic curriculum views and educator guides are published, **Then** every translated item is transparently labeled as an unreviewed draft with a clear Arabic graph-level review notice, and zero automated or English-only scholar approvals are carried over onto Arabic prose.
2. **Given** the maintainer prepares an Arabic review batch for human Sunni and Twelver Shia scholars, **When** the Arabic review package is exported, **Then** every translated statement, topic, and prerequisite link matching the current English baseline is included with its localized Arabic text, tradition scope, and tamper-evident content digest.
3. **Given** the maintainer packages a clean public distribution bundle, **When** bundle hygiene verification runs, **Then** the published Arabic views, right-to-left educator guides, and Arabic spreadsheet packs are included and pass sacred-text and boundary checks with zero leaked private syllabus notes or scratch drafts.

---

### Edge Cases

- **Canonical English source drift**: What happens if an English statement, topic, or link is edited after its Arabic translation was written? Validation raises a source-drift warning, and publishing automatically falls back to the updated canonical English wording (explicitly tagged as untranslated) rather than serving stale translated religious content, while keeping all prerequisite links unbroken.
- **Sacred-text boundary inside Arabic script**: How does verification distinguish normal multi-word Arabic curriculum prose from forbidden sacred quotations? Arabic translation files, published Arabic views, right-to-left educator guides, and Arabic spreadsheet packs allow natural Modern Standard Arabic sentences while strictly blocking verbatim Qur'anic verses, ornate Qur'anic brackets, end-of-ayah/tajwid stop marks, Bismillah ligatures, and direct hadith quotation formulas.
- **Untaught age-band slots (`notTaught`)**: What happens for the 8 outline statements where a strand is intentionally not taught in a given age band? The Arabic translation entry records a null summary (matching the canonical item) while still translating any tradition `difference` note if present, and right-to-left guides render a clear localized Arabic "not taught at this age" message.
- **Learner-name token and punctuation discipline**: What happens if a translated check prompt omits or alters the learner-name placeholder (`{{name}}`) or introduces forbidden em dashes (`—`)? Validation fails immediately until the exact placeholder token is restored in natural Arabic sentence order and em dashes are replaced with standard Arabic punctuation.
- **Arabic-subject literacy topics**: How should topics in the Arabic language subject (such as recognizing individual letters, vowel marks, or basic Arabic words) be worded when the entire curriculum is in Arabic? Descriptions, mastery signs, and check prompts are written in clear Modern Standard Arabic for the teacher/parent while naming the target letter, vowel mark, or skill unambiguously without quoting Qur'anic verses.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The curriculum repository MUST provide complete Modern Standard Arabic translations for 100% of canonical Ages 6–12 items: all `195` outline statements, `328` learning topics, and `249` prerequisite dependency links (`772` items total).
- **FR-002**: Every translated item MUST record the exact content digest of the canonical English item it translates so any future English wording change is detected automatically and never published silently alongside outdated Arabic prose.
- **FR-003**: Every translated topic MUST maintain strict structural parity with its canonical item: the exact same number and order of observable mastery signs (`2` to `5`), preservation of the literal `{{name}}` learner placeholder inside the parent/teacher check prompt, translated `difference` notes wherever present on the canonical item, and one-to-one translated `claims` summaries paired with invariant classical work identifiers, locators, verse references, and reliability grades.
- **FR-004**: Every translated outline statement marked `notTaught` MUST preserve a `null` summary (translating `difference` when present), and every taught outline statement MUST provide a non-empty Arabic summary (plus translated `difference` and `claims` where present).
- **FR-005**: All Arabic translations, labels, guides, and exports MUST obey Charter reverence and style rules: zero verbatim Qur'anic verses or hadith text, zero ornate verse brackets or direct sacred-quotation formulas, zero em dashes, and consistent, respectful Arabic names and honorifics for revered figures in each tradition (including `النبي محمد ﷺ` and `عليه السلام` / `عليها السلام` where applicable).
- **FR-006**: Arabic (`ar`) MUST be enabled as an active published language so standard build and verification workflows generate and maintain complete published Arabic curriculum views alongside the canonical English views and record their integrity digests in the release manifest.
- **FR-007**: Published Arabic views and translations MUST enforce independent human-only scholar review per language and tradition: English scholar acceptances MUST NOT transfer to Arabic prose, no automated agent may record review decisions, and unreviewed Arabic translations MUST publish transparently with draft status and localized Arabic review notices until an Arabic-listed human scholar accepts them.
- **FR-008**: The educator export workflow MUST generate self-contained, offline-openable, right-to-left (`rtl`) printable Arabic curriculum guides for each published tradition view, featuring localized Arabic headings, metadata summaries, review-status and mastery-check badges, interactive filters (age band, subject, review status, anchor textbook series, check type), and hidden-prerequisite alerts.
- **FR-009**: The educator export workflow MUST generate spreadsheet-ready Arabic topics, outline, and textbook-crosswalk tables for each published tradition view, encoded so Arabic script opens cleanly in mainstream spreadsheet applications without character corruption and preserving blank school-customization columns.
- **FR-010**: Automated sacred-text and repository hygiene checks MUST inspect all Arabic translation files, published Arabic views, right-to-left printable guides, Arabic spreadsheet exports, and packaged public release bundles using Arabic-script-aware sacred-quote detection (blocking sacred-text quotations while permitting normal Arabic instructional prose in Arabic-targeted artifacts, and retaining strict multi-word Arabic-run detection on English artifacts).
- **FR-011**: The scholar review export workflow MUST export all current Arabic translations (`772` items) into a schema-valid Arabic review package ready for human Sunni and Twelver Shia Arabic reviewers without leaking private working notes into the public distribution bundle.
- **FR-012**: Public distribution bundle packaging MUST include the published Arabic curriculum views, right-to-left printable Arabic educator guides, and Arabic spreadsheet exports while continuing to exclude all private syllabus working notes, scratch drafts, raw authoring files, and review queues.

### Key Entities *(include if feature involves data)*

- **Arabic Item Translation**: Localized Modern Standard Arabic prose for a canonical outline statement, learning topic, or prerequisite link, bound by permanent canonical ID and canonical source digest, with optional independent per-tradition Arabic scholar review records and draft-publication dates.
- **Published Arabic Tradition View**: A self-contained, right-to-left published curriculum graph for one tradition (Sunni or Twelver Shia), combining localized tradition/authority/subject/strand labels, localized item prose, invariant IDs and classical source locators, and Arabic-specific review status counts and notices.
- **Arabic Educator Pack**: Offline right-to-left printable curriculum guides and UTF-8 spreadsheet tables (topics, outline, and textbook crosswalks) projected from each published Arabic tradition view for non-technical school coordinators, teachers, and parents.
- **Arabic Scholar Review Queue**: A structured review export of all current Arabic item translations awaiting or holding human scholar review per tradition, binding each decision to both the English source digest and the Arabic translation digest.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `100%` of canonical curriculum items across Ages 6–12 (`195` outline statements, `328` learning topics, `249` prerequisite links, and all `273` source-backed topic claim summaries and `173` tradition difference notes) are translated in the Arabic overlay with `0` source-digest drift warnings and `0` untranslated fallback items in the published Arabic Sunni and Twelver Shia views.
- **SC-002**: `100%` of automated data, schema, translation parity, sacred-text reverence, publish-integrity, educator-artifact, test-suite, and release-gate checks pass with `0` failures.
- **SC-003**: A non-technical Arabic-speaking educator can open either the Sunni or Twelver Shia Arabic printable curriculum guide offline in any modern desktop or mobile browser, view the entire curriculum in right-to-left Arabic layout, filter by age band, subject, review status, or textbook series, and print a clean scope-and-sequence without internet access or developer tools.
- **SC-004**: Importing any of the Arabic educator spreadsheet files (topics, outline, crosswalks) into standard spreadsheet software displays readable Arabic text, intact curriculum IDs, classical citations, and editable school-planning columns with `0` garbled characters or broken rows.
- **SC-005**: `100%` of published Arabic items display honest unreviewed draft status prior to human Arabic scholar sign-off (`0` fabricated or carried-over English review acceptances), while the exported Arabic scholar review package covers `100%` of translated items ready for human Sunni and Twelver Shia Arabic reviewers.
- **SC-006**: The packaged public release bundle includes all published Arabic curriculum views, right-to-left printable guides, and Arabic spreadsheet exports while passing bundle boundary and sacred-text verification with `0` hygiene violations.

## Assumptions

- **Modern Standard Arabic register**: Translations use clear, accessible Modern Standard Arabic (*al-Fusha al-Muyassara*) appropriate for teachers, school coordinators, and parents across Arab-world and international bilingual Islamic schools, avoiding regional colloquialisms while using standard classical Islamic terms familiar to each tradition (`أصول الدين`, `فروع الدين`, `التقليد`, `المذهب الحنفي`, etc.).
- **Invariant identifiers and source locators**: Permanent item IDs (`bo_`, `bt_`, `bl_`), reference syllabus slugs, classical work IDs (`bukhari`, `muslim`, `kafi`, `irshad`, etc.), locator strings, Qur'anic `surah:ayah` references, and textbook crosswalk codes remain canonical and language-neutral so cross-language alignment is lossless.
- **Anchor textbook crosswalk labels**: Classroom textbook crosswalks continue to map to the four v0.1 English anchor series (`Safar`, `An Nasihah`, `MCE Tarbiyah`, `Al-Kisa Steps to Perfection`); Arabic crosswalk spreadsheets and guide chips localize surrounding UI labels and topic names/strands while keeping canonical book/level/code identifiers intact so bilingual schools using those books can cross-reference them directly.
- **Human-only Arabic scholar review**: Per `CHARTER.md` §5 and Constitution Principle IV, no automated model will add or simulate Arabic scholar reviews; the scholar reviewer registry stays unchanged until human Arabic reviewers are onboarded, so initial published Arabic items legitimately carry unreviewed draft status under the Charter's no-reviewer-yet draft provision.
