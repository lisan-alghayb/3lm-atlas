# Contract: Crosswalks & Phased Publish Schemas

**Feature**: `001-adoptable-curriculum-standard`  
**Date**: 2026-11-25  
**Scope**: Public JSON data contracts consumed by downstream curriculum tools, validators, and the separate visual explorer (`FR-002`, `FR-005`, `FR-006`, `FR-011`).

## 1. Authored Crosswalk Schema (`schema/crosswalks.schema.json`)

Validates `data/crosswalks.json`.

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://bearwitness.fyi/schema/crosswalks.schema.json",
  "title": "Classroom textbook crosswalks",
  "type": "object",
  "required": ["version", "anchorSeries", "mappings"],
  "additionalProperties": false,
  "properties": {
    "version": { "const": "v1" },
    "anchorSeries": {
      "type": "array",
      "minItems": 1,
      "items": {
        "type": "object",
        "required": ["referenceSlug", "tradition", "shortLabel", "defaultGranularity", "levels"],
        "additionalProperties": false,
        "properties": {
          "referenceSlug": { "type": "string", "pattern": "^[a-z0-9]+(-[a-z0-9]+)*$" },
          "tradition": { "type": "string", "pattern": "^[a-z0-9]+(-[a-z0-9]+)*$" },
          "shortLabel": { "type": "string", "minLength": 1, "maxLength": 120 },
          "defaultGranularity": { "type": "string", "enum": ["lesson", "unit", "book", "grade"] },
          "levels": {
            "type": "array",
            "minItems": 1,
            "uniqueItems": true,
            "items": { "type": "string", "minLength": 1, "maxLength": 40 }
          }
        }
      }
    },
    "mappings": {
      "type": "array",
      "items": {
        "type": "object",
        "required": ["topicId", "referenceSlug", "code", "level", "granularity"],
        "additionalProperties": false,
        "properties": {
          "topicId": { "type": "string", "pattern": "^bt_[A-Za-z0-9_-]{10}$" },
          "referenceSlug": { "type": "string", "pattern": "^[a-z0-9]+(-[a-z0-9]+)*$" },
          "code": { "type": "string", "pattern": "^[a-z0-9]+(-[a-z0-9]+)*:[A-Za-z0-9._-]+$" },
          "level": { "type": "string", "minLength": 1, "maxLength": 40 },
          "unitOrLesson": { "type": ["string", "null"], "maxLength": 80 },
          "granularity": { "type": "string", "enum": ["lesson", "unit", "book", "grade"] }
        }
      }
    }
  }
}
```

## 2. Published Tradition Crosswalk Schema (`schema/published-crosswalks.schema.json`)

Validates `published/sunni-crosswalks.json` and `published/shia-crosswalks.json` (`PublishedCrosswalk` in `data-model.md`).

- **Root required fields**: `version`, `tradition`, `notice`, `coverage`, `series`, `byTopicId`.
- **Root `coverage` contract** (`SC-002` union metric): `{ mappedTopics: integer, totalNonLanguageTopics: integer, coveragePercent: number }` counting published non-language (`subjectSlug !== "arabic"`) topics in `published/<tradition>.json` mapped to *at least one* anchor series of that tradition (`>= 80%` target).
- **`series[]` item contract**:
  - `referenceSlug` (`string`), `shortLabel` (`string`), `defaultGranularity` (`"lesson" | "unit" | "book" | "grade"`), `levels` (`string[]`)
  - `coverage`: `{ mappedTopics: integer, totalNonLanguageTopics: integer, coveragePercent: number }` (single-series coverage)
  - `entries`: array of `{ code, level, unitOrLesson, granularity, topicIds: string[] }` (filtered strictly to topics present in `published/<tradition>.json`, with `replaces` substitutions applied)
  - `uncoveredByAgeBand`: `{ "6-7": string[], "8-9": string[], "10-12": string[] }` listing published `bt_...` IDs in `published/<tradition>.json` not mapped to this series.
- **`byTopicId` contract**: object mapping each mapped `bt_...` ID in `published/<tradition>.json` to `Array<{ referenceSlug, shortLabel, code, level, unitOrLesson, granularity }>`.

## 3. Existing `published/<tradition>.json` Compatibility Contract

- `schema/published.schema.json` remains **100% backward-compatible** (no breaking changes to existing fields).
- Both `data/crosswalks.json` and `published/<tradition>-crosswalks.json` are tracked with byte sizes, SHA-256 digests, and array `counts` in `data/manifest.json` (which already permits `^data/[a-z0-9-]+\.json$` and `^published/[a-z0-9-]+\.json$`).
- `scripts/hash.mjs` `REVIEWED_FIELDS` is unchanged: modifying `data/crosswalks.json` MUST NOT alter `hashOf(item)` for any statement, topic, or link.

## 4. Validator & Release-Gate Rule Contract

| Code | Stage | Condition Checked | Severity |
|------|-------|-------------------|----------|
| `X-01` | `validate` | `data/crosswalks.json` schema conformance and unique `(topicId, code)` pairs | Failure |
| `X-02` | `validate` | `topicId` exists in `data/topics.json`, is not retired, and matches series `tradition` (`base` or `<tradition>`) | Failure |
| `X-03` | `validate` | `referenceSlug` exists in `data/references.json`, `usedFor` includes `tradition`, and `code` starts with `<referenceSlug>:` | Failure |
| `X-04` | `validate` | `level` is in `anchorSeries.levels`; `unitOrLesson` is non-empty when `granularity` is `"lesson"` or `"unit"` | Failure |
| `X-05` | `validate` & `check:arabic` | Locator fields contain no prose copying (`<= 80` chars) and `0` sacred-quote / `>=3`-word Arabic runs | Failure |
| `P-01` | `publish:check` | `published/<tradition>-crosswalks.json`, `published/guides/<tradition>.html`, and `published/exports/<tradition>-*.csv` match deterministic build output | Failure |
| `P-10` | `release:check` | All published statements, topics, and intra-band links with projected `ageRangeStart <= acceptedThroughAge` (`7` for v0.1) carry `status === "accepted"` | Failure |
