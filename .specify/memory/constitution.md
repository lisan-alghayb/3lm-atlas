# 3lm Atlas Constitution

## Core Principles

### I. Source-Grounded Claims & Copyright Hygiene (NON-NEGOTIABLE)
Every outline statement and topic MUST cite at least one registered syllabus in `drawnFrom`
(`data/references.json`), drafted from own-word working notes (`docs/syllabus-notes/`, never
published) without copying third-party syllabus wording. Every historical or hadith fact claim
MUST cite a verified locator in a registered work (`data/works.json`) and carry a valid grade
(`firm`, `narrated`, `varies`, or `context`). Content MUST NEVER be invented or filled in from
general knowledge or unverified model memory.
*Rationale*: Preserves scholarly traceability across traditions while protecting publishers'
copyrights.

### II. Sacred-Text & Visual Reverence (NON-NEGOTIABLE)
Repository files, schemas, tests, and documentation MUST NEVER contain verbatim Qur'an verses or
hadith text in Arabic, English, or any other language; all sacred references MUST use chapter and
verse (`surah:ayah`) or registered collection slug and number (`npm run check:arabic` MUST pass).
Sacred persons MUST NEVER be depicted as figures, faces, or silhouettes. Honorifics MUST follow
the exact Charter forms: `"Prophet Muhammad ﷺ"`, `"Imam Ali (as)"`, and
`"Sayeda Fatima al-Zahra (as)"`.
*Rationale*: Enforces Charter reverence rules and prevents AI or transcription errors in sacred
wording.

### III. Non-Sectarian Graph Architecture & No Rulings (NON-NEGOTIABLE)
The curriculum map records what each registered tradition teaches and MUST NEVER issue religious
rulings (fatwas) or declare one tradition right over another. Shared (`base`) items MUST hold
only claims where every registered tradition accepts the same mastery evidence; divergent
teachings MUST live in tradition or legal-authority graphs (`sunni`, `shia`, and authority
overlays) using `counterparts` or `replaces` with an explicit `difference` note, and MUST NEVER
be blended into an "All" graph. Worship strands MUST name the legal authority they follow.
*Rationale*: Allows distinct Islamic traditions and legal schools to share common ground without
doctrinal distortion or silent erasure.

### IV. Human-Only Scholar Review & Status Integrity (NON-NEGOTIABLE)
Scholar review MUST be performed exclusively by human reviewers recorded by role (`data/reviewers.json`)
unless a reviewer elects to be named; AI models MUST NEVER review, accept, object to, or hand-edit
`reviews` records. Tradition-scoped items require acceptance from that tradition's reviewer;
shared `base` items require acceptance from every registered tradition's reviewer, and any
objection removes the item from the shared base. Unreviewed or hash-stale items MUST NEVER be
published as `accepted`, and `published/*.json` plus `data/manifest.json` MUST be generated
solely by `npm run publish:build`.
*Rationale*: Religious accountability rests on qualified human scholars, never automated sign-off.

### V. Atomic Assessable Outcomes, Stable IDs & Causal Links
Each topic MUST define a single assessable claim with 2 to 5 observable mastery signs (`evidence`),
a matching `assessmentPrompt`, and an accurate `selfContainedAssessment` flag. Prerequisite links
(`data/dependencies.json`) MUST form an acyclic graph (`hard` or `soft`) backed by a plain
learning-order reason rather than textbook chapter sequence. Every identifier (`bo_...`, `bt_...`,
`bl_...`) MUST be minted via `npm run new-id`, MUST remain permanently bound to its claim, and
retired IDs (`data/retired.json`) MUST NEVER be reused.
*Rationale*: Downstream schools, translations, lessons, and alignment mappings depend on immutable
outcome identifiers and sound prerequisite graphs.

### VI. Zero-Dependency Validation & Child-Data Prohibition
Core validation, build, and test scripts MUST execute on Node.js 22+ built-in modules without
adding runtime npm dependencies unless explicitly approved through governance. Repository data,
issues, fixtures, and specs MUST NEVER collect, store, or process personal information about any
child (`CONTRIBUTING.md`, `docs/player-note.md`).
*Rationale*: Keeps the standard auditable, reproducible over decades, and safe by design for
children's education contexts.

