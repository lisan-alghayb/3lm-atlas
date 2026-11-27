---

description: "Actionable, dependency-ordered task list for Complete Arabic Curriculum Edition & Educator Packs"
---

# Tasks: Complete Arabic Curriculum Edition & Educator Packs

**Input**: Design documents from `/specs/002-arabic-curriculum-translation/`

**Prerequisites**: `plan.md` (required), `spec.md` (required for user stories), `research.md`, `data-model.md`, `contracts/arabic-publish-and-educator-artifacts.md`, `quickstart.md`

**Tests**: Focused unit and contract tests are included to satisfy the project constitution's mandatory automated validation gates (`npm test`, `npm run validate`, `npm run check:arabic`, `npm run publish:check`, `npm run release:check`, `npm run release:bundle`).

**Organization**: Tasks are grouped by user story (`US1`..`US3`) to enable independent implementation, verification, and incremental delivery.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files or isolated shard assembly, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (`[US1]`, `[US2]`, `[US3]`)
- Exact repository-relative file paths are included in every task description

## Path Conventions

- **Data & Schemas**: `data/`, `data/translations/`, `schema/`, `review/` at repository root
- **Published Outputs**: `published/ar/`, `published/ar/guides/`, `published/ar/exports/` at repository root
- **Tooling & Tests**: `scripts/*.mjs` and `scripts/*.test.mjs` at repository root
- **Documentation**: `README.md`, `docs/pilot-onboarding.md` at repository root

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Verify existing Arabic metadata headers in `data/translations/ar.json` and prepare clean workspace directories for `published/ar/`

- [X] T001 Verify existing `data-model.md` `ArabicTranslationOverlay.version`, `data-model.md` `ArabicTranslationOverlay.language`, `data-model.md` `ArabicTranslationOverlay.notices`, `data-model.md` `ArabicTranslationOverlay.traditions`, and `data-model.md` `ArabicTranslationOverlay.subjects` against `data/traditions.json` and `data/subjects.json` in `data/translations/ar.json`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Extend sacred-quote scanning in `scripts/check-arabic.mjs` so Arabic-script HTML guides and CSV exports under `published/ar/**` (and `dist/public-release/published/ar/**`) scan for sacred-text quote markers without triggering the 3-word English-prose heuristic

**⚠️ CRITICAL**: Must complete before generating and checking `published/ar/**` artifacts

- [X] T002 [P] Extend `isArabicScriptTarget`, `scanCsvText`, `scanHtmlText`, and `scanFile` per `contracts/arabic-publish-and-educator-artifacts.md` §3 to apply `SACRED_QUOTE_IN_ARABIC` scanning across `published/<lang>/{*.json,guides/*.html,exports/*.csv}` in `scripts/check-arabic.mjs`
- [X] T003 [P] Add unit tests verifying normal multi-word Arabic RTL HTML and UTF-8-BOM CSV cells pass under `published/ar/**` while sacred-quote markers (`﴿...﴾`, `قال الله تعالى`, `قال رسول الله ﷺ:`) are flagged in `scripts/check-arabic.test.mjs`

**Checkpoint**: Foundation ready — user story implementation can now proceed

---

## Phase 3: User Story 1 - Complete Ages 6–12 Arabic Curriculum Map for Sunni and Twelver Shia Views (Priority: P1) 🎯 MVP

**Goal**: Translate 100% of the Ages `6–12` curriculum corpus (`195` outline statements, `328` topics, `249` prerequisite links = `772` items) into clear Modern Standard Arabic in `data/translations/ar.json`, enable `"publish": true` in `data/languages.json`, and emit `published/ar/sunni.json` and `published/ar/shia.json` with `0` `untranslated: true` fallbacks and `0` validation or sacred-text errors.

**Independent Test**: Run `npm run validate`, `node scripts/publish.mjs build --preview --lang ar`, and `npm run check:arabic` to confirm all `772` items match `sourceHash` with `0` `T-01..T-06` errors, `0` `T-03` drift warnings, and `0` fallback items in `sunni [ar]` and `shia [ar]`.

