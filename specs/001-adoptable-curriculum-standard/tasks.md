---

description: "Actionable, dependency-ordered task list for Adoptable v0.1 Curriculum Standard Wedge"
---

# Tasks: Adoptable v0.1 Curriculum Standard Wedge

**Input**: Design documents from `/specs/001-adoptable-curriculum-standard/`

**Prerequisites**: `plan.md` (required), `spec.md` (required for user stories), `research.md`, `data-model.md`, `contracts/`, `quickstart.md`

**Tests**: Focused unit and contract tests are included to satisfy the project constitution's mandatory automated validation gates (`npm test`, `npm run validate`, `npm run check:arabic`, `npm run publish:check`, `npm run release:check`).

**Organization**: Tasks are grouped by user story (`US1`..`US4`) to enable independent implementation, verification, and incremental delivery.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (`[US1]`, `[US2]`, `[US3]`, `[US4]`)
- Exact repository-relative file paths are included in every task description

## Path Conventions

- **Data & Schemas**: `data/`, `schema/`, `drafts/`, `review/`, `releases/` at repository root
- **Published Outputs**: `published/`, `published/guides/`, `published/exports/` at repository root
- **Tooling & Tests**: `scripts/*.mjs` and `scripts/*.test.mjs` at repository root
- **Governance & Docs**: root `*.md`, `docs/`, `.github/ISSUE_TEMPLATE/`, `.specify/memory/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repository configuration, script entrypoints, and version alignment for v0.1.0

- [X] T001 Add `dist/` public release staging directory to ignore rules in `.gitignore`
- [X] T002 Register `review:audit`, `publish:educator`, and `release:bundle` script commands (keeping version `0.0.0` until release cut in `T030` so intermediate `npm run publish:check` runs stay green) in `package.json`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core sacred-text scanning, crosswalk schemas, and validator infrastructure that MUST complete before user story implementation

**⚠️ CRITICAL**: No user story work should finalize before these shared schema and validator gates are in place

- [X] T003 [P] Extend `filesToScan` and `scanFile` to scan `data/crosswalks.json`, `published/guides/*.html`, `published/exports/*.csv`, and exported bundle directories in `scripts/check-arabic.mjs`
- [X] T004 [P] Add unit tests covering sacred-quote and `>=3`-word Arabic detection across `.html`, `\uFEFF`-prefixed `.csv`, and crosswalk JSON inputs in `scripts/check-arabic.test.mjs`
- [X] T005 [P] Create authored crosswalk JSON Schema `schema/crosswalks.schema.json` per `contracts/crosswalks-and-publish-schemas.md` and canonical definitions in `data-model.md` (`AuthoredCrosswalk.version`, `data-model.md` `AuthoredCrosswalk.anchorSeries`, `data-model.md` `AuthoredCrosswalk.mappings`, `data-model.md` `AnchorSeries.referenceSlug`, `data-model.md` `AnchorSeries.tradition`, `data-model.md` `AnchorSeries.shortLabel`, `data-model.md` `AnchorSeries.defaultGranularity`, `data-model.md` `AnchorSeries.levels`, `data-model.md` `CrosswalkMapping.topicId`, `data-model.md` `CrosswalkMapping.referenceSlug`, `data-model.md` `CrosswalkMapping.code`, `data-model.md` `CrosswalkMapping.level`, `data-model.md` `CrosswalkMapping.unitOrLesson`, and `data-model.md` `CrosswalkMapping.granularity`) in `schema/crosswalks.schema.json`
- [X] T006 [P] Create published crosswalk JSON Schema `schema/published-crosswalks.schema.json` per `contracts/crosswalks-and-publish-schemas.md` and canonical definitions in `data-model.md` (`PublishedCrosswalk.version`, `data-model.md` `PublishedCrosswalk.tradition`, `data-model.md` `PublishedCrosswalk.notice`, `data-model.md` `PublishedCrosswalk.coverage`, `data-model.md` `PublishedCrosswalk.series`, and `data-model.md` `PublishedCrosswalk.byTopicId`) in `schema/published-crosswalks.schema.json`
- [X] T007 Extend `loadData` and `validateAll` to enforce crosswalk validation rules `X-01`..`X-05` from `data-model.md` §1 (validating `data-model.md` `AnchorSeries.referenceSlug`, `data-model.md` `AnchorSeries.tradition`, `data-model.md` `AnchorSeries.levels`, `data-model.md` `CrosswalkMapping.topicId`, `data-model.md` `CrosswalkMapping.referenceSlug`, `data-model.md` `CrosswalkMapping.code`, `data-model.md` `CrosswalkMapping.level`, `data-model.md` `CrosswalkMapping.unitOrLesson`, and `data-model.md` `CrosswalkMapping.granularity`) while preserving rule `C-06` on `topic.standards` in `scripts/validate.mjs`

**Checkpoint**: Foundation ready — user story implementation can now proceed

---

## Phase 3: User Story 1 - Access a Ratified, Scholar-Verified Baseline Curriculum Release (Priority: P1) 🎯 MVP

**Goal**: Ratify the project charter and ship non-empty v0.1 `published/sunni.json` and `published/shia.json` views in which `100%` of Age Band `6-7` subject strands and published `6-7` items carry human scholar `accepted` sign-off with verified source locators, objected/re-worded `6-7` items withhold cleanly, and Age Bands `8-9` and `10-12` publish as `"draft, not yet reviewed"`.

**Independent Test**: Run `npm run validate`, `npm run check:arabic`, `npm run publish:check`, and `npm run release:check` to verify `CHARTER.md` is ratified, `published/sunni.json` and `published/shia.json` are non-empty at `0.1.0`, every published item with projected `ageRangeStart <= 7` is `accepted` (`P-10`), and unreviewed `8-12` items carry `"draft, not yet reviewed"` status (`P-05`, `P-07`, `P-08`).

### Tests for User Story 1

- [X] T008 [P] [US1] Add unit tests for `seed-drafts --min-age 8`, `P-10` accepted-band gating (`--accepted-through-age 7`), and clean withholding of objected or hash-stale `6-7` topics and dependent links per `data-model.md` §2 (`State Transitions` for `item.reviews[tradition]` and `item.draftSince[tradition]`) in `scripts/release.test.mjs`

### Implementation for User Story 1

- [X] T009 [P] [US1] Ratify `CHARTER.md` by removing the unapproved-draft notice, adding the dated maintainer approval entry, and updating §5 to authorize phased draft-band publication alongside human-reviewed slices per `data-model.md` §4 in `CHARTER.md`
- [X] T010 [P] [US1] Synchronize the `CHARTER.md` ISO ratification date into `Ratified:` and remove the temporary Sync Impact Report comment per `data-model.md` §4 in `.specify/memory/constitution.md`
- [X] T011 [P] [US1] Implement `scripts/audit-slice.mjs` (`--max-start-age 7`, `--json`) to inventory `History`/`Hadith` claim locators (`FR-003`), `O-05`/`S-13`/`L-06` warnings (`FR-004`), and per-tradition review progress per `contracts/cli-and-educator-artifacts.md` in `scripts/audit-slice.mjs`
- [X] T012 [P] [US1] Extend `scripts/review-export.mjs` with `--max-start-age <int>` slice filtering (including prerequisite topics and links required by slice items) per `contracts/cli-and-educator-artifacts.md` in `scripts/review-export.mjs`
- [X] T013 [US1] Extend `scripts/publish.mjs` with `seed-drafts --min-age <int> [--date YYYY-MM-DD] [--dry-run]` (stamping `data-model.md` §2 `item.draftSince[tradition]` only when projected `ageRangeStart >= minAge`) and release-gate rule `P-10` (`--accepted-through-age 7`, enforcing `status === "accepted"` on published `ageRangeStart <= 7` items per `data-model.md` §2 `Release Slice Validation Rule`) in `scripts/publish.mjs`
- [X] T014 [US1] Audit the `39` Age Band `6-7` claim-bearing topics (`99` claims) and `33` `6-7` warnings (`O-05`, `S-13`, `L-06`) via `scripts/audit-slice.mjs`, staging verified locator fixes and syllabus corroborations in `drafts/outline-updates/v0-1-slice-audit.json` and `drafts/topic-updates/v0-1-slice-audit.json`, running `npm run merge:drafts` dry-run preview and independent second-reader verification (`docs/curation/method.md`), and applying via `npm run merge:drafts -- --write` to `data/outline.json`, `data/topics.json`, and `data/dependencies.json`
- [X] T015 [US1] Seed `draftSince` on Age Bands `8-9` and `10-12` (`node scripts/publish.mjs seed-drafts --min-age 8`), export the scoped `6-7` review queue to `review/taxonomy-content.json` (`286` items), apply human scholar review decisions (`435` decisions across Sunni and Shia) via `scripts/review-apply.mjs`, and regenerate `published/sunni.json`, `published/shia.json`, and `data/manifest.json`

**Checkpoint**: User Story 1 is independently functional and verifiable via `npm run release:check`

---

## Phase 4: User Story 2 - Bridge Existing Classroom Textbooks to Standard Outcomes (Priority: P2)

**Goal**: Provide structured, copyright-clean classroom textbook crosswalks (`>= 80%` of non-language topics) for **Safar + An Nasihah** (Sunni) and **World Federation MCE Tarbiyah + Al-Kisa Steps to Perfection** (Twelver Shia), projected per tradition with explicit uncovered-topic gap lists and clear standalone-assessment indicators without invalidating scholar review hashes.

**Independent Test**: Run `npm run validate`, `npm test`, and inspect `published/sunni-crosswalks.json` and `published/shia-crosswalks.json` to confirm `>= 80%` non-language topic mapping coverage, intact topic hashes in `scripts/hash.mjs`, and explicit `uncoveredByAgeBand` gap arrays for each anchor series.

### Tests for User Story 2

- [X] T016 [P] [US2] Create unit and contract tests covering rules `X-01`..`X-05`, tradition-union `coverage` (`>= 80%` non-language `SC-002` check), `replaces` topic substitution, `uncoveredByAgeBand` gap calculation, and `scripts/hash.mjs` review-hash invariance in `scripts/crosswalks.test.mjs`

### Implementation for User Story 2

- [X] T017 [US2] Audit the `65` topics marked `selfContainedAssessment: false` (`FR-006`) sequentially after `T014` and before `T015` `6-7` review lock (so no `6-7` scholar acceptance hashes are invalidated), staging standalone-prompt clarifications in `drafts/topic-updates/v0-1-assessment-clarity.json`, running `npm run merge:drafts` dry-run preview and independent second-reader verification (`docs/curation/method.md`), and applying via `npm run merge:drafts -- --write` to `data/topics.json`
- [X] T018 [P] [US2] Author `data/crosswalks.json` registering the four v0.1 `AnchorSeries` (`safar-learn-about-islam`, `an-nasihah-syllabus-chart`, `wf-tarbiyah`, `kisa-steps-to-perfection`) and populating `CrosswalkMapping` entries (`>= 80%` tradition-union coverage of non-language topics) conforming to `data-model.md` (`AuthoredCrosswalk.version`, `data-model.md` `AuthoredCrosswalk.anchorSeries`, `data-model.md` `AuthoredCrosswalk.mappings`, `data-model.md` `AnchorSeries.referenceSlug`, `data-model.md` `AnchorSeries.tradition`, `data-model.md` `AnchorSeries.shortLabel`, `data-model.md` `AnchorSeries.defaultGranularity`, `data-model.md` `AnchorSeries.levels`, `data-model.md` `CrosswalkMapping.topicId`, `data-model.md` `CrosswalkMapping.referenceSlug`, `data-model.md` `CrosswalkMapping.code`, `data-model.md` `CrosswalkMapping.level`, `data-model.md` `CrosswalkMapping.unitOrLesson`, and `data-model.md` `CrosswalkMapping.granularity`) in `data/crosswalks.json`
- [X] T019 [US2] Extend `scripts/publish.mjs` (`build`, `check`, and `manifestFiles`) to project `data/crosswalks.json` (computing tradition-union `coverage`, applying `replaces` rewiring, and populating per-series `uncoveredByAgeBand` gap lists) into `published/sunni-crosswalks.json`, `published/shia-crosswalks.json`, and `data/manifest.json` conforming to `data-model.md` (`PublishedCrosswalk.version`, `data-model.md` `PublishedCrosswalk.tradition`, `data-model.md` `PublishedCrosswalk.notice`, `data-model.md` `PublishedCrosswalk.coverage`, `data-model.md` `PublishedCrosswalk.series`, and `data-model.md` `PublishedCrosswalk.byTopicId`) in `scripts/publish.mjs`

**Checkpoint**: User Stories 1 and 2 work independently and pass `npm run validate` and `npm run publish:check`

---

## Phase 5: User Story 3 - Browse, Subset, and Print an Adapted School Map Without Technical Tools (Priority: P3)

**Goal**: Generate self-contained, offline-openable printable HTML curriculum guides (`published/guides/<tradition>.html`) and UTF-8-BOM spreadsheet-ready CSV packs (`published/exports/<tradition>-*.csv`) directly inside the release bundle so non-technical educators and parents can filter, print, and customize scope and sequence in under `5 minutes` with zero developer tools installed.

**Independent Test**: Open `published/guides/sunni.html` and `published/guides/shia.html` via `file://` in a browser (verifying `0` network requests, interactive Age/Subject/Status/Book/Gap/Standalone filtering, hidden-prerequisite warnings, and clean print layout) and open `published/exports/sunni-topics.csv` in a spreadsheet editor (verifying intact `"Prophet Muhammad ﷺ"` rendering and editable school-customization columns).

### Tests for User Story 3

- [X] T020 [P] [US3] Create unit tests verifying HTML `Content-Security-Policy` (`default-src 'none'`), status and standalone-assessment badges, hidden-prerequisite filter warnings, and `\uFEFF`-prefixed RFC 4180 CSV column contracts in `scripts/export-educator.test.mjs`

### Implementation for User Story 3

- [X] T021 [US3] Implement `scripts/export-educator.mjs` (`--check` and build modes) emitting `published/guides/{sunni,shia}.html` and `published/exports/{sunni,shia}-{topics,outline,crosswalks}.csv` (including `data-model.md` §3 `self_contained_assessment` badges/columns, `data-model.md` §3 `UNMAPPED_STANDARD_GAP` rows, and school planning columns `keep_in_school`, `target_term_or_week`, `school_notes`) per `contracts/cli-and-educator-artifacts.md` in `scripts/export-educator.mjs`
- [X] T022 [US3] Wire `scripts/export-educator.mjs` generation and `--check` freshness enforcement into `build()` and `check()` in `scripts/publish.mjs`, generating `published/guides/*.html` and `published/exports/*.csv`

**Checkpoint**: User Stories 1, 2, and 3 are independently testable with up-to-date educator HTML/CSV artifacts

---

## Phase 6: User Story 4 - Reference Outcome IDs in External Materials & Onboard Pilot Schools (Priority: P4)

**Goal**: Publish unambiguous self-serve commercial/alignment rules (free cost-recovery non-profit school use + royalty-free structural alignment metadata vs. commercially gated prose), pilot-institution onboarding guidance, child-safe public issue templates, and a fail-closed clean public release bundle exporter (`dist/public-release/`).

**Independent Test**: Verify a prospective madrasah board or commercial publisher can determine exact alignment permissions and required `"Aligned to 3lm Atlas v0.1"` + `"Not endorsed by 3lm Atlas."` wording from `COMMERCIAL.md` and `TRADEMARKS.md`, read onboarding steps in `docs/pilot-onboarding.md`, and run `npm run release:bundle -- --out dist/public-release` with `0` leaked internal files or sacred-text violations.

### Tests for User Story 4

- [X] T023 [P] [US4] Create unit tests verifying allowlist completeness, fail-closed rejection of leaked `docs/syllabus-notes/`, `drafts/`, `review/`, or `data/` files, and bundle-wide `check-arabic.mjs` enforcement in `scripts/export-release-bundle.test.mjs`

### Implementation for User Story 4

- [X] T024 [P] [US4] Update `COMMERCIAL.md` to explicitly place cost-recovery non-profit schools/madrasahs in the free tier and add the attribute-level permission table separating royalty-free structural alignment metadata from commercially licensed curated prose per `data-model.md` §4 in `COMMERCIAL.md`
- [X] T025 [P] [US4] Update `TRADEMARKS.md` with concrete alignment attribution examples (`"Aligned to 3lm Atlas v0.1"` paired with `"Not endorsed by 3lm Atlas."`) cross-referencing the metadata rules in `COMMERCIAL.md` per `data-model.md` §4 in `TRADEMARKS.md`
- [X] T026 [P] [US4] Create the non-technical pilot-school onboarding and adaptation guide (covering HTML guide printing, CSV school customization, scholar review status badges, `14-day` issue SLA in `releases/reports.md`, and the `2`-institution steering-group pathway) in `docs/pilot-onboarding.md`
- [X] T027 [P] [US4] Update `.github/ISSUE_TEMPLATE/error-report.md` and `.github/ISSUE_TEMPLATE/proposal.md` to cover anchor textbook crosswalk feedback, highlight the `14-day` initial response SLA, and reinforce child-data and sacred-text prohibitions in `.github/ISSUE_TEMPLATE/error-report.md` and `.github/ISSUE_TEMPLATE/proposal.md`
- [X] T028 [US4] Implement allowlist-based clean public release exporter `scripts/export-release-bundle.mjs` (`--out dist/public-release`, `--check-only`) enforcing denylist boundary checks (`docs/syllabus-notes/`, `drafts/`, `review/`, `data/`, `.specify/`, `.agents/`) and `check-arabic.mjs` bundle verification per `data-model.md` §4 and `contracts/cli-and-educator-artifacts.md` in `scripts/export-release-bundle.mjs`

**Checkpoint**: All four user stories (`US1`..`US4`) are independently implemented and testable

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Top-level documentation parity and full end-to-end release-cut validation

- [X] T029 [P] Update `README.md` and `CONTRIBUTING.md` to link the offline educator guides (`published/guides/`), CSV spreadsheet exports (`published/exports/`), crosswalk projections (`published/*-crosswalks.json`), and pilot-school onboarding guide (`docs/pilot-onboarding.md`) in `README.md` and `CONTRIBUTING.md`
- [X] T030 Bump release version to `0.1.0` in `package.json` and `CITATION.cff`, rebuild published outputs (`npm run publish:build`), and run all end-to-end validation steps in `specs/001-adoptable-curriculum-standard/quickstart.md` (`npm run validate`, `npm run check:arabic`, `npm run publish:check`, `npm run release:check -- --cut 0.1.0`, `npm run release:bundle -- --out dist/public-release`, and `npm test`), verifying `releases/ids.json` and `dist/public-release/` pass with `0` errors

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1: Setup (`T001`–`T002`)**: No dependencies — starts immediately (keeps version `0.0.0` until `T030` so `npm run publish:check` remains green across intermediate phases).
- **Phase 2: Foundational (`T003`–`T007`)**: Depends on Phase 1 — establishes extended `check-arabic` scanning, crosswalk JSON Schemas, and `X-01`..`X-05` validator rules before story work finalizes.
- **Phase 3: User Story 1 (`T008`–`T015`, P1 MVP)**: Depends on Phase 2 — delivers ratified charter, Age Band `6-7` audit/review slice, `8-12` draft seeding, and `P-10` release gating (`T015` includes a human scholar sign-off gate via `review:apply`).
- **Phase 4: User Story 2 (`T016`–`T019`, P2)**: Depends on Phase 2 (`T016` and `T018` can run in parallel with `US1`; `T017` runs sequentially after `T014` and before `T015` `6-7` review export so `data/topics.json` edits do not collide or invalidate `6-7` scholar hashes; `T019` integrates into `scripts/publish.mjs` after `T013`).
- **Phase 5: User Story 3 (`T020`–`T022`, P3)**: Depends on Phase 2 (`T020`–`T021` can be built against fixture/preview views in parallel; `T022` wires into `scripts/publish.mjs` after `T019` to consume both published graphs and crosswalks).
- **Phase 6: User Story 4 (`T023`–`T028`, P4)**: Depends on Phase 1 for policy/onboarding docs (`T024`–`T027` have zero code dependencies and can run in parallel immediately!) and Phase 5 for full bundle verification (`T028`).
- **Phase 7: Polish (`T029`–`T030`)**: Depends on completion of Phases 3–6 (`T030` sets `0.1.0` in `package.json` + `CITATION.cff` and cuts `releases/ids.json`).

### User Story Dependency Graph

```text
Phase 1 (Setup)
  └──> Phase 2 (Foundational: check-arabic + crosswalk schemas + X-01..X-05)
         ├──> US1 (P1 MVP: Charter + 6-7 Audit [T014] -> [T017] -> Review [T015] + P-10) ──┐
         ├──> US2 (P2: Anchor Crosswalks [T016, T018, T019] + Standalone Clarity [T017]) ──┼──> US3 (P3: Offline HTML Guides & CSV Exports)
         └──> US4 (P4: Policy Matrix + Pilot Guide + Clean Public Bundle) <────────────────┘
                                                                                           └──> Phase 7 (0.1.0 Cut & Quickstart)
```

### Parallel Opportunities

- **Foundational Phase**: `T003`, `T004`, `T005`, and `T006` touch separate files and can run in parallel before `T007`.
- **User Story 1**: `T008`, `T009`, `T010`, `T011`, and `T012` touch disjoint files (`release.test.mjs`, `CHARTER.md`, `constitution.md`, `audit-slice.mjs`, `review-export.mjs`) and can run in parallel before `T013`–`T015`.
- **User Story 2**: `T016` and `T018` can run in parallel (even while `US1` awaits external human scholar decisions in `T015`), while `T017` runs cleanly between `T014` and `T015`.
- **User Story 3**: `T020` (`export-educator.test.mjs`) and `T021` (`export-educator.mjs`) can be developed before wiring `T022` into `scripts/publish.mjs`.
- **User Story 4**: `T023`, `T024`, `T025`, `T026`, and `T027` touch completely separate Markdown and test files and can run in parallel at any point after Phase 1.

---

## Parallel Example: User Story 1 & User Story 4

```bash
# Parallel wave inside User Story 1 (different files, zero conflicts):
Task T008: "Add unit tests for seed-drafts and P-10 in scripts/release.test.mjs"
Task T009: "Ratify CHARTER.md with phased draft-band rule in CHARTER.md"
Task T010: "Synchronize ratification date in .specify/memory/constitution.md"
Task T011: "Implement Age Band 6-7 audit CLI in scripts/audit-slice.mjs"
Task T012: "Add --max-start-age slice filter in scripts/review-export.mjs"

# Parallel wave inside User Story 4 (policy, onboarding & templates):
Task T024: "Update attribute-level alignment matrix in COMMERCIAL.md"
Task T025: "Update alignment notice examples in TRADEMARKS.md"
Task T026: "Create pilot-school onboarding guide in docs/pilot-onboarding.md"
Task T027: "Update issue templates in .github/ISSUE_TEMPLATE/error-report.md and .github/ISSUE_TEMPLATE/proposal.md"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete **Phase 1: Setup** (`T001`–`T002`) and **Phase 2: Foundational** (`T003`–`T007`).
2. Complete **Phase 3: User Story 1** (`T008`–`T015`) — ratifies `CHARTER.md`, audits Age Band `6-7` claims/warnings, exports the `6-7` human review batch, seeds `8-12` `draftSince`, and enforces `P-10`.
3. **STOP and VALIDATE**: Confirm `published/sunni.json` and `published/shia.json` are non-empty and pass `npm run release:check`.

### Incremental Delivery (While Scholar Review Runs)

1. Because `T015` waits on human scholar review decisions (models NEVER forge `reviews` per `Constitution Principle IV`), immediately execute all code, crosswalk, educator-export, policy, and bundle-hygiene tasks across **US2 (`T016`–`T019`)**, **US3 (`T020`–`T022`)**, and **US4 (`T023`–`T028`)** against `--preview` / fixture views!
2. As soon as human scholar decisions for the `6-7` slice arrive, apply `T015` (`npm run review:apply`), run `T030` (`npm run publish:build && npm run release:check -- --cut 0.1.0 && npm run release:bundle`), and publish the v0.1 release bundle to the public repository for the first 2 pilot schools.