## Licensing, Attribution & Scope Constraints

- **Split licensing**: Curriculum data, documents, and prose are governed by **CC BY-NC-SA 4.0**
  (`LICENSE`), with commercial terms defined in `COMMERCIAL.md`. Scripts and schemas are under
  **Apache-2.0** (`LICENSE-CODE`), except specific files enumerated in `NOTICE` under
  **CC BY-SA 4.0** (`LICENSE-CONTENT`). Contributors MUST sign `CLA.md`.
- **Trademarks & alignment attribution**: `"3lm Atlas"` and its logo are governed by
  `TRADEMARKS.md`. Forks MUST use a different name, and external materials claiming alignment MUST
  pair `"Aligned to 3lm Atlas vX.Y"` with `"Not endorsed by 3lm Atlas."`
- **Language & prose style**: Canonical authoring is English-first (`en`) using plain, short
  sentences, no em dashes in curriculum prose, and exact Charter honorifics. Translations reside
  in `data/translations/<lang>.json`, track `sourceHash`, and require per-tradition human review.
- **Curriculum shape**: Six shared base subjects (`Arabic`, `History`, `Qur'an and Hadith`,
  `Beliefs`, `Worship and Rulings`, `Character`) across supported age bands (`6-7`, `8-9`,
  `10-12` in `data/age-bands.json`), extensible only via `data/subjects.json`,
  `data/traditions.json`, and `data/languages.json` schemas.

## Curation & Engineering Workflow Gates

- **Staged drafting & independent check**: Content additions and updates MUST stage in `drafts/`
  (`outline/`, `topics/`, `links/`, `outline-updates/`, `topic-updates/`), pass an independent
  second-reader verification against source notes/works (`docs/curation/method.md`), and preview
  via `npm run merge:drafts` dry-run before `--write`.
- **Mandatory automated checks**: Every data, schema, or script change MUST pass
  `npm run validate` (`0` errors across `S-*`, `O-*`, `L-*`, `C-*`, `R-*`, `T-*`, `P-*` rules),
  `npm run check:arabic`, `npm run publish:check`, and `npm test`. Releases MUST additionally
  pass `npm run release:check`.
- **Review round-trip**: Scholar review exports MUST run through `npm run review:export` and
  apply via `npm run review:apply -- <file> --dry-run` before write. Any modification to a
  reviewed field invalidates the item's hash and withholds acceptance until re-reviewed.

## Governance

`CHARTER.md` is the supreme substantive charter of this repository (`GOVERNANCE.md`: if rules
differ, `CHARTER.md` wins); this Spec Kit constitution codifies `CHARTER.md`, `GOVERNANCE.md`, and
`docs/curation/principles.md` as enforceable engineering and specification gates.

- **Authority**: Process decisions rest with the maintainer until `3` or more active outside
  maintainers or `2` adopting institutions form the steering group (`GOVERNANCE.md`). Neither the
  maintainer nor the steering group adjudicates religious doctrine.
- **Amendments**: Changes to `CHARTER.md`, `GOVERNANCE.md`, or `.specify/memory/constitution.md`
  MUST be proposed in writing in a readable pull request with a dated changelog entry. Once a
  steering group exists, it MUST approve governance changes; changes to review rules MUST also be
  communicated to active scholar reviewers before release.
- **Versioning**: Both curriculum releases and this constitution follow `MAJOR.MINOR.PATCH`
  semantic versioning (`MAJOR` for breaking ID/schema or backward-incompatible principle changes;
  `MINOR` for new principles, sections, or curriculum additions; `PATCH` for clarifications and
  non-semantic fixes).
- **Compliance Verification**: Every `/speckit-specify`, `/speckit-plan`, `/speckit-analyze`,
  `/speckit-implement` run and every pull request MUST verify compliance with Principles I-VI and
  the workflow gates above.

**Version**: 1.0.0 | **Ratified**: 2026-11-25 | **Last Amended**: 2026-11-25