### Implementation for User Story 1

- [X] T004 [P] [US1] Author Modern Standard Arabic translations for all `195` outline statements (`8` `notTaught` + `187` taught + `85` `difference` notes) conforming to `data-model.md` `StatementTranslation.sourceHash`, `data-model.md` `StatementTranslation.summary`, `data-model.md` `StatementTranslation.difference`, and `data-model.md` `StatementTranslation.claims` for `data/translations/ar.json`
- [X] T005 [P] [US1] Author Modern Standard Arabic translations for all `123` topics in `Arabic` (`54`) and `Qur'an and Hadith` (`69`) conforming to `data-model.md` `TopicTranslation.sourceHash`, `data-model.md` `TopicTranslation.name`, `data-model.md` `TopicTranslation.description`, `data-model.md` `TopicTranslation.evidence`, `data-model.md` `TopicTranslation.assessmentPrompt`, `data-model.md` `TopicTranslation.difference`, and `data-model.md` `TopicTranslation.claims` for `data/translations/ar.json`
- [X] T006 [P] [US1] Author Modern Standard Arabic translations for all `88` topics in `History` (`Stories of the prophets`, `Seerah`, `Later history`, including all classical `claims` summaries and `difference` notes) conforming to `data-model.md` `TopicTranslation.sourceHash`, `data-model.md` `TopicTranslation.name`, `data-model.md` `TopicTranslation.description`, `data-model.md` `TopicTranslation.evidence`, `data-model.md` `TopicTranslation.assessmentPrompt`, `data-model.md` `TopicTranslation.difference`, and `data-model.md` `TopicTranslation.claims` for `data/translations/ar.json`
- [X] T007 [P] [US1] Author Modern Standard Arabic translations for all `117` topics in `Beliefs` (`27`), `Worship and Rulings` (`56`), and `Character` (`34`) conforming to `data-model.md` `TopicTranslation.sourceHash`, `data-model.md` `TopicTranslation.name`, `data-model.md` `TopicTranslation.description`, `data-model.md` `TopicTranslation.evidence`, `data-model.md` `TopicTranslation.assessmentPrompt`, `data-model.md` `TopicTranslation.difference`, and `data-model.md` `TopicTranslation.claims` for `data/translations/ar.json`
- [X] T008 [P] [US1] Author Modern Standard Arabic translations for all `249` prerequisite dependency links conforming to `data-model.md` `DependencyTranslation.sourceHash` and `data-model.md` `DependencyTranslation.reason` for `data/translations/ar.json`
- [X] T009 [US1] Assemble all `772` translated entries into `data/translations/ar.json`, set `data-model.md` `LanguageRegistryEntry.publish` (`code`, `name`, `nativeName`, `dir`, `script`, `publish: true`) for `"ar"` in `data/languages.json`, and build `published/ar/sunni.json` and `published/ar/shia.json` (`data-model.md` `PublishedArabicView.version`, `data-model.md` `PublishedArabicView.language`, `data-model.md` `PublishedArabicView.dir`, `data-model.md` `PublishedArabicView.tradition`, `data-model.md` `PublishedArabicView.traditionLabel`, `data-model.md` `PublishedArabicView.hasReviewer`, `data-model.md` `PublishedArabicView.counts`, `data-model.md` `PublishedArabicView.notice`, `data-model.md` `PublishedArabicView.authority`, `data-model.md` `PublishedArabicView.authorityLabel`, `data-model.md` `PublishedArabicView.reference`, `data-model.md` `PublishedArabicView.retired`, `data-model.md` `PublishedArabicView.statements`, `data-model.md` `PublishedArabicView.topics`, `data-model.md` `PublishedArabicView.dependencies`, stamping `data-model.md` `StatementTranslation.draftSince`, `data-model.md` `TopicTranslation.draftSince`, and `data-model.md` `DependencyTranslation.draftSince`) in `data/translations/ar.json`, `data/languages.json`, `published/ar/sunni.json`, `published/ar/shia.json`, and `data/manifest.json`
- [X] T010 [US1] Add integration tests asserting `100%` `ar.json` translation coverage (`195` statements, `328` topics, `249` dependencies), `0` `T-03` drift warnings, and `0` `untranslated: true` fallback items in `published/ar/sunni.json` and `published/ar/shia.json` in `scripts/i18n.test.mjs`

