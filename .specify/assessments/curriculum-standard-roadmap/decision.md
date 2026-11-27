# Decision: Adoptable v0.1 Curriculum Standard Wedge

- **Slug**: curriculum-standard-roadmap
- **Decided**: 2026-11-24
- **Verdict**: go
- **Artifacts reviewed**: intake.md | research.md | problem.md | concept.md

## Scorecard

| Criterion | Rating | Justification |
|-----------|--------|---------------|
| Problem validity | strong | Across 42 studied syllabuses (`SOURCES.md`), schools either lock into proprietary textbook progressions or write inconsistent local grade sheets (`26/42` omit tradition labels), while 3lm Atlas currently publishes `0` items (`published/*.json`), `0%` book crosswalks (`0/328`), and requires `Node 22`/JSON to adapt (`problem.md`). |
| Evidence strength | adequate | Repository metrics (`772` items, `1,128` pending review decisions, `110` validator warnings, `65` non-self-contained assessments) and open-standards precedents (`OpenCASE`, `OpenSALT`, `Schema.org`, `Kolibri Studio`, `QUL`, `hadith-api`) are high-confidence cited facts, tempered by `0` observed external adopter interviews or pilot reports to date (`research.md`). |
| Value vs. inaction | strong | Inaction leaves 42 studied syllabuses and 772 curated items stranded in an empty `0`-item internal prototype with `0` institutional adopters, whereas a focused v0.1 wedge unlocks usable published graphs, classroom book mappings, and ecosystem ID alignment (`problem.md`). |
| Feasibility / appetite | adequate | Option B fits a `medium` appetite by reusing existing schema/publisher hooks (`standards` array and `filterStandardsForTradition` already exist in `schema/` and `scripts/publish.mjs`), capping crosswalks at 2–3 anchor series per tradition, and slicing scholar review rather than building a SaaS platform (`concept.md`). |
| Strategic fit | strong | Directly advances `README.md`'s open-standard vision and `GOVERNANCE.md`'s `2`-institution steering-group milestone while honoring every `CHARTER.md` rule (human-only review, dual non-blended traditions, zero inline Qur'an/hadith text). Note: `.specify/memory/constitution.md` is still an unpopulated template and should mirror `CHARTER.md` via `/speckit-constitution`. |
| Risk posture | adequate | Core scope-blowout and adoption risks (1,128-review bottleneck, textbook lock-in, `Node 22` barrier, and `COMMERCIAL.md` alignment chill) are explicitly identified and mitigated by sliced releases, capped crosswalks, static/exportable educator views, and open ID-referencing rules, with unvalidated school demand bounded to a 2-school pilot (`concept.md`). |

## Verdict & Rationale

**Verdict: `go`** (for **Option B — Adoptable v0.1 Wedge**).

The scorecard shows **strong** problem validity, strategic fit, and value over inaction, paired with **adequate** evidence strength, feasibility, and risk posture — clearing the bar to enter Specification-Driven Development without over-investing in Option C's multi-madhhab/K–12/studio expansion. Re-running earlier discovery stages inside the repository cannot resolve the remaining questions because the missing signal is real-world external adoption (`0` pilot institutions today) and explicit maintainer policy choices on release slicing and open ID alignment — which `/speckit-specify` and `/speckit-clarify` are designed to lock down before building.

## If needs-clarification

- Not applicable (verdict is `go`; maintainer policy and v0.1 scoping choices are carried forward to `/speckit-specify` and `/speckit-clarify` below).

## If go — Handoff to `/speckit-specify`

- **Problem**: Schools, weekend madrasahs, parents, and Islamic learning builders lack a published, classroom-bridged, non-developer-usable curriculum standard, while 3lm Atlas's 772 curated items remain stuck behind `0` published items, `0%` textbook crosswalks, `Node 22`/JSON adaptation friction, and commercial ID-alignment restrictions.
- **Chosen approach**: **Option B — Adoptable v0.1 Wedge (Scoped Scholar Release, Anchor Book Crosswalks & Open ID Alignment)** — ratify `CHARTER.md`, clear source-locator and priority single-voice (`O-05`/`S-13`) gaps, ship an initial human-reviewed v0.1 slice in `published/sunni.json` and `published/shia.json`, populate `standards` crosswalks for 2–3 anchor classroom curricula per tradition, provide educator-friendly browsable/printable/spreadsheet-exportable curriculum and crosswalk views, and clarify royalty-free ID alignment in `COMMERCIAL.md` to onboard the first 2 pilot institutions.
- **In scope / out of scope**:
  - *In scope*: Ages `6–12` English (`hanafi` and `sistani` defaults); `CHARTER.md` ratification & release-slice gating; source-locator & priority single-voice cleanup; `standards` crosswalks for 2–3 anchor Sunni and Shia classroom series; static/printable/spreadsheet educator views (scope-and-sequence, book crosswalks, subset checklists); licensing clarification separating free ID/alignment referencing from commercial resale of curated prose.
  - *Out of scope*: Issuing rulings or blending traditions; inline Qur'an/hadith text or sacred-person depictions; AI review sign-off; child-facing lesson player or AI tutor; full lesson-plan/textbook authoring; expanding to ages `4–5` or `13–18`; full production translations (`ar`, `ur`, `id`) or all-madhhab overlays (unless co-scoped for a committed pilot school); crosswalking all 42 syllabuses; hosted multi-tenant SaaS curriculum studio.
- **Success metrics**:
  - Ratified `CHARTER.md` and public versioned release (`>= 0.1.0`) with non-empty `accepted` items in `published/sunni.json` and `published/shia.json` (up from `0 / 772`).
  - `standards` crosswalk coverage populated across the v0.1 published topic slice for 2–3 anchor curricula per tradition (up from `0 / 328`, `0%`).
  - Measurable reduction in `O-05`/`S-13`/`L-06` warnings (baseline: `110`) and clear educator labeling/handling of `selfContainedAssessment: false` topics (baseline: `65 / 328`).
  - Non-developer educators can view, filter, print, or export a school scope-and-sequence + book crosswalk without `Node 22` or git.
  - `2` external pilot schools/madrasahs onboarded (meeting `GOVERNANCE.md`'s steering-group threshold, up from `0`) and initial third-party resource alignments/reports logged in `releases/reports.md`.
- **Carried-forward open questions** (resolve via `/speckit-clarify` + align `.specify/memory/constitution.md` with `CHARTER.md` via `/speckit-constitution`):
  1. **v0.1 review slice boundary**: Which slice ships first with human scholar sign-off (e.g., age band `6–7` across all 6 subjects, one vertical subject across `6–12`, or accepted slice + explicitly badged `draft, not yet reviewed` remainder)?
  2. **Open ID alignment rule**: Does the maintainer approve updating `COMMERCIAL.md` so commercial publishers, worksheet creators, and EdTech apps may freely reference `bt_...`/`bo_...` IDs, topic names, and crosswalk alignments without a paid license?
  3. **Anchor curricula selection**: Which exact 2–3 Sunni series (e.g., `safar-learn-about-islam`, `an-nasihah-syllabus-chart`, `weekend-learning-publishers`) and 2–3 Shia series (e.g., `wf-tarbiyah`, `kisa-steps-to-perfection`, `sim-stanmore-teachers-notes-2017`) are prioritized for v0.1 crosswalks?
  4. **Pilot wedge & reviewer attribution**: Which 2 prospective weekend madrasahs or schools are targeted first, and is `CHARTER.md` §5's anonymous role-only scholar sign-off sufficient for their boards or is private/institutional attestation needed?
  5. **Educator output format**: Which static export formats (e.g., printable HTML/PDF tables, CSV/TSV spreadsheet packs, static web filter views) best fit pilot curriculum coordinators?
