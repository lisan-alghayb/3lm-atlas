# Problem Definition: Bridging 3lm Atlas from Internal Prototype to Adoptable Islamic Curriculum Standard

- **Slug**: curriculum-standard-roadmap
- **Created**: 2026-11-24
- **Inputs used**: intake.md | research.md

## Problem Statement

Islamic schools, weekend madrasahs, homeschooling families, and educational resource creators lack a trusted, published, and practically adoptable shared curriculum standard for children's Islamic knowledge — forcing institutions and builders to either lock into proprietary textbook tables of contents or reinvent inconsistent, unlinked grade lists in isolation. Although 3lm Atlas has curated 772 curriculum items across 42 syllabuses, zero items are currently published, zero classroom-resource crosswalks exist, and unresolved review-throughput, trust, technical-usability, and commercial-alignment barriers prevent any outside institution, publisher, or developer from adopting it today.

## Affected Users & Stakeholders

- **Users**: **Weekend madrasah and full-time Islamic school educators / curriculum leads** — Currently rely on proprietary/login-gated textbook progressions (`Safar`, `An Nasihah`, `MCE Tarbiyah`, `Weekend Learning`) or ad-hoc local syllabus sheets (`26 of 42` studied syllabuses omit explicit tradition labels, ages, or prerequisite order), and cannot adopt 3lm Atlas today because `published/*.json` are empty, classroom book mappings are absent (`0/328`), and adaptation requires `Node 22` and raw JSON editing (`README.md`, `SOURCES.md`, `research.md`).
- **Users**: **Homeschooling parents** — Seek clear age-appropriate progressions and observable mastery checks ("what to teach next") across ages 6–12 (`README.md`, `COMMERCIAL.md`), but currently have `0` published items to read and `19.8%` (`65/328`) of drafted topics still rely on external book lists to check mastery (`research.md`).
- **Users**: **Independent curriculum authors and Islamic EdTech builders** — Repeatedly create isolated, incompatible topic lists (`Liban-Ahmed/Sidrat`, `jafarmanx/madrasah-lite`, `ilmnafi-org`) for lack of shared learning-outcome identifiers, yet face empty published outputs and commercial-licensing restrictions (`CC BY-NC-SA 4.0` + `COMMERCIAL.md`) when evaluating 3lm Atlas (`research.md`).
- **Stakeholders**: **Project Maintainer** — Holds sole process, charter-ratification (`CHARTER.md`), and commercial-licensing (`COMMERCIAL.md`) decision authority until a multi-party steering group forms (`GOVERNANCE.md`).
- **Stakeholders**: **Tradition Scholar Reviewers (`Sunni reviewer`, `Shia reviewer`)** — Gate all content publication under human-only review rules (`CHARTER.md` §5); currently hold a backlog of `1,128` required review decisions (`566` Sunni + `562` Shia across `772` items) plus source-locator verification checks (`SOURCES.md`, `research.md`).
- **Stakeholders**: **Prospective Adopting Institutions & School Networks (e.g., madrasah boards, networks such as WISER)** — Decide whether to trust and adopt the standard (`GOVERNANCE.md` sets `2` adopting institutions or `3` outside maintainers to form a steering group), weighing scholarly credibility, doctrinal fidelity, and legal-school fit (`Hanafi` vs `Shafi'i`/`Maliki`/`Hanbali`, `Sistani`) (`GOVERNANCE.md`, `research.md`). `[NEEDS CLARIFICATION: Which specific pilot institutions or school associations are prioritized for initial engagement?]`
- **Stakeholders**: **Islamic Textbook & Curriculum Publishers** — Control the coursebooks already used in classrooms (`Safar`, `An Nasihah`, `World Federation MCE`, `Al-Kisa`, `Weekend Learning`); determine whether external curriculum alignment is welcomed or avoided due to `COMMERCIAL.md` restrictions (`COMMERCIAL.md`, `SOURCES.md`).

## Goals

- **Deliver a ratified, scholar-verified baseline standard**: Make a non-empty, human-reviewed v1 curriculum map publicly consumable for both registered traditions (`sunni` and `shia`) under an approved charter.
- **Bridge the standard to existing classroom teaching**: Enable teachers and schools to see how 3lm Atlas outcomes correspond to widely used syllabuses/coursebooks and check mastery cleanly.
- **Remove technical barriers to school-level adaptation**: Allow non-programmer educators, madrasahs, and parents to browse, subset, and adapt subject weightings, sequences, or legal-authority choices without developer workflows.
- **Establish institutional and scholarly credibility**: Provide sufficient governance maturity, source-locator accuracy, corpus breadth across traditions, and reviewer trust signals for real schools and boards to rely on the standard.
- **Enable ecosystem-wide outcome alignment**: Allow educators, content creators, and learning tools to reference stable 3lm Atlas outcomes cleanly enough for shared adoption effects to emerge (`[NEEDS CLARIFICATION: subject to maintainer boundaries on commercial alignment]`).
- **Prove real-world institutional adoption**: Transition from stated vision to observed external adoption by onboarding initial pilot schools/institutions toward `GOVERNANCE.md`'s steering-group threshold.

## Non-Goals

