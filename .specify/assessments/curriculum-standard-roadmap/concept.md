# Concept: Adoptable v0.1 Curriculum Standard Wedge

- **Slug**: curriculum-standard-roadmap
- **Created**: 2026-11-24
- **Recommended option**: Option B — Adoptable v0.1 Wedge (Scoped Scholar Release, Anchor Book Crosswalks & Open ID Alignment)

## Options

### Option A — Pause New Work & Ship Raw Repository As-Is ("Do Nothing / Minimal Release")
- **Sketch**: Freeze scope, ratify `CHARTER.md` as written, and publicly expose the repository and existing visual cone (`bearwitness.fyi/curriculum`) while keeping `COMMERCIAL.md`, raw git/JSON adaptation, and empty `0`-item `published/*.json` files unchanged until the two registered scholars eventually work through all `1,128` review decisions (or flip draft publishing back on without crosswalks). Prospective schools, parents, and builders discover the files on their own and either consume raw JSON or email the maintainer for commercial permission.
- **Appetite**: small (days of maintainer release effort; human review calendar duration remains open-ended and unbudgeted).
- **Trade-offs**: Wins near-zero engineering effort and zero change to current licensing or governance rules. Sacrifices every adoption driver surfaced in research: classroom teachers still have `0` mappings to the textbooks they actually use, non-developers still face `Node 22` and JSON editing to adapt anything, `110` single-syllabus/ordering warnings and source-locator checks remain unresolved, and `COMMERCIAL.md` continues to deter textbook publishers and EdTech builders from aligning to 3lm Atlas IDs. Carries a high risk of remaining an admired but unused `0`-adopter repository.
- **Rabbit holes**: Waiting indefinitely for all `1,128` human review decisions before publishing a single item, or handling ad-hoc email negotiations over `COMMERCIAL.md` "grey cases" (such as fee-charging weekend madrasahs) one by one.

