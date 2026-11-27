# Quickstart & Validation Guide: Complete Arabic Curriculum Edition & Educator Packs

**Feature**: `002-arabic-curriculum-translation`  
**Contracts**: [arabic-publish-and-educator-artifacts.md](contracts/arabic-publish-and-educator-artifacts.md) | **Data Model**: [data-model.md](data-model.md)

## Prerequisites

- **Node.js `22+`** (zero `npm install` needed; uses built-in Node modules only).

## End-to-End Build & Verification Commands

### 1. Validate canonical + Arabic translation rules (`S-*`, `O-*`, `L-*`, `C-*`, `R-*`, `T-01..T-06`, `X-*`)

```sh
npm run validate
```

**Expected outcome**:
- Exit code `0` with `0` failures and `0` `T-03` (`sourceHash` drift) warnings across all `772` Arabic entries in `data/translations/ar.json`.

### 2. Build published English + Arabic views, educator guides, CSVs, and manifest

```sh
npm run publish:build
```

**Expected outcome**:
- Generates `published/ar/sunni.json` and `published/ar/shia.json` with `language: "ar"`, `dir: "rtl"`, `0` `untranslated: true` items, and `status: "draft, not yet reviewed"`.
- Generates RTL printable HTML guides (`published/ar/guides/sunni.html`, `published/ar/guides/shia.html`) and UTF-8-BOM CSV spreadsheets (`published/ar/exports/{sunni,shia}-{topics,outline,crosswalks}.csv`).
- Updates `data/manifest.json` with SHA-256 digests for `data/translations/ar.json` and `published/ar/{sunni,shia}.json`.

### 3. Preview translation coverage from CLI

```sh
node scripts/publish.mjs build --preview --lang ar
```

**Expected outcome**:
- Prints `0` fallback items for both `sunni [ar]` and `shia [ar]`.

### 4. Export Arabic scholar review queue

```sh
node scripts/review-export.mjs --lang ar
```

**Expected outcome**:
- Writes schema-valid `review/taxonomy-content.ar.json` containing all `772` translated items (`195` statements, `328` topics, `249` links).

### 5. Run sacred-text, publish, release, bundle-hygiene, and unit test gates

```sh
npm run check:arabic
npm run publish:check
npm run release:check
npm run release:bundle
npm test
```

**Expected outcome**:
- `check:arabic`: `0` runs needing confirmation across JSON, Markdown, HTML, and CSV files (both English and Arabic).
- `publish:check` & `release:check`: `all checks passed` (`0` `P-01..P-10` errors).
- `release:bundle`: clean bundle exported to `dist/public-release` including `published/ar/**` and excluding `review/`, `drafts/`, and `docs/syllabus-notes/` (`0` hygiene issues).
- `npm test`: `100%` of unit and integration tests pass.
