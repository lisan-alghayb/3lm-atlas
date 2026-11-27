# Phase 0 Research: Adoptable v0.1 Curriculum Standard Wedge

**Feature**: `001-adoptable-curriculum-standard`  
**Date**: 2026-11-25  
**Status**: Complete (all technical unknowns resolved)

## 1. Anchor Textbook Crosswalk Storage vs. Rule `C-06`

- **Decision**: Store informational public-catalogue crosswalk alignments in a dedicated sidecar file `data/crosswalks.json` validated by `schema/crosswalks.schema.json` and projected per tradition into `published/<tradition>-crosswalks.json` (plus educator HTML guides and CSV exports), while keeping `topic.standards` in `data/topics.json` strictly governed by existing rule `C-06` (reserved for open standards such as `case`/`asn`/`cefr` or publishers with `permission.state === "granted"`).
- **Rationale**:
  1. `scripts/validate.mjs` rule `C-06` (tested in `scripts/sources.test.mjs`) fails validation whenever `topic.standards` cites a reference whose `openStandards !== true` and `permission.state !== "granted"`. All four selected v0.1 anchor series (`safar-learn-about-islam`, `an-nasihah-syllabus-chart`, `wf-tarbiyah`, `kisa-steps-to-perfection`) currently have `permission: { state: "none", date: null }` in `data/references.json`.
  2. Storing factual bibliographic crosswalks (`topicId`, `referenceSlug`, `granularity`, `level`, `unit`, `locator`) in `data/crosswalks.json` preserves `C-06` and all existing unit tests untouched, guarantees zero churn on `data/topics.json` or `scripts/hash.mjs` review hashes (`FR-005`), supports mixed granularity across public catalogues (`lesson`/`unit` for Safar and MCE Tarbiyah; `book`/`grade` for An Nasihah `C1-C8` and Al-Kisa `Pre-K..Grade 12`), and matches `schema/manifest.schema.json`'s existing filename regex (`^(data(?:/translations)?|published(?:/[a-z0-9-]+)?)/[a-z0-9-]+\.json$`).
- **Alternatives considered**:
  - *Weaken or delete rule `C-06` to put unpermitted publisher codes in `topic.standards`*: Rejected because it breaks existing contract test `C-06: standards stay empty unless the reference grants permission` in `scripts/sources.test.mjs` and blurs publisher-endorsed standards codes with informational bibliographic mappings, while forcing structured `level`/`granularity` metadata into opaque colon strings.
  - *Block v0.1 until written publisher permissions are granted by all four publishers*: Rejected because external publisher negotiations have unbounded lead time and factual citation of public book/grade/lesson numbers without copying text does not require licensing when clearly labeled as non-endorsed informational mapping.

## 2. Phased Release Slice (`6-7` Accepted + `8-12` Draft) & `draftSince` Gating

- **Decision**: Keep `draftSince: null` on all Age Band `6-7` items (`projected start age <= 7`) while adding a scoped CLI command (`node scripts/publish.mjs seed-drafts --min-age 8 [--date YYYY-MM-DD]`) to stamp per-tradition `draftSince` only on unreviewed Age Bands `8-9` and `10-12` items (`projected start age >= 8`), paired with sliced review export filtering (`node scripts/review-export.mjs --max-start-age 7`) and a new release-gate check `P-10` in `scripts/publish.mjs`.
- **Rationale**:
  1. In `scripts/publish.mjs`, when `hasReviewer` is `true` (both `Sunni reviewer` and `Shia reviewer` are registered in `data/reviewers.json`), `unreviewed()` includes an unreviewed item as `"draft, not yet reviewed"` if and only if `draftSinceFor(item, tradition)` is present and `!item.reviews?.[tradition]`.
  2. Leaving `draftSince: null` on Age Band `6-7` items (`62` statements, `141` topics with `start <= 7`, `83` internal links) means only human-`accepted` (or `partially-accepted`) `6-7` items can enter `published/<tradition>.json`, while any objected, withdrawn, or post-review re-worded `6-7` topic (and its dependent links via `rewireDependencies`) is automatically withheld (`FR-002` clarification).
  3. Seeding `draftSince` on `8-9` and `10-12` unreviewed items allows them to publish with `"draft, not yet reviewed"` status, satisfying `P-05` (explicit draft tracking) and `P-07` (complete strand/age-band outline grid across ages `6-12`), while `P-10` enforces at `release-check` time that `100%` of published items with projected `ageRangeStart <= 7` have `status === "accepted"` (zero `draft` or `partially-accepted` leakage in `6-7`).
