# Feature Specification: Adoptable v0.1 Curriculum Standard Wedge

**Feature Branch**: `001-adoptable-curriculum-standard`

**Created**: 2026-11-24

**Status**: Draft

**Input**: Assessment handoff (`curriculum-standard-roadmap` -> Option B: Adoptable v0.1 Wedge — Scoped Scholar Release, Anchor Book Crosswalks & Open ID Alignment)

## Clarifications

### Session 2026-11-25

- Q: How should the filterable, printable educator curriculum guides and spreadsheet-ready exports be delivered so non-technical teachers and parents can use them without developer tools? (FR-007) → A: Ship self-contained, offline-openable printable curriculum guides (with built-in filtering) and spreadsheet-ready tabular files directly inside the repository's published release bundle, independent of any external web application.
- Q: If a human scholar objects to or requests wording edits on an individual Age Band 6-7 item during v0.1 review, should that single item block the entire v0.1 release or be withheld until re-reviewed? (FR-002) → A: Require 100% of Age Band 6-7 subject strands to have scholar-accepted outline coverage and 100% of published Age Band 6-7 items to be scholar-accepted, while temporarily withholding individual objected or re-worded 6-7 topics (and dependent links) until re-reviewed.
- Q: Because public catalogues for the four anchor textbook series expose different levels of detail, what identifier granularity should topic crosswalk mappings record? (FR-005) → A: Record the finest publicly verifiable level per series (book/unit/lesson when public; book/grade-level when lessons are behind logins), treated as non-doctrinal alignment metadata that does not reset prior scholar topic acceptance.
- Q: Which published topic attributes may commercial publishers and apps display royalty-free when claiming alignment, versus which prose attributes require a commercial license? (FR-009) → A: Structural alignment metadata (outcome ID, topic title, subject/strand, age band, tradition/authority, prerequisite IDs, and crosswalk codes) is royalty-free for commercial alignment; reproducing or bundling curated prose (descriptions, mastery signs, check prompts, outline summaries, and source claims) requires a commercial license.
- Q: How should the v0.1 release bundle and public feedback channel be exposed to external schools and builders while keeping private working drafts and syllabus notes protected? (FR-010) → A: Export and publish clean, self-contained v0.1 release bundles, governance/policy docs, and public issue reporting to a dedicated public repository while keeping internal working notes and unmerged scratch drafts private.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Access a Ratified, Scholar-Verified Baseline Curriculum Release (Priority: P1)

A madrasah coordinator, Islamic school teacher, or parent evaluating 3lm Atlas opens the published Sunni or Twelver Shia curriculum standard for ages 6 to 12 and finds an approved project charter alongside a versioned v0.1 release containing human-scholar-accepted learning outcomes, clear review-status labels on every item, and verified classical source references — rather than an empty placeholder.

**Why this priority**: Without an approved charter and a non-empty, human-reviewed published release, no school, family, or resource creator can trust, inspect, or adopt the standard.

**Independent Test**: Verify that a versioned v0.1 curriculum release is publicly available for both Sunni and Twelver Shia traditions under a ratified charter, with every accepted item backed by human scholar sign-off and verified source references, and zero unreviewed items presented as accepted.

**Acceptance Scenarios**:

1. **Given** the project charter has been ratified by the maintainer and initial scholar review decisions are recorded, **When** an educator opens the published Sunni or Twelver Shia curriculum release, **Then** they see a non-empty set of human-accepted learning outcomes, outline statements, and prerequisite links with explicit tradition and legal-authority attribution.
2. **Given** an item in the shared base has been accepted by only one tradition's scholar or awaits review, **When** a reader inspects that tradition's published view, **Then** the item's review status (`accepted`, `partially-accepted`, or `draft, not yet reviewed` per release policy) is unmistakably displayed and never mislabeled as fully accepted.
3. **Given** any historical or hadith claim in the published release, **When** a scholar or educator checks its source citation, **Then** it cites a verified chapter/verse or collection/locator with an accuracy grade and contains zero verbatim sacred text.

---

### User Story 2 - Bridge Existing Classroom Textbooks to Standard Outcomes (Priority: P2)

A weekend madrasah lead or Islamic school teacher already teaching from a widely used classroom textbook series looks up their book and grade/level to see which 3lm Atlas learning outcomes it covers, what prerequisite outcomes precede each topic, and which standard outcomes remain uncovered by their current book.

**Why this priority**: Volunteer teachers and schools rarely abandon existing coursebooks overnight; mapping popular classroom series to 3lm Atlas gives educators immediate Monday-morning utility without changing books.

