# Quickstart & End-to-End Validation Guide: Adoptable v0.1 Curriculum Standard Wedge

**Feature**: `001-adoptable-curriculum-standard`  
**Date**: 2026-11-25  
**Contracts**: [crosswalks-and-publish-schemas.md](contracts/crosswalks-and-publish-schemas.md) | [cli-and-educator-artifacts.md](contracts/cli-and-educator-artifacts.md)  
**Data Model**: [data-model.md](data-model.md)

## Prerequisites

- **Node.js 22+** (`node --version` -> `v22.x`). Zero npm package installation is required (`Constitution Principle VI`).
- Clean working tree on branch `001-adoptable-curriculum-standard` (or repository root with `.specify/feature.json` pointing to `specs/001-adoptable-curriculum-standard`).

---

## Scenario 1 — Verify Governance, Charter Ratification & Policy Clarity (`US1`, `US4`, `FR-001`, `FR-009`)

1. Inspect `CHARTER.md`, `.specify/memory/constitution.md`, `COMMERCIAL.md`, `TRADEMARKS.md`, and `docs/pilot-onboarding.md`.
2. **Expected outcomes**:
   - `CHARTER.md` carries a maintainer approval date (`YYYY-MM-DD`), has no `"Draft, not yet approved"` banner, and authorizes phased draft-band publication alongside human-accepted slices in §5.
   - `.specify/memory/constitution.md` records the matching `Ratified` ISO date (no `TODO(RATIFICATION_DATE)` remaining).
   - `COMMERCIAL.md` explicitly classifies cost-recovery non-profit schools/madrasahs under free use and provides the attribute-level table distinguishing royalty-free structural alignment metadata (`id`, `name`, `subject`, `domain`, `ageRangeStart`/`End`, `tradition`, `authority`, `dependencies`, `crosswalks`) from commercially licensed prose (`description`, `evidence`, `assessmentPrompt`, `summary`, `difference`, `claims`).

---

## Scenario 2 — Audit Age Band `6-7` Slice & Export Scoped Scholar Review Packet (`US1`, `FR-002`–`FR-004`)

1. Run the Age Band `6-7` pre-review audit:
   ```powershell
   npm run review:audit
   ```
2. Export the Age Band `6-7` scholar review packet:
   ```powershell
   node scripts/review-export.mjs --max-start-age 7
   ```
3. **Expected outcomes**:
   - Audit confirms `0` unresolved locator anomalies across `6-7` History/Hadith claims and reports every single-voice (`O-05`/`S-13`) or soft-link (`L-06`) item in `6-7` as either corroborated with a second syllabus or flagged for explicit reviewer confirmation.
   - `review/taxonomy-content.json` exports the scoped `6-7` review queue cleanly without altering any item hashes.

---

## Scenario 3 — Validate Anchor Crosswalks & Review-Hash Decoupling (`US2`, `FR-005`, `SC-002`)

1. Validate schemas, crosswalk rules (`X-01`..`X-05`), and sacred-text rules:
   ```powershell
   npm run validate
   npm run check:arabic
   ```
2. Verify review-hash decoupling:
   - Record `node scripts/hash.mjs <any-mapped-topic-id>` before and after editing an entry for that topic in `data/crosswalks.json` (in test fixture or dry-run).
3. **Expected outcomes**:
   - `npm run validate` passes with `0` failures (`C-06` remains intact on `topic.standards`, and `X-01`..`X-05` pass on `data/crosswalks.json`).
   - Topic hash is identical before and after crosswalk edits (`0` scholar review invalidations).
   - Published crosswalk coverage for non-language v0.1 topics meets `>= 80%` across `Safar` + `An Nasihah` (Sunni) and `MCE Tarbiyah` + `Al-Kisa` (Shia), with unmapped topics listed in `uncoveredByAgeBand`.

---

## Scenario 4 — Seed `8-12` Drafts, Build Educator Guides/CSVs & Enforce `P-10` Release Gate (`US1`, `US3`, `FR-002`, `FR-007`, `FR-008`, `SC-001`, `SC-003`)

1. Seed `draftSince` on unreviewed Age Bands `8-9` and `10-12` items (preview first, then apply):
   ```powershell
   node scripts/publish.mjs seed-drafts --min-age 8 --dry-run
   node scripts/publish.mjs seed-drafts --min-age 8
   ```
2. Apply human scholar review decisions for the `6-7` slice and build all published views + educator packets:
   ```powershell
   npm run review:apply -- <decisions-file> --dry-run
   npm run review:apply -- <decisions-file>
   npm run publish:build
   npm run publish:check
   npm run release:check
   ```
3. Open `published/guides/sunni.html` and `published/guides/shia.html` directly from disk (`file://`) in a browser and open `published/exports/sunni-topics.csv` in a spreadsheet tool.
4. **Expected outcomes**:
   - `published/sunni.json` and `published/shia.json` are non-empty; `100%` of published Age Band `6-7` items have `status: "accepted"` (`P-10` passes), any objected/re-worded `6-7` topic is withheld cleanly without breaking `P-07`/`P-08`, and unreviewed `8-12` items carry `"draft, not yet reviewed"`.
   - Offline HTML guides filter by Age Band, Subject, Status, Anchor Textbook, Uncovered Gaps, and Standalone Assessment, warn on hidden prerequisites, make `0` network requests, and print cleanly.
   - CSV files open with intact `"Prophet Muhammad ﷺ"` honorifics (UTF-8 BOM) and include `keep_in_school`, `target_term_or_week`, and `school_notes` columns.

---

## Scenario 5 — Package Clean Public Release Bundle & Run Full Test Suite (`US4`, `FR-010`, `FR-011`)

1. Export and verify the public distribution bundle and run all unit/integration tests:
   ```powershell
   npm run release:bundle -- --out dist/public-release
   npm test
   ```
2. **Expected outcomes**:
   - `dist/public-release` contains all allowlisted governance/policy docs, issue templates, `docs/pilot-onboarding.md`, schemas, `published/*.json`, `published/guides/*.html`, and `published/exports/*.csv`.
   - Automated bundle hygiene check exits `0`, confirming `0` files leaked from `docs/syllabus-notes/`, `drafts/`, `review/`, `.specify/`, or `.agents/`, and `0` sacred-quote or multi-word Arabic violations across all exported files.
   - `npm test` passes `100%` of existing and newly added unit/integration tests.
