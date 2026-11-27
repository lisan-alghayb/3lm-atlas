# Implementation Plan: Adoptable v0.1 Curriculum Standard Wedge

**Branch**: `001-adoptable-curriculum-standard` | **Date**: 2026-11-25 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-adoptable-curriculum-standard/spec.md`

## Summary

Turn 3lm Atlas from an unpublished internal curation repository (`0` published items, `0%` textbook crosswalks, developer-only JSON adaptation) into a ratified, adoptable **v0.1 Islamic curriculum standard** for ages `6-12` (`Sunni` / Hanafi and `Twelver Shia` / Ayatullah al-Sistani). Specifically:
1. Ratify `CHARTER.md` (synchronizing `.specify/memory/constitution.md`) with explicit authorization for phased draft-band publication alongside human-reviewed slices, and clarify `COMMERCIAL.md` + `TRADEMARKS.md` with cost-recovery non-profit school rules and an attribute-level boundary between royalty-free structural alignment metadata and commercially licensed curated prose.
2. Audit and verify the Age Band `6-7` slice (`62` outline statements, `141` topics, `83` internal links; `39` claim topics, `33` warnings), export scoped `6-7` scholar review packets, seed `draftSince` strictly on Age Bands `8-9` and `10-12`, and enforce release-gate rule `P-10` so `100%` of published `6-7` items carry human scholar `accepted` status while objected/re-worded `6-7` topics withhold cleanly and `8-12` items publish as `"draft, not yet reviewed"`.
3. Add non-doctrinal classroom textbook crosswalks (`data/crosswalks.json` -> `published/<tradition>-crosswalks.json`) mapped to **Safar + An Nasihah** (Sunni) and **World Federation MCE Tarbiyah + Al-Kisa Steps to Perfection** (Twelver Shia) without triggering `C-06` or resetting `hash.mjs` scholar review hashes.
4. Generate zero-dependency, offline-openable printable HTML curriculum guides (`published/guides/<tradition>.html`), UTF-8-BOM CSV spreadsheet packs (`published/exports/<tradition>-*.csv`), pilot-institution onboarding docs, and an allowlist-verified clean public distribution bundle (`dist/public-release/`).

## Technical Context

**Language/Version**: JavaScript (ES Modules, `.mjs`) on Node.js `22+` (`v22.23.5` verified locally)

**Primary Dependencies**: Zero external runtime or dev npm packages (`node:fs`, `node:path`, `node:crypto`, `node:url`, `node:child_process`, `node:test`, `node:assert/strict` only)

**Storage**: Versioned UTF-8 JSON files (`data/*.json`, `published/*.json`, `releases/*.json`), JSON Schema Draft 2020-12 (`schema/*.schema.json`), and generated static HTML5/CSV release artifacts (`published/guides/*.html`, `published/exports/*.csv`)

**Testing**: Built-in Node test runner (`npm test` -> `node --test scripts/*.test.mjs`) + deterministic validator suites (`npm run validate`, `npm run check:arabic`, `npm run publish:check`, `npm run release:check`)

**Target Platform**: Cross-platform CLI build/validation (`Windows`, `macOS`, `Linux` on Node 22+); generated educator HTML guides and CSV files run offline in any modern desktop/mobile browser (`file://` or static host) and standard spreadsheet software (Excel, Google Sheets, Numbers, LibreOffice)

**Project Type**: Data-standard repository, validation/publishing CLI pipeline, and static educator/release bundle generator

**Performance Goals**: Full validation, build, educator export, and public-bundle generation complete in `< 5 seconds` locally; offline HTML curriculum guide loads and filters `328+` topics interactively in `< 100 ms` with `0` network requests (`< 5 minutes` end-to-end educator print/export workflow per `SC-003`)

**Constraints**: Zero external npm packages; zero inline Qur'an verses or hadith text (`check:arabic` enforced across JSON, Markdown, HTML, and CSV); human-only scholar review (`R-01`..`R-07`); strict non-blending of traditions; zero child personal data; strict exclusion of `docs/syllabus-notes/` and unmerged `drafts/` from public release bundles

**Scale/Scope**: `772` authored curriculum items (`195` statements, `328` topics, `249` links) across `2` traditions (`sunni`, `shia`), `6` shared subjects, and `3` age bands (`6-7`, `8-9`, `10-12`); `286`-item Age Band `6-7` v0.1 scholar-accepted slice; `4` anchor classroom textbook series crosswalked (`>= 80%` non-language topic coverage target)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked and confirmed after Phase 1 design.*

| Principle / Gate | Pre-Design | Post-Design | Verification Evidence |
|------------------|------------|-------------|-----------------------|
| **I. Source-Grounded Claims & Copyright Hygiene** | PASS | PASS | Age Band `6-7` locator audit (`scripts/audit-slice.mjs`) verifies all `99` claims on `39` topics before review; `data/crosswalks.json` stores only public book/grade/unit identifiers (`<= 80` chars, rule `X-05`) with non-endorsement notice and zero copied textbook prose; `export-release-bundle.mjs` allowlist blocks `docs/syllabus-notes/`. |
| **II. Sacred-Text & Visual Reverence** | PASS | PASS | Zero Qur'an/hadith text inlined anywhere; `check-arabic.mjs` extended to scan generated `published/guides/*.html`, `published/exports/*.csv`, `data/crosswalks.json`, and staged `dist/public-release/`; exact Charter honorifics preserved (UTF-8 BOM in CSV prevents `ﷺ` corruption); zero sacred-person imagery (`CSP default-src 'none'`, text-only UI). |
| **III. Non-Sectarian Graph Architecture & No Rulings** | PASS | PASS | Separate `sunni` (`hanafi`) and `shia` (`sistani`) JSON views, crosswalk files, HTML guides, and CSV exports; no merged `"All"` graph; rule `X-02`/`X-03` forbids cross-tradition textbook mappings. |
| **IV. Human-Only Scholar Review & Status Integrity** | PASS | PASS | AI models never write `reviews`; `seed-drafts --min-age 8` leaves `draftSince: null` on `6-7` items so unreviewed/stale/objected `6-7` items are automatically withheld; rule `P-10` enforces `100%` `accepted` status on published `6-7` items while `8-12` items carry `"draft, not yet reviewed"`; sidecar `data/crosswalks.json` never perturbs `hash.mjs` review hashes. |
| **V. Atomic Assessable Outcomes, Stable IDs & Causal Links** | PASS | PASS | Existing IDs (`bo_`, `bt_`, `bl_`) preserved immutable; any split/corroborated items mint IDs via `npm run new-id`; HTML/CSV exports surface `selfContainedAssessment` flags and warn when active filters hide hard prerequisites. |
| **VI. Zero-Dependency Validation & Child-Data Prohibition** | PASS | PASS | All new scripts (`audit-slice.mjs`, `export-educator.mjs`, `export-release-bundle.mjs`) use Node 22 built-in modules only (`0` npm packages); HTML guides enforce `CSP default-src 'none'` with zero forms/analytics/storage of child data; issue templates forbid child PII. |
| **Licensing, Attribution & Workflow Gates** | PASS | PASS | `CHARTER.md` ratified prior to v0.1 cut; `COMMERCIAL.md` & `TRADEMARKS.md` codify attribute-level alignment rules; all content edits stage via `drafts/*-updates/` + `merge:drafts`; `validate`, `check:arabic`, `publish:check`, `release:check`, and `npm test` gate release. |

## Project Structure

### Documentation (this feature)

```text
specs/001-adoptable-curriculum-standard/
├── plan.md              # This implementation plan
├── research.md          # Phase 0 architectural & validator decisions
├── data-model.md        # Phase 1 entity schemas, rules (X-01..X-05, P-10) & state transitions
├── quickstart.md        # Phase 1 end-to-end runnable validation scenarios
├── contracts/
│   ├── crosswalks-and-publish-schemas.md
│   └── cli-and-educator-artifacts.md
└── tasks.md             # Phase 2 task breakdown (/speckit-tasks - NOT created here)
```

### Source Code & Data Layout (repository root)

```text
CHARTER.md                              # Updated: ratified date + §5 phased draft-band rule
COMMERCIAL.md                           # Updated: cost-recovery schools + attribute-level alignment table
TRADEMARKS.md                           # Updated: cross-referenced alignment metadata notice examples
CITATION.cff                            # Updated: v0.1.0 release metadata parity
package.json                            # Updated: v0.1.0 + review:audit, publish:educator, release:bundle scripts
.gitignore                              # Updated: ignore dist/ staging output

.github/
└── ISSUE_TEMPLATE/                     # Updated/verified: public error & proposal templates (no child PII)

docs/
└── pilot-onboarding.md                 # New: non-technical pilot school onboarding & governance guide

data/
├── crosswalks.json                     # New: authored anchor textbook crosswalks (Safar, An Nasihah, Tarbiyah, Al-Kisa)
├── outline.json                        # Updated via drafts/review: 6-7 reviews + 8-12 draftSince
├── topics.json                         # Updated via drafts/review: verified 6-7 locators/reviews + 8-12 draftSince
├── dependencies.json                   # Updated via drafts/review: 6-7 reviews + 8-12 draftSince
└── manifest.json                       # Generated: includes crosswalks & published digests

schema/
├── crosswalks.schema.json              # New: JSON Schema for data/crosswalks.json
└── published-crosswalks.schema.json    # New: JSON Schema for published/<tradition>-crosswalks.json

published/
├── sunni.json                          # Generated: v0.1 Sunni graph (6-7 accepted + 8-12 draft)
├── shia.json                           # Generated: v0.1 Shia graph (6-7 accepted + 8-12 draft)
├── sunni-crosswalks.json               # Generated: Sunni anchor series mappings & gap summary
├── shia-crosswalks.json                # Generated: Shia anchor series mappings & gap summary
├── guides/
│   ├── sunni.html                      # Generated: offline filterable & printable Sunni educator guide
│   └── shia.html                       # Generated: offline filterable & printable Shia educator guide
└── exports/
    ├── sunni-topics.csv                # Generated: UTF-8-BOM spreadsheet export with school planning columns
    ├── sunni-outline.csv               # Generated: UTF-8-BOM Sunni outline export
    ├── sunni-crosswalks.csv            # Generated: UTF-8-BOM Sunni textbook alignment & gap table
    ├── shia-topics.csv                 # Generated: UTF-8-BOM spreadsheet export with school planning columns
    ├── shia-outline.csv                # Generated: UTF-8-BOM Shia outline export
    └── shia-crosswalks.csv             # Generated: UTF-8-BOM Shia textbook alignment & gap table

releases/
├── ids.json                            # Generated on --cut 0.1.0: immutable released ID ledger
└── reports.md                          # Verified: 14-day SLA public feedback & error register

scripts/
├── validate.mjs                        # Extended: rules X-01..X-05 for data/crosswalks.json
├── check-arabic.mjs                    # Extended: scans crosswalks, guides/*.html, exports/*.csv, and bundle dirs
├── review-export.mjs                   # Extended: --max-start-age <N> slice filter
├── publish.mjs                         # Extended: seed-drafts --min-age, crosswalk projection, educator build, rule P-10
├── audit-slice.mjs                     # New: Age Band 6-7 claim-locator & single-voice audit CLI
├── export-educator.mjs                 # New: deterministic offline HTML guides & UTF-8-BOM CSV generator
├── export-release-bundle.mjs           # New: allowlist public-repo bundle exporter & hygiene verifier
├── crosswalks.test.mjs                 # New: unit tests for X-01..X-05, projection, gap computation & hash decoupling
├── export-educator.test.mjs            # New: unit tests for HTML CSP/filters/badges & RFC 4180 BOM CSVs
└── export-release-bundle.test.mjs      # New: unit tests for allowlist, private-note exclusion & Arabic hygiene
```

**Structure Decision**: Retain the repository's flat zero-dependency `data/` + `schema/` + `scripts/` + `published/` + `releases/` architecture, adding sidecar `data/crosswalks.json` (`published/<tradition>-crosswalks.json`), derived `published/guides/*.html` + `published/exports/*.csv`, and focused `.mjs` modules tested alongside existing `scripts/*.test.mjs`.

## Complexity Tracking

No Constitution Check violations exist; no complexity exceptions are required.