- **Alternatives considered**:
  - *Temporarily remove reviewers from `data/reviewers.json`*: Rejected because it violates `CHARTER.md` §5 and `Constitution Principle IV`, and would publish `6-7` items without scholar review.
  - *Filter `data/age-bands.json` down to `[6-7]` only for v0.1*: Rejected because the user explicitly selected publishing `6-7` as `accepted` alongside `8-12` labeled `"draft, not yet reviewed"`.

## 3. Self-Contained Offline Educator HTML Guides

- **Decision**: Build a zero-dependency generator (`scripts/export-educator.mjs`, wired into `npm run publish:build` and freshness-checked in `npm run publish:check`) that renders standalone single-file HTML5 guides (`published/guides/sunni.html`, `published/guides/shia.html`) with embedded CSS (`@media screen` + `@media print`) and inline vanilla JavaScript filtering.
- **Rationale**:
  1. `NOTICE` confirms the 3D viewer (`bearwitness.fyi/curriculum`) lives outside this repository, and `Constitution Principle VI` prohibits external runtime dependencies and child-data collection.
  2. A single self-contained HTML file per tradition with zero external scripts, fonts, images, or network requests opens instantly offline (`file://`) on any computer or tablet, supports `<5 minute` filtering by Age Band, Subject, Review Status, Anchor Textbook (including an "Uncovered standard gaps" mode), and Standalone Assessment flag, warns when an active filter hides an item's prerequisite (`Edge Cases`), and prints cleanly to paper or PDF via native browser print (`FR-007`, `SC-003`).
- **Alternatives considered**:
  - *Static Markdown files only*: Rejected because non-technical teachers cannot interactively multi-filter by age band + textbook + status + gap mode inside static Markdown.
  - *Bundled SPA framework (React/Vite) or PDF binary generation library*: Rejected because adding npm build toolchains or headless Chromium/PDF packages violates `Constitution Principle VI` (zero-dependency Node 22 standard library).

## 4. Spreadsheet-Ready Tabular Exports & Honorific Encoding

- **Decision**: Emit RFC 4180 CSV files prefixed with a UTF-8 Byte Order Mark (`\uFEFF`) under `published/exports/<tradition>-{topics,outline,crosswalks}.csv`, including blank educator-planning columns (`keep_in_school`, `target_term_or_week`, `school_notes`) on topic exports.
- **Rationale**:
  1. Curriculum prose uses exact Charter honorifics containing `ﷺ` (`U+FDFA`). Microsoft Excel on Windows misinterprets BOM-less UTF-8 CSV files as legacy codepages, corrupting `ﷺ`, whereas `\uFEFF`-prefixed UTF-8 CSV opens cleanly in Excel, Google Sheets, Apple Numbers, and LibreOffice Calc.
  2. `scripts/check-arabic.mjs` (line 23) already explicitly excludes `U+FEFF` UTF-8 BOM and standalone `U+FDFA` from Arabic word-run triggers, so BOM-prefixed CSV files pass `check:arabic` cleanly.
