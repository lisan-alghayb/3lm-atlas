# Phase 0 Research: Complete Arabic Curriculum Edition & Educator Packs

**Feature**: `002-arabic-curriculum-translation`  
**Date**: 2026-11-25

## 1. Secondary-Language Educator Artifact Layout & Backward Compatibility

- **Decision**: Keep canonical English educator artifacts at `published/guides/<stem>.html` and `published/exports/<stem>-{topics,outline,crosswalks}.csv` unchanged, and emit published secondary-language educator artifacts under `published/<lang>/guides/<stem>.html` and `published/<lang>/exports/<stem>-{topics,outline,crosswalks}.csv` (for Arabic: `published/ar/guides/{sunni,shia}.html` and `published/ar/exports/{sunni,shia}-{topics,outline,crosswalks}.csv`).
- **Rationale**:
  1. Preserves 100% URL and path backward compatibility for v0.1 English guides and CSV spreadsheets referenced in `README.md` and `docs/pilot-onboarding.md`.
  2. Mirrors the existing `published/<lang>/<stem>.json` directory namespace already implemented in `scripts/publish.mjs` when `"publish": true` is set in `data/languages.json`.
  3. Automatically flows into `dist/public-release/` via `scripts/export-release-bundle.mjs` (`copyMatchingInDir(root, outDir, 'published', ...)` recursively copies `.json`, `.html`, and `.csv` under `published/`).
- **Alternatives considered**:
  - *Flat suffix naming (`published/guides/sunni.ar.html`)*: Rejected because it mixes RTL localized files into the English `guides/` and `exports/` directories and diverges from `published/ar/<stem>.json`.
  - *Generating Arabic JSON only without HTML/CSV packs*: Rejected per explicit user scope selection (`artifacts=json_and_educator_packs`).

## 2. Right-to-Left (`rtl`) Offline HTML Guide & Subject-Slug Filter Invariance

- **Decision**: Parameterize `scripts/export-educator.mjs` with a localized UI dictionary keyed by `view.language` (`en` default, `ar` full Modern Standard Arabic UI chrome), render `<html lang="ar" dir="rtl">` when `view.dir === 'rtl'`, switch directional CSS properties (`text-align`, borders, margins, list padding) to logical properties (`start`/`inline-start`/`inline-end`), and add `data-subject-slug` on topic cards so client-side textbook-gap filtering checks `card.dataset.subjectSlug !== 'arabic'` rather than only English `'Arabic'`.
- **Rationale**:
  1. In `published/ar/*.json`, `t.subject` is localized to `'اللغة العربية'` while `t.subjectSlug` remains `'arabic'`. Checking `data-subject-slug` prevents the client-side textbook-gap filter (`gap:<series>`) from falsely flagging the 54 Arabic-language literacy topics as unmapped Islamic-studies gaps.
  2. Logical CSS properties (`text-align: start`, `border-inline-start`, `margin-inline-start`, `margin-inline-end`) render identically in LTR for English while flipping cleanly in RTL for Arabic with zero external stylesheets or fonts (`CSP default-src 'none'` preserved).
  3. Keeping CSV column headers in canonical snake_case (`id`, `status`, `age_band`, `subject`, `strand`, ...) or localized values? Wait: let's evaluate CSV headers! Keeping canonical machine-stable column headers (`id`, `status`, `shared`, `age_band`, ...) OR localizing Arabic CSV headers? For non-technical Arabic school coordinators opening spreadsheets in Excel/Sheets, Arabic cell values with clear Arabic column headers (or bilingual/localized Arabic headers while preserving exact column order and RFC 4180 UTF-8 BOM encoding) make the spreadsheet immediately readable in RTL Excel; keeping exact 23/10/14 column counts and order preserves structural parity. Let's use localized Arabic headers in `published/ar/exports/*.csv` while keeping English headers unchanged in `published/exports/*.csv`.
- **Alternatives considered**:
  - *Separate duplicate `export-educator-ar.mjs` script*: Rejected because a single parameterized `export-educator.mjs` avoids template drift and automatically checks both `en` and published secondary languages during `npm run publish:check`.

## 3. Sacred-Quote Scanning Across Arabic HTML Guides, CSVs, and Release Bundles

