# Contract: CLI Commands, Educator Packets & Public Release Bundle

**Feature**: `001-adoptable-curriculum-standard`  
**Date**: 2026-11-25  
**Scope**: Command-line interfaces, educator-facing offline HTML/CSV files, and public repository export bundle (`FR-002`–`FR-011`, `SC-003`–`SC-005`).

## 1. CLI Command Contracts (Node.js 22+, Zero Runtime Dependencies)

### 1.1 Scoped Draft Seeding (`scripts/publish.mjs`)
- **Command**: `node scripts/publish.mjs seed-drafts --min-age <int> [--date YYYY-MM-DD] [--dry-run]`
- **Behavior**:
  - For each authored statement, topic, and link without a current review for tradition `T`, computes projected start age for `T` (`agesByTradition[T]?.start ?? ageRangeStart`; for links, `max(topicStart, prereqStart)`).
  - If `projectedStart >= minAge` (`8` for v0.1) and `draftSince[T]` is not yet set, sets `draftSince[T] = date`.
  - Items with `projectedStart < minAge` (`6-7`) are NEVER stamped with `draftSince`.
  - `--dry-run` prints counts per tradition and writes nothing; without `--dry-run`, updates `data/{outline,topics,dependencies}.json`.
- **Exit codes**: `0` success, `2` invalid arguments.

### 1.2 Sliced Review Export & Pre-Review Audit (`scripts/review-export.mjs`, `scripts/audit-slice.mjs`)
- **Review export filter**: `node scripts/review-export.mjs [--lang <code>] [--max-start-age <int>]`
  - When `--max-start-age 7` is passed, exports only statements, topics, and links required for the Age Band `6-7` slice (including any prerequisite topics/links needed by `6-7` items) so scholar reviewers can clear the `286`-item v0.1 slice cleanly before tackling `8-12`.
- **Pre-review slice audit**: `npm run review:audit` (`node scripts/audit-slice.mjs [--max-start-age 7] [--json]`)
  - Outputs deterministic inventory of: (a) claim-bearing History/Hadith items requiring locator verification (`FR-003`), (b) `O-05` / `S-13` single-voice items and `L-06` soft-link age warnings in the slice (`FR-004`), and (c) current scholar acceptance completion counts per tradition and subject.

### 1.3 Release Check Slice Gate (`scripts/publish.mjs`)
- **Command**: `node scripts/publish.mjs release-check [--cut <semver>] [--accepted-through-age <int>]`
  - Defaults `--accepted-through-age` to `7` (or reads `releaseSlice.acceptedThroughAge` if configured in `package.json`).
  - Runs `P-01`..`P-10`, `validateAll` (`S-*`, `O-*`, `L-*`, `C-*`, `R-*`, `T-*`, `X-*`), and `CITATION.cff` version parity.
  - Exits `0` only when all checks pass; with `--cut <semver>`, writes `releases/ids.json`.

### 1.4 Educator Packet Generator (`scripts/export-educator.mjs`)
- **Command**: `npm run publish:educator` (`node scripts/export-educator.mjs [--check]`) — also invoked automatically by `npm run publish:build` and verified in `npm run publish:check`.
- **Outputs**:
  - `published/guides/sunni.html`, `published/guides/shia.html`
  - `published/exports/sunni-topics.csv`, `published/exports/shia-topics.csv`
  - `published/exports/sunni-outline.csv`, `published/exports/shia-outline.csv`
  - `published/exports/sunni-crosswalks.csv`, `published/exports/shia-crosswalks.csv`
- **Exit codes**: `0` when written (or up-to-date under `--check`), `1` when stale or invalid under `--check`.

