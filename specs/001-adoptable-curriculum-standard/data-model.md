# Phase 1 Data Model: Adoptable v0.1 Curriculum Standard Wedge

**Feature**: `001-adoptable-curriculum-standard`  
**Date**: 2026-11-25  
**References**: [spec.md](spec.md) | [research.md](research.md)

## 1. Anchor Curriculum Crosswalk (`data/crosswalks.json` -> `published/<tradition>-crosswalks.json`)

Non-doctrinal bibliographic alignment metadata linking canonical 3lm Atlas topics (`bt_...`) to public structural identifiers in the four v0.1 anchor classroom curricula, decoupled from `scripts/hash.mjs` `REVIEWED_FIELDS` so crosswalk updates never invalidate human scholar acceptance (`FR-005`).

### `AuthoredCrosswalk` (`data/crosswalks.json`)

| Field | Type | Required | Constraints / Description |
|-------|------|----------|---------------------------|
| `version` | `string` | Yes | Schema version (`"v1"`). |
| `anchorSeries` | `AnchorSeries[]` | Yes | Registry of active classroom textbook series mapped in this release (`safar-learn-about-islam`, `an-nasihah-syllabus-chart`, `wf-tarbiyah`, `kisa-steps-to-perfection`). |
| `mappings` | `CrosswalkMapping[]` | Yes | Topic-to-textbook structural alignments sorted deterministically by `(referenceSlug, topicId, code)`. |

#### `AnchorSeries`

| Field | Type | Required | Constraints / Description |
|-------|------|----------|---------------------------|
| `referenceSlug` | `string` (slug) | Yes | Must match an existing entry in `data/references.json`. |
| `tradition` | `string` (slug) | Yes | Registered tradition (`"sunni"` or `"shia"`), matching `usedFor` on the reference. |
| `shortLabel` | `string` | Yes | Educator-facing label (e.g., `"Safar: Learn about Islam"`). |
| `defaultGranularity` | `"lesson" \| "unit" \| "book" \| "grade"` | Yes | Finest publicly verifiable level exposed by the publisher's public catalogue. |
| `levels` | `string[]` | Yes | Ordered public book/grade identifiers (e.g., `["Book 1", ..., "Book 7"]`, `["C1", ..., "C8"]`, `["Band C", ..., "Band F"]`, `["Grade 1", ..., "Grade 6"]`). |

#### `CrosswalkMapping`

| Field | Type | Required | Constraints / Description |
|-------|------|----------|---------------------------|
| `topicId` | `string` (`^bt_[A-Za-z0-9_-]{10}$`) | Yes | Must reference an existing active topic in `data/topics.json` (not in `data/retired.json`). |
| `referenceSlug` | `string` (slug) | Yes | Must match one of `anchorSeries[].referenceSlug`. |
| `code` | `string` (`^[a-z0-9-]+:[A-Za-z0-9._-]+$`) | Yes | Compact machine identifier prefixed with `referenceSlug:` (e.g., `safar-learn-about-islam:b1-w03`, `an-nasihah-syllabus-chart:c1-fiqh`, `kisa-steps-to-perfection:g1`). |
| `level` | `string` | Yes | Public book, band, or grade identifier matching `anchorSeries.levels`. |
| `unitOrLesson` | `string \| null` | No | Public unit, week, or lesson number/code when publicly available (`null` when lessons sit behind logins). |
| `granularity` | `"lesson" \| "unit" \| "book" \| "grade"` | Yes | Granularity of this specific mapping. |

### `PublishedCrosswalk` (`published/<tradition>-crosswalks.json`)

Projected per tradition (`sunni`, `shia`) during `npm run publish:build`, filtering to published topics in `published/<tradition>.json` (applying `replaces` topic substitutions automatically) and `anchorSeries` belonging to `tradition`, plus computing both tradition-wide union coverage (`SC-002`) and per-series `uncoveredByAgeBand` gap lists (`User Story 2`).

