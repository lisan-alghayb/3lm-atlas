# Implementation Plan: Complete Arabic Curriculum Edition & Educator Packs

**Branch**: `002-arabic-curriculum-translation` | **Date**: 2026-11-25 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/002-arabic-curriculum-translation/spec.md`

## Summary

Deliver the complete Ages `6–12` Modern Standard Arabic (`ar`) edition of 3lm Atlas across all `772` canonical curriculum items (`195` outline statements, `328` learning topics, `249` prerequisite dependency links), publish the Sunni and Twelver Shia Arabic JSON graphs (`published/ar/{sunni,shia}.json`), generate right-to-left (`rtl`) offline printable HTML curriculum guides (`published/ar/guides/*.html`) and UTF-8-BOM spreadsheet exports (`published/ar/exports/*.csv`), and export the complete `772`-item Arabic scholar review queue (`review/taxonomy-content.ar.json`) while keeping every automated integrity, sacred-text, and public-bundle gate at `0` errors.

## Technical Context

**Language/Version**: JavaScript (ES Modules, `.mjs`) on Node.js `22+`

**Primary Dependencies**: Zero external runtime or dev npm packages (`node:fs`, `node:path`, `node:crypto`, `node:url`, `node:child_process`, `node:test`, `node:assert/strict` only)

**Storage**: Versioned UTF-8 JSON files (`data/languages.json`, `data/translations/ar.json`, `published/ar/*.json`, `review/taxonomy-content.ar.json`, `data/manifest.json`), JSON Schema Draft 2020-12 (`schema/*.schema.json`), and generated static RTL HTML5 / UTF-8-BOM RFC 4180 CSV educator files (`published/ar/guides/*.html`, `published/ar/exports/*.csv`)

**Testing**: Built-in Node test runner (`npm test` -> `node --test scripts/*.test.mjs`) + deterministic validator suites (`npm run validate`, `npm run check:arabic`, `npm run publish:check`, `npm run release:check`, `npm run release:bundle`)

**Target Platform**: Cross-platform CLI (`Windows`, `macOS`, `Linux` on Node 22+); generated RTL HTML guides and UTF-8-BOM CSV spreadsheets run offline in any modern desktop/mobile browser and mainstream spreadsheet suite (Excel, Google Sheets, Numbers, LibreOffice)

**Project Type**: Data-standard multilingual overlay, CLI build/validation pipeline, and static RTL educator/release bundle generator

**Performance Goals**: Full validation, English + Arabic publish build, RTL educator export, and public release bundle packaging complete in `< 5 seconds` locally; offline RTL HTML guides filter `328+` topics interactively in `< 100 ms` with `0` network requests

**Constraints**: Zero external npm packages; zero inline Qur'an verses or hadith text (`T-05` + `check-arabic.mjs` sacred-quote scanner enforced across JSON, Markdown, HTML, and CSV); zero em dashes (`—`); strict `{{name}}`, `evidence.length`, `claims.length`, `notTaught`, and `difference` parity (`T-04`); human-only scholar review (`CHARTER.md` §5, Principle IV — zero AI-generated `reviews` records); zero child PII; strict exclusion of `docs/syllabus-notes/`, `drafts/`, and `review/` from `dist/public-release/`

**Scale/Scope**: `772` translated items (`195` statements including `8` `notTaught` and `85` `difference` notes; `328` topics including `~1,050` `evidence` bullets, `328` `assessmentPrompt` strings, `88` `difference` notes, and `273` `claims` summaries across `103` topics; `249` dependency `reason` strings) -> `2` published Arabic JSON views + `2` RTL HTML guides + `6` Arabic CSV spreadsheets + `1` `772`-item Arabic scholar review export

## Constitution Check

*GATE: Passed before Phase 0 research. Re-checked and confirmed after Phase 1 design.*

| Principle / Gate | Pre-Design | Post-Design | Verification Evidence |
|------------------|------------|-------------|-----------------------|
| **I. Source-Grounded Claims & Copyright Hygiene** | PASS | PASS | Every translated statement/topic/claim binds via `sourceHash` (`hashOf`) to already-verified canonical `drawnFrom` and `works.json` locators; `claims[].source`, `grade`, and `refs` remain canonical and invariant; `export-release-bundle.mjs` continues blocking `docs/syllabus-notes/`, `drafts/`, and `review/`. |
| **II. Sacred-Text & Visual Reverence** | PASS | PASS | Zero verbatim Qur'an verses or hadith text in Arabic prose; indirect reporting phrasing used for all `273` `claims` summaries; `check-arabic.mjs` extended to scan `published/ar/guides/*.html` and `published/ar/exports/*.csv` (and `dist/public-release/published/ar/**`) for sacred-quote markers while enforcing 3-word Arabic limits on English files; exact Arabic honorifics (`النبي محمد ﷺ`, `عليه السلام`, `عليها السلام`) preserved; `CSP default-src 'none'` text-only UI. |
| **III. Non-Sectarian Graph Architecture & No Rulings** | PASS | PASS | Separate `published/ar/sunni.json` (`المذهب الحنفي`) and `published/ar/shia.json` (`آية الله السيستاني`) views, RTL HTML guides, and CSV packs; all `173` canonical `difference` notes translated faithfully without blending traditions or issuing rulings. |
| **IV. Human-Only Scholar Review & Status Integrity** | PASS | PASS | `data/reviewers.json` untouched (`0` AI review records); `hasReviewer(..., 'ar') === false` so all published Arabic items transparently carry `"draft, not yet reviewed"` with localized `noReviewer` notice; `review/taxonomy-content.ar.json` exported for human Sunni and Shia Arabic scholars. |
| **V. Atomic Assessable Outcomes, Stable IDs & Causal Links** | PASS | PASS | Permanent `bo_`, `bt_`, `bl_` IDs unchanged; `T-04` enforces exact `evidence` count, `claims` count, and `{{name}}` token parity; `0` `untranslated: true` fallbacks across all `772` items; RTL HTML guides preserve `selfContainedAssessment` badges and `data-subject-slug` / hidden-prerequisite warnings. |
| **VI. Zero-Dependency Validation & Child-Data Prohibition** | PASS | PASS | Uses Node.js 22 built-in modules only (`0` npm dependencies); RTL HTML guides remain `100%` offline with `CSP default-src 'none'` and zero child data collection. |
| **Licensing, Attribution & Workflow Gates** | PASS | PASS | RTL guides and documentation preserve CC BY-NC-SA 4.0 attribution; temporary assembly shards stay in the isolated session workspace (outside `drafts/` and `dist/public-release/`); gated by `validate`, `check:arabic`, `publish:check`, `release:check`, `release:bundle`, and `npm test`. |

## Project Structure

### Documentation (this feature)

```text
specs/002-arabic-curriculum-translation/
├── spec.md              # Feature specification
├── plan.md              # This implementation plan
├── research.md          # Phase 0 architectural & scanner decisions
├── data-model.md        # Phase 1 entity schemas, state transitions & Arabic terminology glossary
├── quickstart.md        # Phase 1 end-to-end runnable validation scenarios
├── checklists/
│   └── requirements.md  # Spec quality checklist (16/16 passed)
├── contracts/
│   └── arabic-publish-and-educator-artifacts.md
└── tasks.md             # Phase 2 task breakdown (/speckit-tasks)
```

### Source Code & Data Layout (repository root)

```text
README.md                               # Updated: document published/ar/** JSON, RTL guides, and CSV exports
docs/
└── pilot-onboarding.md                 # Updated: note Arabic RTL educator guides and spreadsheet packs

data/
├── languages.json                      # Updated: flip "ar" publish -> true
├── manifest.json                       # Generated: includes data/translations/ar.json & published/ar/*.json digests
└── translations/
    └── ar.json                         # Populated: all 195 statements, 328 topics, and 249 dependencies + draftSince

published/
└── ar/
    ├── sunni.json                      # Generated: complete Arabic Sunni curriculum graph (0 fallback)
    ├── shia.json                       # Generated: complete Arabic Twelver Shia curriculum graph (0 fallback)
    ├── guides/
    │   ├── sunni.html                  # Generated: offline RTL Arabic Sunni educator guide
    │   └── shia.html                   # Generated: offline RTL Arabic Twelver Shia educator guide
    └── exports/
        ├── sunni-topics.csv            # Generated: UTF-8-BOM Arabic Sunni topics & school-planning sheet
        ├── sunni-outline.csv           # Generated: UTF-8-BOM Arabic Sunni outline sheet
        ├── sunni-crosswalks.csv        # Generated: UTF-8-BOM Arabic Sunni textbook crosswalks & gaps
        ├── shia-topics.csv             # Generated: UTF-8-BOM Arabic Shia topics & school-planning sheet
        ├── shia-outline.csv            # Generated: UTF-8-BOM Arabic Shia outline sheet
        └── shia-crosswalks.csv         # Generated: UTF-8-BOM Arabic Shia textbook crosswalks & gaps

review/
└── taxonomy-content.ar.json            # Generated: 772-item Arabic scholar review export (excluded from public bundle)

scripts/
├── check-arabic.mjs                    # Extended: isArabicScriptTarget + sacredOnly HTML/CSV scanning for published/<lang>/**
├── check-arabic.test.mjs               # Extended: tests for Arabic HTML/CSV sacred-quote scanning vs normal RTL prose
├── export-educator.mjs                 # Extended: RTL HTML + Arabic UI/CSV localization + --lang flag + secondary language map
├── publish.mjs                         # Extended: build & check secondary-language educator files alongside published/<lang>/*.json
└── i18n.test.mjs                       # Extended: full ar.json coverage, 0-fallback build, RTL HTML/CSV, and review-export tests
```

**Structure Decision**: Preserve the zero-dependency flat `data/` + `published/` + `scripts/` architecture established in v0.1.0, placing all secondary-language published views and educator artifacts cleanly under `published/<lang>/` (`published/ar/{sunni,shia}.json`, `published/ar/guides/*.html`, `published/ar/exports/*.csv`) while keeping English paths at `published/*` unchanged.

## Complexity Tracking

No Constitution Check violations. Zero complexity exceptions required.