### 1.5 Clean Public Release Bundle Exporter (`scripts/export-release-bundle.mjs`)
- **Command**: `npm run release:bundle -- [--out <dir>] [--check-only]` (default `--out dist/public-release`)
- **Allowlisted paths copied**:
  - Root docs: `README.md`, `CHARTER.md`, `GOVERNANCE.md`, `COMMERCIAL.md`, `TRADEMARKS.md`, `LICENSE`, `LICENSE-CODE`, `LICENSE-CONTENT`, `NOTICE`, `CLA.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `SOURCES.md`, `CONTRIBUTING.md`, `CITATION.cff`
  - Onboarding & templates: `docs/pilot-onboarding.md`, `docs/tutorials/*.md`, `.github/ISSUE_TEMPLATE/*`
  - Schemas & release logs: `schema/*.schema.json`, `releases/ids.json` (when present), `releases/reports.md`
  - Published views & educator packets: `published/*.json`, `published/guides/*.html`, `published/exports/*.csv`
- **Hard post-export assertions (must fail closed with exit code `1` if violated)**:
  1. Zero files present matching `docs/syllabus-notes/**`, `drafts/**`, `review/**`, `data/**` (authored raw review state stays internal unless explicitly allowlisted), `.specify/**`, `.agents/**`, `.env*`.
  2. `check-arabic.mjs` scan across every file in `<out>` reports `0` sacred quotes and `0` unconfirmed `>=3`-word Arabic runs.
  3. Zero child personal data fields or external tracking scripts in `<out>`.

---

## 2. Tabular CSV Column Contracts (`published/exports/*.csv`)

All CSV files MUST start with UTF-8 BOM (`\uFEFF`), use `\n` line endings, quote fields containing commas/quotes/newlines per RFC 4180, and sort rows deterministically.

### 2.1 `<tradition>-topics.csv`
Columns (in exact order):
1. `id` (`bt_...`)
2. `status` (`accepted` | `partially-accepted` | `draft, not yet reviewed`)
3. `shared` (`true` | `false`)
4. `age_band` (e.g., `6-7`)
5. `age_range_start`
6. `age_range_end`
7. `subject`
8. `strand`
9. `name`
10. `type` (`CONCEPTUAL` | `PROCEDURAL` | `REPRESENTATIONAL` | `LANGUAGE` | `META`)
11. `authority` (e.g., `hanafi`, `sistani`, or empty)
12. `applicability` (`all` | `female` | `male`)
13. `self_contained_assessment` (`true` | `false`)
14. `description`
15. `mastery_signs` (`; `-joined observable signs)
16. `assessment_prompt`
17. `hard_prerequisites` (`; `-joined `bt_... (Name)`)
18. `soft_prerequisites` (`; `-joined `bt_... (Name)`)
19. `source_citations` (`; `-joined `work locator [grade]`)
20. `anchor_crosswalks` (`; `-joined `code (shortLabel - level/unitOrLesson)`)
21. `keep_in_school` (blank column for school coordinator customization)
22. `target_term_or_week` (blank column for school coordinator customization)
23. `school_notes` (blank column for school coordinator customization)

### 2.2 `<tradition>-outline.csv`
Columns: `id`, `status`, `shared`, `age_band`, `subject`, `strand`, `not_taught`, `authority`, `summary`, `difference`.

### 2.3 `<tradition>-crosswalks.csv`
Columns: `reference_slug`, `series_label`, `level`, `unit_or_lesson`, `granularity`, `crosswalk_code`, `mapping_status` (`MAPPED` | `UNMAPPED_STANDARD_GAP`), `topic_id`, `topic_name`, `age_band`, `subject`, `strand`, `review_status`, `self_contained_assessment`.

---

## 3. Self-Contained HTML Guide Contract (`published/guides/<tradition>.html`)

- **Zero external dependencies**: Must contain `0` `<script src=...>`, `<link href="http...">`, `<img src="http...">`, `@import url(...)`, or `fetch`/`XMLHttpRequest` calls (`Content-Security-Policy` meta tag `default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'` enforced inside `<head>`).
- **Mandatory visible disclosures**:
  - Charter version, tradition label, legal-authority label, and published item status counts (`accepted`, `partially-accepted`, `draft, not yet reviewed`).
  - Distinct visual badge on every `"draft, not yet reviewed"` and `"partially-accepted"` item (`FR-002`).
  - Distinct badge (`"Requires class word/surah list"`) whenever `selfContainedAssessment === false` (`FR-006`).
  - attribution & non-endorsement footer (`3lm Atlas · https://bearwitness.fyi · CC BY-NC-SA 4.0`).
- **Interactive filters (progressive enhancement — full document readable even with JS disabled)**:
  - Filter by Age Band (`All`, `6-7`, `8-9`, `10-12`), Subject, Review Status (`All`, `Accepted only`, `Draft / Awaiting`), Anchor Series (`All`, series 1, series 2, plus `"Show uncovered standard gaps"`), and Standalone Assessment (`All`, `Self-contained only`, `External list needed`).
  - **Hidden-prerequisite indicator**: When active filters hide a topic's hard prerequisite, displays an inline notice naming the prerequisite's ID, title, subject, and age band (`Edge Cases`).
  - **Print stylesheet (`@media print`)**: Hides filter chrome, avoids splitting topic cards across page breaks (`break-inside: avoid`), and prints a clean school scope-and-sequence packet.