| Field | Type | Description |
|-------|------|-------------|
| `version` | `string` | Matches `package.json` semantic version (`>= 0.1.0` at release cut). |
| `tradition` | `string` | `"sunni"` or `"shia"`. |
| `notice` | `string` | Fixed non-endorsement notice: `"Informational mappings to public textbook catalogues; not endorsed by the respective publishers."` |
| `coverage` | `TraditionCoverageSummary` | Tradition-wide union coverage across all `series` for non-language (`subjectSlug !== "arabic"`) published topics: `{ mappedTopics: integer, totalNonLanguageTopics: integer, coveragePercent: number }` (`>= 80` target per `SC-002`). |
| `series` | `PublishedSeriesSummary[]` | Per-anchor-series `coverage` stats, mapped `entries`, and `uncoveredByAgeBand` (`{ "6-7": string[], "8-9": string[], "10-12": string[] }`). |
| `byTopicId` | `Record<topicId, CrosswalkRef[]>` | Fast lookup from published `bt_...` ID to aligned classroom book/unit/lesson codes. |

### Crosswalk Validation Rules (`X-01` .. `X-05`)

- **`X-01` (Schema & uniqueness)**: `data/crosswalks.json` matches `schema/crosswalks.schema.json`; `(topicId, code)` pairs are unique.
- **`X-02` (Live topic & tradition fit)**: Every `topicId` exists in `data/topics.json` and belongs to `base` or the anchor series' `tradition` (never cross-tradition).
- **`X-03` (Registered anchor reference)**: Every `referenceSlug` exists in `data/references.json` with `usedFor` containing `tradition`, and `code` starts with `<referenceSlug>:`.
- **`X-04` (Level membership & granularity consistency)**: `level` appears in the series' declared `levels`; `granularity` of `"lesson"` or `"unit"` requires non-empty `unitOrLesson`.
- **`X-05` (Copyright & sacred-text hygiene)**: `level` and `unitOrLesson` are concise structural locators (`<= 80` chars, no multi-sentence prose) and pass `check-arabic.mjs` (`0` sacred quotes or `>=3`-word Arabic runs).

---

## 2. Curriculum Release Slice & Item Publication State Machine

Extends existing `data/{outline,topics,dependencies}.json` -> `published/<tradition>.json` lifecycle with phased draft-band seeding and Age Band `6-7` acceptance enforcement (`FR-002`, `Edge Cases`).

### State Transitions (when `hasReviewer === true` for `tradition`)

| Authored Item State (`item.reviews[tradition]`, `item.draftSince[tradition]`) | Age Band `6-7` (`projectedStart <= 7`) | Age Bands `8-9` & `10-12` (`projectedStart >= 8`) |
|-------------------------------------------------------------------------------|----------------------------------------|---------------------------------------------------|
| Unreviewed (`reviews` absent), `draftSince` absent | **Withheld** (`include: false`) | **Withheld** until `seed-drafts --min-age 8` sets `draftSince` |
| Unreviewed (`reviews` absent), `draftSince[tradition]` set (`YYYY-MM-DD`) | **Disallowed by `P-10`** (never seeded on `<= 7`) | Published as `"draft, not yet reviewed"` |
| `base` item `accepted` by `tradition`, unreviewed by other tradition | Published as `"partially-accepted"` in `8-12`; **fails `P-10` in `6-7`** until both traditions accept | Published as `"partially-accepted"` with `awaitingReviewFrom` |
| `accepted` by all required traditions (`hash` current) | Published as `"accepted"` (`shared: true` if `base`) | Published as `"accepted"` (`shared: true` if `base`) |
| `objected`, `withdrawn`, or `hash` stale after post-review edit | **Withheld** (`include: false`); dependent links dropped/flagged (`P-08` if hard prerequisite of published topic) | **Withheld** (`include: false`); `base` objection also fails `R-05` until split/moved out of `base` |

### Release Slice Validation Rule (`P-10`)