**Independent Test**: Select a single grade/book in a supported Sunni or Twelver Shia anchor series and verify that an educator can view all mapped 3lm Atlas topics, their prerequisite relationships, and any unmapped standard outcomes for the corresponding age band.

**Acceptance Scenarios**:

1. **Given** an educator teaches from a supported anchor curriculum series for their tradition, **When** they filter or look up a specific level/grade of that series, **Then** they receive the list of aligned 3lm Atlas topics using only public level/unit/lesson identifiers without reproducing copyrighted textbook passages.
2. **Given** a 3lm Atlas topic whose mastery check previously depended on a specific textbook's word or surah list, **When** an educator or parent views that topic in the standard, **Then** the topic either provides a self-contained mastery check or explicitly flags that an external class list is required.

---

### User Story 3 - Browse, Subset, and Print an Adapted School Map Without Technical Tools (Priority: P3)

A non-technical school principal, curriculum committee member, or homeschooling parent browses the curriculum standard, filters it by tradition, age band, subject, review status, or aligned textbook series, and prints or exports a readable scope-and-sequence packet and mastery checklist for a staff or board meeting without installing developer software or editing raw data files.

**Why this priority**: Eliminates the programmer-only barrier that currently prevents real educators, school boards, and parents from evaluating or customizing the standard.

**Independent Test**: Have a non-technical educator produce a printable and spreadsheet-compatible scope-and-sequence packet for one tradition and age band in under 5 minutes without installing any technical tools.

**Acceptance Scenarios**:

1. **Given** a non-technical educator opening the self-contained curriculum guide from the published release bundle, **When** they filter by tradition (Sunni or Twelver Shia), age band (`6-7`, `8-9`, or `10-12`), review status, aligned textbook, and desired subjects, **Then** they can read and print a clean scope-and-sequence document offline showing learning outcomes, observable mastery signs, check prompts, prerequisites, and review statuses.
2. **Given** a curriculum coordinator preparing a school syllabus customization, **When** they open the tabular spreadsheet files included directly in the published release bundle, **Then** they receive structured tables they can edit in standard office spreadsheet tools to mark kept, deferred, or reordered topics for their school.

---

### User Story 4 - Reference Outcome IDs in External Materials & Onboard Pilot Schools (Priority: P4)

An independent worksheet creator, textbook publisher, educational app builder, or prospective pilot school board reviews clear licensing and pilot-adoption documentation confirming how to reference 3lm Atlas outcome identifiers lawfully, credit the standard with non-endorsement wording, and register pilot feedback or errors.

**Why this priority**: Clear, frictionless alignment rules enable ecosystem network effects across third-party resources and support onboarding the first two adopting institutions needed to form the project's multi-party steering group.

**Independent Test**: Verify that a third-party resource creator and a prospective pilot school administrator can each determine alignment permissions, required attribution wording, and feedback/onboarding steps directly from published project documents without requiring ad-hoc email rulings for standard cases.

**Acceptance Scenarios**:

1. **Given** an external educator, publisher, or app creator aligning their own original lessons to 3lm Atlas outcomes, **When** they consult the commercial and trademark policy documents, **Then** they find explicit rules stating what outcome identifiers/labels may be referenced, the exact required attribution and non-endorsement notice, and what constitutes restricted bulk redistribution of curated prose.
2. **Given** a pilot school or educator discovering a content error, missing source, or age-band mismatch, **When** they submit an error report or proposal through the documented public channel, **Then** it is logged in the public reports register and receives an initial maintainer response within 14 calendar days.

---

### Edge Cases