### Option B — Adoptable v0.1 Wedge (Scoped Scholar Release, Anchor Book Crosswalks & Open ID Alignment)
- **Sketch**: Make the existing ages 6–12 English core genuinely usable and adoptable for **2 pilot institutions** (matching `GOVERNANCE.md`'s steering-group threshold) and external builders before expanding curriculum breadth. First, ratify `CHARTER.md`, resolve source-locator verification gaps and high-priority single-voice concentration (`O-05`/`S-13`), and move scholar review in focused slices (starting with an initial age band or subject set so `published/sunni.json` and `published/shia.json` ship non-empty `accepted` outcomes rather than waiting on all `1,128` decisions). Second, map topics (`standards`) to 2–3 widely used classroom curricula per tradition (such as `Safar` / `An Nasihah` / `Weekend Learning` for Sunni and `MCE Tarbiyah` / `Steps to Perfection` for Shia) and publish educator-friendly, non-developer views (browsable, filterable, printable/spreadsheet-ready scope-and-sequence and book-crosswalk tables) so a madrasah lead can see how their current books cover the map and customize what they teach without `Node 22` or git. Third, update licensing guidance to explicitly permit royalty-free alignment and ID referencing by any school, publisher, or commercial app, keeping commercial licensing strictly scoped to bulk redistribution or resale of the curated prose corpus.
- **Appetite**: medium (weeks of focused curation cleanup, anchor crosswalks, licensing clarification, and lightweight educator-ready views; human scholar review calendar pace remains an external constraint mitigated by smaller review slices).
- **Trade-offs**: Wins on every core problem goal — unblocks non-empty `published/*.json`, gives volunteer teachers Monday-morning value alongside textbooks they already own, removes the `Node 22`/JSON barrier for curriculum leads, eliminates the commercial-alignment chill blocking standard network effects, and tests real demand with 2 pilot institutions before scaling. Sacrifices immediate coverage of ages `4–5` and `13–18`, defers full production translations (`ar`, `ur`, `id`), and keeps Sunni/Shia worship scoped to `hanafi` and `sistani` initially (limiting immediate fit for Shafi'i/Maliki/Hanbali schools unless a pilot partner co-sponsors an overlay).
- **Rabbit holes**: Attempting to crosswalk all `42` studied syllabuses instead of capping at 2–3 anchor classroom series per tradition; letting educator-friendly printable/export views creep into building a full interactive SaaS syllabus editor; blocking release on 100% review of all `772` items; or copying protected textbook wording instead of referencing public grade/unit/lesson identifiers.

### Option C — Full Ecosystem Standard Suite (K–12 Expansion, Multi-Madhhab/Multilingual Overlays & Visual Adaptation Studio)
- **Sketch**: Build a comprehensive global curriculum standard and tooling platform in one push, modeled on `1EdTech OpenCASE`, `OpenSALT`, and `Kolibri Studio`. Expand curriculum coverage across ages `4–18` (Pre-K to Grade 12), complete worship overlays for all four Sunni madhhabs plus additional Shia maraji', finish full Arabic and secondary-language translations, publish external standards-interchange feeds, build a browser-based visual adaptation studio where schools drag-and-drop custom curricula without git, and recruit a named multi-institution scholarly board to pursue formal accreditation partnerships before first release.
- **Appetite**: large (many months of curation, platform engineering, and partnership work, plus a multi-thousand-decision human scholar review queue that cannot be accelerated by software).
- **Trade-offs**: Wins maximum geographic, legal-school, age-span, and language completeness up front, matching mature international standards platforms. Sacrifices speed, learning, and feasibility: multiplies the human-only scholar review bottleneck several-fold while `0` items are currently reviewed and `0` schools have validated the ages 6–12 core, creating a severe risk of multi-month burnout and an unshipped standard built on untested demand assumptions.
- **Rabbit holes**: Engineering and maintaining a multi-tenant web authoring studio for `0` verified institutional users; combinatorial review invalidation across `[traditions × legal authorities × age bands × languages]`; and premature institutional/accreditation politics before shipping a working v0.1 standard.

## Recommendation

Recommend **Option B — Adoptable v0.1 Wedge (Scoped Scholar Release, Anchor Book Crosswalks & Open ID Alignment)**.

Option B is the smallest coherent move that turns 3lm Atlas from an internal curation repo into a functioning standard candidates can actually adopt and test against `problem.md`'s success metrics:
- **Unblocks publication (`0` → live `accepted` baseline)**: Ratifies `CHARTER.md`, clears source-locator checks, and ships reviewed slices so `published/sunni.json` and `published/shia.json` are no longer empty.
- **Delivers classroom utility (`0%` → anchor crosswalk coverage)**: Connects outcomes to the coursebooks schools already teach from, solving the "abstract taxonomy vs. Monday-morning teaching" gap without authoring a competing textbook line.
- **Removes adoption & network-effect friction**: Gives non-technical educators printable/spreadsheet-ready views instead of `Node 22` + JSON edits, and opens royalty-free ID alignment so publishers, worksheet makers, and EdTech apps can tag resources with 3lm Atlas outcomes.
- **De-risks demand before scaling (`0` → `2` pilot institutions)**: Validates whether real schools and builders adopt and govern the ages 6–12 core (reaching `GOVERNANCE.md`'s 2-institution steering-group trigger) before committing to the massive scholar-review multiplication of Option C.

## Out of Scope (for the recommended option)

- Issuing religious rulings (fatwas), adjudicating contested doctrine, or blending Sunni and Shia graphs (`CHARTER.md`).
- Storing verbatim Qur'an verses or hadith text inline, or depicting sacred figures (`CHARTER.md`).
- Using AI models to review, approve, or sign off on curriculum items (`CHARTER.md`).
- Building a child-facing lesson player, learner progress storage, consent system, or AI tutor (`docs/player-note.md`).
- Writing a full lesson-plan library or commercial textbook series (`docs/lesson-authoring-note.md`).
- Expanding age bands beyond ages `6–12` (`4–5` and `13–18` deferred until post-pilot validation).
- Full production translations (`ar`, `ur`, `id`, `ms`) and full multi-madhhab worship overlays (`shafii`, `maliki`, `hanbali`) in v0.1, unless a committed pilot institution specifically co-scopes one Worship overlay.
- Crosswalking all `42` reference syllabuses (strictly capped at 2–3 high-adoption classroom series per tradition).
- Building a hosted, multi-tenant visual curriculum-editing web application.

## Assumptions to Validate

- **Sliced scholar review & publication is viable**: The maintainer and both registered reviewers (`Sunni reviewer`, `Shia reviewer`) can commit to a concrete batch cadence so an initial reviewed slice ships in weeks rather than blocking behind all `1,128` review decisions at once.
- **Open ID alignment is acceptable to the maintainer**: The maintainer agrees to revise `COMMERCIAL.md` so referencing 3lm Atlas IDs, titles, and alignment metadata in commercial books, worksheets, and apps is royalty-free (preserving commercial licensing only for bulk redistribution/resale of the curated prose dataset).
- **Anchor book crosswalks are clear of copyright barriers**: Mapping 3lm Atlas topics to public unit, grade, and lesson identifiers of 2–3 major Sunni and Shia classroom series is sufficient for teachers without reproducing proprietary textbook content.
- **Scholarly trust threshold of pilot schools**: Two target weekend madrasahs or Islamic schools will pilot the standard under either `CHARTER.md`'s role-only scholar attribution or a mutually acceptable institutional/private scholar attestation model.
- **Static/exportable views satisfy non-developer educators**: Clean web-browsable, printable, and spreadsheet-exportable curriculum and book-crosswalk views remove the `Node 22`/JSON barrier without needing a custom SaaS editor.
- **Standalone assessment boundaries are clear**: Marking or refining the `65` `selfContainedAssessment: false` topics provides enough clarity for parents and teachers using the standard alongside or independent of a specific textbook.