- **Decision**: Extend `isArabicScriptTarget(relFile, arabCodes)` in `scripts/check-arabic.mjs` to match `^published/([^/]+)/(?:[^/]+\.json|guides/[^/]+\.html|exports/[^/]+\.csv)$`, and pass `{ sacredOnly }` into `scanCsvText` and `scanHtmlText` so Arabic-targeted `.html` and `.csv` files parse RFC 4180 cells and `<script type="application/json">` blocks cleanly while scanning exclusivamente for `SACRED_QUOTE_IN_ARABIC` markers rather than the 3-word English-prose heuristic.
- **Rationale**:
  1. Currently `isArabicScriptTarget` only matches `published/<lang>/<stem>.json` (single nesting level, `.json` only). Without extending it, `npm run check:arabic` and `export-release-bundle.mjs` (`scanDirectory`) would treat `published/ar/guides/*.html` and `published/ar/exports/*.csv` as English files and fail on every multi-word Arabic sentence.
  2. Passing `{ sacredOnly: true }` into `scanHtmlText` and `scanCsvText` ensures embedded JSON blocks and quoted CSV cells in `published/ar/**` are still rigorously checked against `SACRED_QUOTE_IN_ARABIC` (`﴿...﴾`, `﷽`, ayah/waqf signs, and direct `قال الله تعالى` / `قال رسول الله ﷺ:` quotation formulas).
- **Alternatives considered**:
  - *Skipping `.html` and `.csv` under `published/ar/` in `check-arabic.mjs`*: Rejected because Constitution Principle II requires every published artifact (JSON, Markdown, HTML, CSV) to be scanned for sacred-text violations.

## 4. Human-Only Scholar Review & Draft Status Semantics for `ar`

- **Decision**: Leave `data/reviewers.json` unchanged (`Sunni reviewer` and `Shia reviewer` remain English-scoped until human Arabic scholars are onboarded), flip `"publish": true` on `"ar"` in `data/languages.json`, allow `publish.mjs build` (`markTranslationDrafts`) to stamp `draftSince` on `data/translations/ar.json` entries, and generate `review/taxonomy-content.ar.json` via `node scripts/review-export.mjs --lang ar`.
- **Rationale**:
  1. Constitution Principle IV and `CHARTER.md` §5 strictly prohibit AI models from creating or simulating scholar review records.
  2. Because `hasReviewer(reviewers, tradition, 'ar')` is `false`, `translationStatusFor` includes every hash-matching translated item in `published/ar/{sunni,shia}.json` with `status: "draft, not yet reviewed"` and localized `notice: "لم يراجع هذا المخطط أي مراجع بعد."`, while `releaseCheck` (`P-10`) continues to gate the canonical English `6-7` accepted slice without false-failing unreviewed secondary languages.
  3. Running `review-export.mjs --lang ar` produces `review/taxonomy-content.ar.json` containing all `772` translated items with both `sourceHash` and `translationHashOf('ar', ...)` ready for human Sunni and Twelver Shia Arabic reviewers, while `export-release-bundle.mjs` excludes `review/` from `dist/public-release/`.
- **Alternatives considered**:
  - *Adding `"ar"` to existing `data/reviewers.json` entries before human review*: Rejected because setting `hasReviewer(..., 'ar') = true` without human reviews would misrepresent reviewer language scope and violate Principle IV.

## 5. Terminology, Honorifics & Authoring Workflow for 772 Items

- **Decision**: Author translations in Modern Standard Arabic (*al-Fusha al-Muyassara*) using a unified terminology and honorifics table across all 6 subjects and both traditions, assembling validated subject/kind shards in the isolated session workspace (never leaving multi-word Arabic scratch files inside `drafts/`, which `check-arabic.mjs` scans under English rules) and writing the sorted, schema-validated overlay to `data/translations/ar.json` with live `hashOf()` `sourceHash` values.
- **Rationale**:
  1. `772` canonical items contain `195` outline statements (`8` `notTaught`, `85` `difference`), `328` topics (`~1,050` `evidence` bullets, `328` `assessmentPrompt` strings with `{{name}}`, `88` `difference` notes, `273` `claims` summaries across `103` topics), and `249` dependency `reason` strings.
  2. Computing `sourceHash` directly via `scripts/hash.mjs` (`hashOf(canonicalItem, kind)`) guarantees `0` `T-03` drift warnings and `0` `untranslated: true` fallbacks in `published/ar/{sunni,shia}.json`.
  3. Indirect reporting verbs in historical and hadith claims (e.g., `تذكر الرواية أن...` / `يرد في الحديث أن...` / `يبين الباب أن...`) preserve scholarly fidelity to `claims[].text` without triggering `T-05` or `SACRED_QUOTE_IN_ARABIC` direct-quotation formulas or typing verbatim sacred text.
- **Alternatives considered**:
  - *Staging Arabic shards inside `drafts/`*: Rejected because `drafts/` is wired to `scripts/merge-drafts.mjs` for canonical English items and scanned by `check-arabic.mjs` with the 3-word English-prose limit.