- **Issuing religious rulings or blending traditions**: Never deciding contested doctrine, issuing fatwas, or merging Sunni and Shia teachings into a single blended graph (`CHARTER.md` §1, §4, §6; `GOVERNANCE.md`).
- **Inlining sacred texts or depicting sacred persons**: Never storing verbatim Qur'an verses or hadith text or depicting sacred figures (`CHARTER.md` §2).
- **Automating scholarly sign-off with AI**: Never permitting models to act as reviewers or publish unreviewed items as `accepted` (`CHARTER.md` §5, `scripts/publish.mjs`).
- **Building a child-facing lesson player or AI tutor**: Learner accounts, child data storage, consent workflows, and AI tutoring remain out of scope until foundational religious, legal-entity, and child-privacy questions are answered (`docs/player-note.md`, `CONTRIBUTING.md`).
- **Becoming a mandatory uniform syllabus or textbook vendor**: 3lm Atlas defines adaptable learning outcomes and prerequisites, not a rigid weekly school timetable or commercial textbook line (`README.md`, `docs/lesson-authoring-note.md`).
- **Unbounded scope expansion ahead of baseline adoption**: Expanding simultaneously into all ages (`4–18`), all legal schools, and many languages before proving adoption on a focused v1 core (`[NEEDS CLARIFICATION: confirm exact v1 scope boundary]`).

## Success Metrics

- **Published scholar-accepted baseline**: Count and share of outline statements, topics, and prerequisite links published as `accepted` in `published/sunni.json` and `published/shia.json` (baseline: `0 / 195` statements, `0 / 328` topics, `0 / 249` links; `0 / 1,128` review decisions completed; target: `[NEEDS CLARIFICATION: minimum viable v1 release threshold]`).
- **Charter & public release milestone**: Ratified `CHARTER.md` and public versioned release (`>= 0.1.0` or `1.0.0`) with verified source locators (baseline: unapproved draft charter; version `0.0.0` in private repo; `0` public releases).
- **Classroom crosswalk coverage**: Percentage of published topics mapped via `standards` to at least one widely used syllabus or coursebook per tradition (baseline: `0 / 328` topics, `0%`).
- **Corpus balance & assessment standalone readiness**: Reduction in single-syllabus concentration warnings (`O-05` and `S-13`) and explicit resolution/reduction of non-self-contained assessments where standalone use is expected (baseline: `110` validator warnings — `45` `O-05`, `59` `S-13`, `6` `L-06`; `65 / 328` or `19.8%` `selfContainedAssessment: false`).
- **Observed institutional adoption**: Count of external schools, madrasahs, or educational organizations actively piloting or adopting 3lm Atlas (baseline: `0` adopting institutions and `0` outside maintainers vs. `GOVERNANCE.md` steering-group threshold of `2` adopting institutions or `3` outside maintainers).
- **External ecosystem engagement**: Count of third-party educational resources/tools aligning to `bt_...` / `bo_...` IDs, plus external issue proposals/error reports recorded in `releases/reports.md` with first response within 14 days (baseline: `0` aligned external resources; `0` reports in `releases/reports.md`).

## Cost of Inaction

If nothing changes, 3lm Atlas remains an unpublished internal prototype (`0` items in `published/sunni.json` and `published/shia.json`, unapproved `CHARTER.md`, `1,128` unreviewed decisions) usable only by developers comfortable with `Node 22` and raw JSON files under a restrictive commercial alignment policy (`COMMERCIAL.md`). Schools, weekend madrasahs, parents, and independent builders will continue reinventing incompatible topic lists or staying locked inside closed publisher syllabuses, no adopting institutions or outside maintainers will join to form the `GOVERNANCE.md` steering group, and the curation work across 42 syllabuses and 772 items will achieve zero real-world educational impact.

## Open Questions

- [NEEDS CLARIFICATION: What primary definition of "curriculum standard" governs the next milestone — (a) direct curriculum planning by schools/madrasahs, (b) an interoperability ID backbone aligned to by publishers and EdTech tools, or (c) endorsement by Islamic school networks/accreditors (such as WISER)?]
- [NEEDS CLARIFICATION: Which single adopter segment is the primary wedge for onboarding the first 2 adopting institutions — weekend/evening madrasahs, full-time Islamic schools, homeschooling families, or digital learning builders?]
- [NEEDS CLARIFICATION: Is the maintainer willing to allow royalty-free commercial alignment/referencing of 3lm Atlas IDs and crosswalk metadata (while keeping curated prose/data protected or separately licensed), or is `COMMERCIAL.md` fixed as written?]
- [NEEDS CLARIFICATION: What is the realistic review cadence of the Sunni and Shia scholar reviewers (`data/reviewers.json`), and can initial publication proceed in scoped slices (e.g., by age band, subject, or explicit draft-status release) rather than blocking on all `1,128` review decisions at once?]
- [NEEDS CLARIFICATION: Will prospective adopting schools accept anonymous role-only scholar review (`"Sunni reviewer"`, `"Shia reviewer"` per `CHARTER.md` §5), or is named scholarly or institutional attestation required to earn school-board trust?]
- [NEEDS CLARIFICATION: Is v1 strictly bounded to ages 6–12 in English (`hanafi` + `sistani` defaults), or does the target pilot segment require at least one additional legal authority (e.g., `shafii`), age band (`4–5` or `13–18`), or language (`ar`) up front?]
- [NEEDS CLARIFICATION: What minimum non-developer viewing, selection, or adaptation experience do target educators need so that `Node 22` + raw JSON editing is no longer a barrier to adoption?]