- **Alternatives considered**:
  - *`.xlsx` binary generation*: Rejected because generating OOXML `.xlsx` archives requires third-party compression/XML libraries or complex custom ZIP framing unnecessary when UTF-8-BOM CSV opens natively in every spreadsheet suite.
  - *TSV without BOM*: Rejected because `.csv` double-click file associations and Excel UTF-8 BOM handling are far more reliable for school administrators.

## 5. Pre-Review Slice Audit for Classical Locators & Single-Voice Warnings

- **Decision**: Add a read-only audit script (`scripts/audit-slice.mjs`, exposed as `npm run review:audit`) producing a structured checklist of the Age Band `6-7` review slice (`62` statements, `141` topics, `83` internal links), specifically isolating the `39` claim-bearing topics (`99` claims) needing `sunnah.com` / canonical page-locator verification (`FR-003`) and the `33` validator warnings (`16` `O-05`, `14` `S-13`, `3` `L-06`) needing second-syllabus corroboration via `drafts/*-updates/` or explicit scholar confirmation (`FR-004`).
- **Rationale**: Focusing human and maintainer audit effort on the exact `39` claim topics and `33` warnings in `6-7` avoids boiling the ocean across all `772` items while guaranteeing `SC-001` (`100%` verified citations on accepted v0.1 items).
- **Alternatives considered**:
  - *Auditing all 328 topics across ages 6-12 before v0.1*: Rejected as a scope rabbit hole identified in `concept.md`; `8-12` items remain explicitly badged `"draft, not yet reviewed"` in v0.1.

## 6. Clean Public Distribution Bundle & Boundary Hygiene

- **Decision**: Implement `scripts/export-release-bundle.mjs` (`npm run release:bundle -- --out <dir>`, defaulting to gitignored `dist/public-release/`) using an explicit **file allowlist** (ratified governance/policy docs, schemas, `releases/ids.json`, `releases/reports.md`, `.github/ISSUE_TEMPLATE/*`, `docs/pilot-onboarding.md`, and `published/**`) followed by automated post-copy verification that rejects any forbidden path (`docs/syllabus-notes`, `drafts`, `review`, `.specify`, `.agents`) and runs `check-arabic.mjs` across every exported JSON, Markdown, HTML, and CSV artifact.
- **Rationale**: Directly enforces the Q5 clarification (`FR-010` and `Public release boundary hygiene` edge case) so pushing a tagged v0.1 bundle to the dedicated public repository can never leak copyrighted working syllabus notes or unmerged scratch drafts.
- **Alternatives considered**:
  - *Denylist copy (`cp -r .` minus excluded folders)*: Rejected because any newly added local scratch file or folder not on the denylist could leak into the public repository; strict allowlisting fails closed.

## 7. Charter Ratification & Attribute-Level Commercial Alignment Policy

- **Decision**: Update `CHARTER.md` (recording maintainer approval date, removing the draft banner, and refining §5 to explicitly authorize maintainer-designated draft age bands alongside reviewed slices), synchronize `.specify/memory/constitution.md` (`RATIFICATION_DATE`), and update `COMMERCIAL.md` + `TRADEMARKS.md` with an explicit attribute-level permission matrix plus cost-recovery non-profit school allowance (`FR-001`, `FR-009`).
- **Rationale**: Aligns supreme governance (`CHARTER.md`) with the phased v0.1 release model before any build cuts, and turns `SC-004` into a deterministic self-serve lookup table (free structural metadata: `id`, `name`, `subject`/`domain`, `ageRangeStart`/`ageRangeEnd`, `tradition`/`authority`, `prerequisiteId`/`topicId`, `crosswalks`; commercially licensed prose: `description`, `evidence`, `assessmentPrompt`, `summary`, `difference`, `claims`).
- **Alternatives considered**:
  - *Leaving `CHARTER.md` §5 worded only around "a tradition with no reviewer yet"*: Rejected because both traditions already have registered reviewers in `data/reviewers.json`, so publishing `8-12` as draft alongside accepted `6-7` requires explicit Charter authorization to maintain 100% constitutional consistency.