- **Tradition objection on a shared item**: What happens when one tradition's scholar accepts a shared (`base`) item while the other tradition's scholar objects to it? The item MUST immediately be withheld from the shared base across views and split or moved into tradition-specific graphs rather than blended or shown as accepted.
- **Post-review wording edits or single-item objections in Age Band 6-7**: What happens when a typo fix, source addition, or scholar objection affects an individual Age Band `6-7` topic before v0.1 cuts? Its prior acceptance becomes stale (or objected) and that topic — along with any prerequisite links depending on it — MUST be temporarily withheld from the published view until re-verified by the relevant human scholar(s), without blocking the rest of the v0.1 release so long as every Age Band `6-7` subject strand retains accepted outline coverage.
- **Fee-charging non-profit weekend madrasahs**: How are tuition-charging non-profit schools and masjids treated under licensing? Policy MUST explicitly classify cost-recovery/non-profit school instruction cleanly rather than leaving it in an ambiguous grey zone.
- **Unmapped or single-syllabus topics**: What happens when a standard topic has no counterpart in a school's chosen textbook series, or rests on only a single source syllabus? Unmapped topics MUST appear clearly as coverage gaps in crosswalk views, and single-syllabus concentration warnings MUST be resolved or explicitly confirmed by the tradition's scholar reviewer before `accepted` publication.
- **Prerequisite across unreviewed or filtered items**: What happens if an accepted topic has a hard prerequisite that has not yet passed scholar review, or if an educator filters out a subject? Published accepted slices MUST remain self-consistent with no broken hard-prerequisite chains, and subset exports MUST warn or surface external prerequisites when a linked topic lies outside the selected filter.
- **Public release boundary hygiene**: What happens if internal working syllabus notes or unmerged scratch drafts exist in the authoring workspace when preparing a public release? The public release export MUST package only ratified governance/policy documents, validated published tradition views, educator guides, spreadsheet tables, and public feedback templates — strictly excluding private syllabus notes and unmerged scratch artifacts.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Project governance MUST ratify the draft project charter with a dated maintainer approval entry — explicitly authorizing phased draft publication alongside human-reviewed slices — and synchronize the ratification date across project governance records prior to publishing v0.1.
- **FR-002**: The v0.1 public curriculum release MUST publish non-empty Sunni (Hanafi worship authority) and Twelver Shia (Ayatullah al-Sistani worship authority) views for ages `6-12` in which `100%` of Age Band `6-7` subject strands have scholar-accepted outline coverage and `100%` of published Age Band `6-7` items carry completed human scholar acceptance (`accepted`) — temporarily withholding any individual objected or newly re-worded `6-7` topics and their dependent links until re-reviewed — while unreviewed Age Bands `8-9` and `10-12` items are included with unmistakable `"draft, not yet reviewed"` (or `"partially-accepted"`) status labels.
- **FR-003**: Before scholar sign-off on any History or Hadith topic in the v0.1 release slice, all flagged classical source locators (including automated hadith edition numbers and chapter-summarized history references) MUST be verified against canonical reference editions and confirmed by the respective tradition's human reviewer.
- **FR-004**: Single-syllabus concentration items and soft-prerequisite age-ordering anomalies within the v0.1 accepted slice MUST either be corroborated with at least a second syllabus source, adjusted, or explicitly confirmed by the tradition's human scholar reviewer.
- **FR-005**: Published topics across the v0.1 curriculum MUST include structured classroom-curriculum crosswalk alignments to two anchor series per tradition — **Safar Publications (`Learn about Islam`)** and **An Nasihah Publications (`Islamic Curriculum`)** for Sunni, and **World Federation MCE (`Tarbiyah`)** and **Al-Kisa Foundation (`Steps to Perfection`)** for Twelver Shia — recorded at the finest publicly verifiable level for each series (book/unit/lesson where public, or book/grade level where lesson lists sit behind logins), without copying copyrighted syllabus text and without invalidating prior scholar acceptance when crosswalk metadata is added or updated.
- **FR-006**: Every published topic MUST clearly indicate whether its mastery check and observable signs are self-contained or depend on an external class word or surah list, so parents and teachers using the standard standalone know when supplemental lists are needed.
- **FR-007**: The published release bundle MUST include self-contained, offline-openable, printable curriculum guides per tradition — with built-in filtering by age band, subject, review status, and aligned anchor curriculum — displaying topic claims, observable mastery signs, check prompts, prerequisites, classical source citations, and status badges without requiring an external web service or developer tools.
- **FR-008**: The published release bundle MUST include standalone, spreadsheet-ready tabular files per tradition covering outline statements, topics, prerequisites, and textbook crosswalks so curriculum coordinators can customize scope and sequence offline for their institution.
- **FR-009**: Project licensing, commercial-use, and trademark policies MUST establish clear self-serve rules confirming that: (a) non-profit schools and weekend madrasahs (including programs charging cost-recovery tuition fees) may teach from and adapt 3lm Atlas free of charge with attribution, and (b) commercial textbook publishers, worksheet authors, and educational applications may reference structural alignment metadata — specifically outcome identifiers, topic titles, subject/strand names, age bands, tradition/authority labels, prerequisite IDs, and crosswalk codes — alongside truthful `"Aligned to 3lm Atlas vX.Y"` paired with `"Not endorsed by 3lm Atlas."` notices royalty-free, while commercial reproduction, embedding, or resale of curated prose (topic descriptions, observable mastery signs, check prompts, outline summaries, and classical source claims) requires a separate commercial license.
- **FR-010**: The project MUST package a clean public distribution bundle — containing ratified governance/policy documents, published curriculum views, educator packets, pilot-institution onboarding guidance, and public issue-reporting templates (`14-day` initial response commitment, zero child personal data) — for publication to a dedicated public repository while keeping private syllabus working notes and unmerged scratch drafts unexposed.
- **FR-011**: Every release artifact, educator view, crosswalk, and policy page MUST uphold all Charter invariants: zero verbatim Qur'an verses or hadith text, zero depictions of sacred persons, exact required honorifics, zero doctrinal blending across traditions, zero model-generated reviews, and permanent non-reused identifiers.

