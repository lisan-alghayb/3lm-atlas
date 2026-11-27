# Interface & Artifact Contracts: Arabic Publish, Educator Packs & Hygiene Scanner

**Feature**: `002-arabic-curriculum-translation`  
**Date**: 2026-11-25

## 1. Published Arabic View Contract (`published/ar/<stem>.json`)

- **Paths**: `published/ar/sunni.json`, `published/ar/shia.json` (plus any configured `publishedAuthorities` stems).
- **Schema**: Must validate against `schema/published.schema.json` with `0` errors.
- **Invariants**:
  - `language === "ar"`, `dir === "rtl"`, `hasReviewer === false`, `notice === "لم يراجع هذا المخطط أي مراجع بعد."`.
  - `counts.accepted === 0`, `counts.awaiting === 0`, `counts.draft === statements.length + topics.length + dependencies.length`.
  - `0` items carry `untranslated: true` across `statements`, `topics`, and `dependencies` (`100%` localized coverage).
  - Every `statement` and `topic` carries localized `subject` and `domain` alongside canonical `subjectSlug` and `domainSlug`.
  - Registered in `data/manifest.json` under `files["data/translations/ar.json"]`, `files["published/ar/sunni.json"]`, and `files["published/ar/shia.json"]` matching `schema/manifest.schema.json`.

---

## 2. Educator Export CLI & Artifact Contract (`scripts/export-educator.mjs`)

### CLI Interface
```sh
node scripts/export-educator.mjs [--check] [--lang <code>]
```
- Default (no `--lang`): writes or checks English educator files (`published/guides/*.html`, `published/exports/*.csv`) **and** educator files for every secondary language in `data/languages.json` with `"publish": true` (`published/<lang>/guides/*.html`, `published/<lang>/exports/*.csv`).
- With `--lang <code>` (e.g. `--lang ar`): scopes generation or `--check` verification to that language (`published/ar/guides/*.html`, `published/ar/exports/*.csv`).
- Called automatically by `scripts/publish.mjs` during `build` and `check` / `release-check`.

### HTML Guide Contract (`published/ar/guides/<stem>.html`)
- Root tag: `<html lang="ar" dir="rtl">` (for English: `<html lang="en">`).
- Strict offline Content Security Policy preserved: `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'">`.
- Directional CSS uses logical properties (`text-align: start`, `border-inline-start`, `margin-inline-start`, `margin-inline-end`) so both LTR (`en`) and RTL (`ar`) align natively without external stylesheets.
- Every `<article class="topic-card">` includes `data-subject-slug="<slug>"` so client-side textbook-gap filtering (`gap:<referenceSlug>`) excludes `arabic` literacy topics regardless of localized `subject` display text.
- All visible UI chrome (page header, worship-authority label, review counts, filter labels & options, print button, section headings, table headers, card labels, status badges, check-type badges, hidden-prerequisite alert, and footer license/privacy notice) is localized into Modern Standard Arabic when `view.language === 'ar'`.

### CSV Export Contract (`published/ar/exports/<stem>-{topics,outline,crosswalks}.csv`)
- Encoding: UTF-8 prefixed with Byte Order Mark (`\uFEFF`), RFC 4180 quoting, LF (`\n`) line endings.
- Exact column count parity with English CSVs:
  - `*-topics.csv`: `23` columns (Arabic localized column headers, localized status/boolean/applicability/prose values, canonical IDs/ages/citations/crosswalk codes, and `3` blank school-customization columns at indices `20..22`).
  - `*-outline.csv`: `10` columns (Arabic localized column headers and localized statement summaries/differences).
  - `*-crosswalks.csv`: `14` columns (Arabic localized column headers, canonical textbook series/level/code identifiers, and localized topic names/subjects/strands).

---

## 3. Sacred-Quote Scanner Contract (`scripts/check-arabic.mjs`)

- `isArabicScriptTarget(relFile, arabCodes)` returns `true` for any registered `"script": "Arab"` language code `<lang>` across:
  1. `data/translations/<lang>.json`
  2. `published/<lang>/<file>.json`
  3. `published/<lang>/guides/<file>.html`
  4. `published/<lang>/exports/<file>.csv`
  5. `review/taxonomy-content.<lang>.json`
- For `sacredOnly === true` targets:
  - `.json` files run `scanSacredValue(parsed, '$')`.
  - `.csv` files parse RFC 4180 cells via `parseCsvCells(text)` and scan each cell with `findSacredQuotes(value)`.
  - `.html` files extract `<script type="application/json">` blocks (`scanSacredValue`) and strip HTML tags (`findSacredQuotes`), preserving accurate `where` line/ID reporting.
- Exit code `0` iff `0` runs require confirmation across the repository (`npm run check:arabic`) and across `dist/public-release` (`npm run release:bundle`).

---

## 4. Scholar Review Export Contract (`review/taxonomy-content.ar.json`)

```sh
node scripts/review-export.mjs --lang ar
```
- Writes `review/taxonomy-content.ar.json` conforming to `schema/review-export.schema.json`.
- `items.length === 772` (`195` statements + `328` topics + `249` links), each carrying `sourceHash` (`hashOf(canonical)`) and `hash` (`translationHashOf('ar', entry, kind)`).
- Strictly excluded from `dist/public-release/` by `export-release-bundle.mjs`.