**Checkpoint**: User Story 1 is complete and independently verifiable via `npm run validate` and `node scripts/publish.mjs build --preview --lang ar`

---

## Phase 4: User Story 2 - Right-to-Left Offline Printable Guides and Spreadsheet Packs for Arabic Educators (Priority: P2)

**Goal**: Generate and verify self-contained right-to-left (`<html lang="ar" dir="rtl">`) offline printable Arabic curriculum guides (`published/ar/guides/{sunni,shia}.html`) and UTF-8-BOM Arabic CSV spreadsheets (`published/ar/exports/{sunni,shia}-{topics,outline,crosswalks}.csv`) with localized UI chrome, `data-subject-slug` textbook-gap filtering, and localized column headers.

**Independent Test**: Run `node scripts/export-educator.mjs --lang ar --check` and `npm run publish:check`, inspect `published/ar/guides/sunni.html` and `published/ar/guides/shia.html` (`<html lang="ar" dir="rtl">`, CSP intact, localized UI), and verify `23`/`10`/`14` columns with `\uFEFF` BOM on `published/ar/exports/*.csv`.

### Implementation for User Story 2

- [X] T011 [US2] Extend `scripts/export-educator.mjs` per `contracts/arabic-publish-and-educator-artifacts.md` §2 to emit `<html lang="ar" dir="rtl">`, logical directional CSS, `data-subject-slug` gap filtering, Modern Standard Arabic UI chrome/badges/alerts, localized `23`/`10`/`14`-column UTF-8-BOM CSV exports (`data-model.md` `ArabicEducatorPack.sunniGuideHtml`, `data-model.md` `ArabicEducatorPack.shiaGuideHtml`, `data-model.md` `ArabicEducatorPack.topicsCsv`, `data-model.md` `ArabicEducatorPack.outlineCsv`, and `data-model.md` `ArabicEducatorPack.crosswalksCsv`), and `--lang <code>` CLI support in `scripts/export-educator.mjs`
- [X] T012 [US2] Wire secondary-language educator generation and `--check` verification (`published/<lang>/guides/*.html` and `published/<lang>/exports/*.csv`) into `build()` and `check()` in `scripts/publish.mjs`, and run `npm run publish:build` to write `published/ar/guides/{sunni,shia}.html` and `published/ar/exports/{sunni,shia}-{topics,outline,crosswalks}.csv`
- [X] T013 [P] [US2] Add unit tests covering RTL HTML guide attributes (`lang="ar" dir="rtl"`), `data-subject-slug` gap-filter invariance, Arabic UI labels, and `23`/`10`/`14`-column UTF-8-BOM Arabic CSV output in `scripts/export-educator.test.mjs`

**Checkpoint**: User Stories 1 and 2 both pass `npm run publish:check` and `npm run check:arabic`

---

## Phase 5: User Story 3 - Independent Arabic Scholar Review Readiness and Public Bundle Integrity (Priority: P3)

**Goal**: Export the complete `772`-item schema-valid Arabic scholar review queue (`review/taxonomy-content.ar.json`) while ensuring `0` AI/English scholar acceptances leak into `data/translations/ar.json` (`reviews` remains unpopulated per Principle IV) and `dist/public-release/` packages `published/ar/**` cleanly with `0` boundary or sacred-text violations.

**Independent Test**: Run `node scripts/review-export.mjs --lang ar` and `npm run release:bundle`, verifying `review/taxonomy-content.ar.json` holds `772` items conforming to `schema/review-export.schema.json` and `dist/public-release/` includes `published/ar/**` while excluding `review/` with `0` hygiene errors.