### Key Entities *(include if feature involves data)*

- **Curriculum Release Slice**: A semantically versioned (`>= 0.1.0`) public snapshot of a single tradition's curriculum map (`Sunni` or `Twelver Shia`) containing ratified governance metadata, legal-authority attribution, item counts by status, outline statements, topics, prerequisite links, and retired ID records.
- **Learning Topic & Mastery Check**: An atomic, age-banded (`6-7`, `8-9`, `10-12`) skill or concept a child can demonstrate, carrying 2 to 5 observable mastery signs, a parent/teacher check question, a standalone-assessment indicator, verified source claims (where applicable), and human scholar review status.
- **Anchor Curriculum Crosswalk**: Non-doctrinal alignment metadata linking a 3lm Atlas topic to external public identifiers at the finest publicly verifiable granularity for that series (book/unit/lesson where public, or book/grade level where lesson breakdowns are login-gated), updatable without resetting scholar acceptance of the underlying topic.
- **Educator Curriculum Packet / Tabular Export**: Non-developer-consumable representations (printable views and spreadsheet-compatible tables) of a published tradition graph and its anchor crosswalks for classroom planning and institutional adaptation.
- **Pilot Institution Record & Public Report**: Governance and feedback records tracking external error/proposal reports (with 14-day response SLA) and institutional adoption toward the 2-institution steering-group threshold, containing zero child data.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `100%` of items marked `accepted` in the v0.1 Sunni and Twelver Shia public releases carry current human scholar sign-off and verified source locators, raising published accepted items from `0` to the full agreed v0.1 release slice with `0` Charter or validation errors.
- **SC-002**: At least `80%` of published v0.1 topics in non-language subjects carry at least one anchor classroom curriculum crosswalk code for their respective tradition (up from `0%` across `328` topics today) — or explicitly surface as uncovered standard topics in crosswalk gap views.
- **SC-003**: A non-technical madrasah coordinator or parent can locate, filter, and print or download a spreadsheet-ready curriculum scope-and-sequence and textbook crosswalk for their tradition and age band in under `5 minutes` with `0` developer tools installed.
- **SC-004**: `100%` of prospective adopters (non-profit fee-charging madrasahs, teachers, publishers, and app builders) can determine from published policy pages alone whether their intended use or alignment is free or requires a commercial license, eliminating routine grey-case inquiries for non-profit tuition schools and outcome-ID referencing.
- **SC-005**: At least `2` external Islamic schools or weekend madrasahs formally pilot or adopt the v0.1 curriculum standard (reaching the governance threshold to convene the project's multi-party steering group, up from `0` institutions today), and `100%` of inbound issue reports receive a first maintainer response within `14 days`.

## Assumptions

- **Target age and language baseline**: v0.1 remains tightly focused on ages `6 to 12` (`6-7`, `8-9`, `10-12`) in English (`en`), with `hanafi` as the Sunni default worship authority and `sistani` as the Twelver Shia default worship authority; early childhood (`4-5`), secondary (`13-18`), secondary languages (`ar`, `ur`, `id`), and additional legal-school overlays are deferred until post-pilot validation.
- **Role-based scholar attribution**: Public release files continue recording human reviewers by role (`"Sunni reviewer"`, `"Shia reviewer"`) per `CHARTER.md`, while the maintainer may share institutional context privately during pilot-school onboarding if requested by a school board unless a reviewer voluntarily chooses public naming.
- **Human reviewer availability**: Both registered tradition reviewers have sufficient capacity to complete review batches for the chosen v0.1 slice once items are exported in manageable subject or age-band increments.
- **Public syllabus metadata**: Anchor textbook crosswalks rely strictly on publicly visible grade, book, unit, and lesson numbers/titles and never reproduce copyrighted lesson text or behind-paywall teacher-guide prose.