- **`P-10` (Accepted Slice Gate)**: During `release-check` (when `--accepted-through-age <N>` is configured, `7` for v0.1):
  1. Every published statement and topic in `published/<tradition>.json` whose projected `ageRangeStart <= 7` MUST have `status === "accepted"` (zero `"draft, not yet reviewed"` or `"partially-accepted"` items in Age Band `6-7`).
  2. Every published prerequisite link in `published/<tradition>.json` connecting two Age Band `6-7` topics MUST have `status === "accepted"`.
  3. Combined with existing `P-07` (every subject/strand slot at `6-7`, `8-9`, `10-12` has a published statement) and `P-08` (every published topic's hard prerequisites are also published), this guarantees `100%` accepted strand coverage in `6-7` while gracefully allowing individual objected/re-worded `6-7` topics (and their dependent topics/links) to be withheld without deadlocking the release.

---

## 3. Educator Curriculum Packet & Tabular Exports (`published/guides/`, `published/exports/`)

Derived read-only artifacts generated deterministically from `published/<tradition>.json`, `published/<tradition>-crosswalks.json`, `data/works.json`, and `data/references.json` (`FR-006`, `FR-007`, `FR-008`).

| Artifact Path | Format | Purpose & Key Attributes |
|---------------|--------|--------------------------|
| `published/guides/<tradition>.html` | Self-contained HTML5 (UTF-8, inline CSS/JS, `0` external URLs) | Offline-openable, filterable, printable scope-and-sequence & crosswalk guide per tradition (`sunni`, `shia`). |
| `published/exports/<tradition>-topics.csv` | UTF-8 with BOM (`\uFEFF`) RFC 4180 CSV | One row per published topic with outcomes, mastery signs, check prompts, `self_contained_assessment`, prerequisites, citations, crosswalks, and 3 blank school-adaptation columns. |
| `published/exports/<tradition>-outline.csv` | UTF-8 with BOM (`\uFEFF`) RFC 4180 CSV | One row per published `(subject, strand, age_band)` outline statement (`not_taught`, `summary`, `difference`, `authority`, `status`). |
| `published/exports/<tradition>-crosswalks.csv` | UTF-8 with BOM (`\uFEFF`) RFC 4180 CSV | Denormalized textbook-to-topic rows per anchor series plus explicit `UNMAPPED_STANDARD_GAP` rows for uncovered topics in each age band. |

---

## 4. Governance, Licensing & Public Distribution Entities (`FR-001`, `FR-009`, `FR-010`)

- **Charter & Constitution Metadata**:
  - `CHARTER.md`: Removes draft banner, records maintainer approval date (`YYYY-MM-DD`), and codifies §5 phased draft-band publication alongside human-reviewed bands.
  - `.specify/memory/constitution.md`: Replaces `TODO(RATIFICATION_DATE)` with the matching ISO ratification date.
- **Attribute-Level Commercial Alignment Matrix (`COMMERCIAL.md` & `TRADEMARKS.md`)**:
  - **Royalty-free structural alignment metadata** (with required `"Aligned to 3lm Atlas vX.Y"` + `"Not endorsed by 3lm Atlas."` notice): `id`, `name`, `subject`, `subjectSlug`, `domain`, `domainSlug`, `ageRangeStart`, `ageRangeEnd`, `tradition`, `authority`, `prerequisiteId`/`topicId` (`dependencies`), and `crosswalks` / `standards` codes.
  - **Commercially restricted curated prose** (free for parents, non-profit schools/masjids including cost-recovery tuition programs, and free classroom sharing; commercial license required for commercial reproduction/embedding/resale): `description`, `evidence`, `assessmentPrompt`, `summary`, `difference`, `unlinkedReason`, and `claims`.
- **Public Distribution Bundle (`dist/public-release/`)**:
  - Deterministic, allowlist-copied directory tree ready to sync/tag in the dedicated public GitHub repository, verified free of `docs/syllabus-notes/`, `drafts/`, `review/`, `.specify/`, and `.agents/`.