### Implementation for User Story 3

- [X] T014 [US3] Export the `772`-item Arabic scholar review queue (`data-model.md` `ArabicReviewExport` with `language: "ar"`, `sourceHash`, and `translationHashOf`, keeping `data-model.md` `StatementTranslation.reviews`, `data-model.md` `TopicTranslation.reviews`, and `data-model.md` `DependencyTranslation.reviews` strictly human-only) via `node scripts/review-export.mjs --lang ar` to `review/taxonomy-content.ar.json` and verify public bundle packaging via `npm run release:bundle`
- [X] T015 [P] [US3] Add unit tests verifying `review/taxonomy-content.ar.json` exports all `772` translated items matching `schema/review-export.schema.json` and `exportReleaseBundle` includes `published/ar/**` while excluding `review/taxonomy-content.ar.json` with `0` hygiene issues in `scripts/i18n.test.mjs`

**Checkpoint**: All three user stories are independently functional and verified

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Documentation updates and full end-to-end validation across all repository gates

- [X] T016 [P] Document the published Arabic curriculum JSON views (`published/ar/{sunni,shia}.json`), RTL printable HTML guides (`published/ar/guides/*.html`), and Arabic spreadsheet exports (`published/ar/exports/*.csv`) in `README.md` and `docs/pilot-onboarding.md`
- [X] T017 Run full end-to-end validation suite (`npm run validate`, `npm run check:arabic`, `npm run publish:check`, `npm run release:check`, `npm run release:bundle`, `npm test`) per `specs/002-arabic-curriculum-translation/quickstart.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Starts immediately (`T001`).
- **Foundational (Phase 2)**: Depends on Phase 1; `T002` and `T003` run in parallel and unblock sacred-quote verification on `published/ar/**`.
- **User Story 1 (Phase 3 - P1 MVP)**: `T004`..`T008` (the 5 translation batches covering all `772` items) run in parallel, followed by `T009` (assembly & publish) and `T010` (coverage tests).
- **User Story 2 (Phase 4 - P2)**: `T011` (`export-educator.mjs` RTL/Arabic support) can be built in parallel with `T004`..`T008`, then `T012` + `T013` integrate with `published/ar/*.json` from `US1`.
- **User Story 3 (Phase 5 - P3)**: Depends on `T009` (`data/translations/ar.json` populated) and `T012` (`published/ar/**` complete) to export `review/taxonomy-content.ar.json` (`T014`) and verify `dist/public-release/` (`T015`).
- **Polish (Phase 6)**: `T016` runs in parallel; `T017` is the final release-gate verification.

### Parallel Opportunities

```text
# Foundational parallel pair:
T002 (scripts/check-arabic.mjs)  ||  T003 (scripts/check-arabic.test.mjs)

# US1 5-way parallel translation authoring across all 772 items:
T004 (195 outline statements)
  || T005 (123 Arabic + Qur'an & Hadith topics)
  || T006 (88 History topics + classical claims)
  || T007 (117 Beliefs + Worship & Rulings + Character topics)
  || T008 (249 dependency links)
  || T011 (scripts/export-educator.mjs RTL & Arabic localization)
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Complete `T001`..`T003` (header check + sacred-quote scanner support for `published/ar/**`).
2. Complete `T004`..`T008` in parallel across all `772` items, assemble `data/translations/ar.json`, flip `"publish": true` in `data/languages.json`, and emit `published/ar/{sunni,shia}.json` (`T009`..`T010`).

### Full Delivery (`US1` + `US2` + `US3`)

3. Ship RTL HTML educator guides and UTF-8-BOM Arabic CSV spreadsheets (`T011`..`T013`).
4. Export `review/taxonomy-content.ar.json` (`772` items), verify `dist/public-release/`, update `README.md` + `docs/pilot-onboarding.md`, and pass all 6 repository gates (`T014`..`T017`).
