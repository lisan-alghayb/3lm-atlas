# Idea Intake: Next Steps Toward an Islamic Knowledge Curriculum Standard

- **Slug**: curriculum-standard-roadmap
- **Created**: 2026-11-24
- **Source**: pasted text + repository root (`.`: `README.md`, `CHARTER.md`, `GOVERNANCE.md`, `data/manifest.json`, `data/traditions.json`, `data/languages.json`, `data/reviewers.json`)
- **Type**: exploration

## Idea (as captured)

> "review the vision/goals of this repo... its to become a cirriculum standard for islamic knowledge, research what are our next steps to do that or to move in that direction atleast"

### Repository Pointer Snapshot (as recorded in repo today)

- **Stated vision (`README.md`)**: *"An open curriculum standard for Islamic education, not one school's syllabus. Any school, madrasah or family should be able to take the map and shape it to how they teach."*
- **Charter & governance (`CHARTER.md`, `GOVERNANCE.md`)**:
  - `CHARTER.md` is currently marked *"Draft, not yet approved by the maintainer"* (dated `2026-11-20`) and establishes rules on registered sources/grades, reverence (no inline Qur'an/hadith text, no sacred figures depicted, required honorifics), dual traditions (`sunni` and `shia`) on a shared base without blending, human-only scholar review, English-first authoring, and licensing.
  - `GOVERNANCE.md` (first draft dated `2026-11-22`) places process authority with the maintainer until a steering group forms at *"3 or more active outside maintainers, or 2 adopting institutions"*.
- **Current curriculum data (`data/manifest.json`, `data/traditions.json`, `data/languages.json`, `data/reviewers.json`)**:
  - 6 shared subjects (Arabic, History, Qur'an and Hadith, Beliefs, Worship and Rulings, Character) across 3 age bands covering ages 6–12.
  - 195 outline statements, 328 topics, 249 prerequisite dependencies, 24 works, and 42 source references in `data/`.
  - 2 traditions (`sunni` defaulting to `hanafi` with `shafii`, `maliki`, and `hanbali` registered; `shia` defaulting to `sistani`) and 2 role-recorded reviewers (`Sunni reviewer`, `Shia reviewer`), while `published/sunni.json` and `published/shia.json` currently contain 0 published statements/topics/dependencies.
  - 2 registered languages: `en` (`publish: true`) and `ar` (`publish: false`, partial overlay in `data/translations/ar.json`).
  - Licensing splits data/text under CC BY-NC-SA 4.0 (with `COMMERCIAL.md` for commercial use) and scripts/schemas under Apache 2.0.

## Restated

Review the repository's stated vision and current foundation as an open curriculum map for Islamic education, and research what concrete next steps are needed to establish or advance 3lm Atlas toward becoming a widely usable curriculum standard for Islamic knowledge.

## Origin & Context

- **Raised by**: Repository user / maintainer during interactive CLI session (`[NEEDS CLARIFICATION: whether external collaborators, scholar reviewers, or prospective adopting institutions also requested this review]`)
- **Trigger**: Desire to determine what comes next to move the repository toward its stated goal of becoming a curriculum standard for Islamic knowledge (`[NEEDS CLARIFICATION: whether tied to a specific release target, institutional conversation, or roadmap reset]`)

## First-Glance Unknowns

- [NEEDS CLARIFICATION: What concrete criteria define "becoming a curriculum standard" for the next horizon — e.g., adoption by a target number of schools/madrasahs (`GOVERNANCE.md` cites 2 adopting institutions for a steering group), scholar-reviewed v1 publication (`published/*.json`), interoperability with third-party curriculum/EdTech tools, or alignment with existing Islamic school associations/accreditors?]
- [NEEDS CLARIFICATION: What is the intended scope of "Islamic knowledge" for the standard — remaining focused on children's education (currently ages 6–12, or expanding across K–12 / ages 4–18), or extending into adult and advanced foundational studies?]
- [NEEDS CLARIFICATION: Which adopter segment is the primary wedge — full-time Islamic schools, weekend/evening madrasahs, homeschooling parents, or digital learning product builders?]
- [NEEDS CLARIFICATION: What breadth of traditions, legal authorities (e.g., publishing Shafi'i, Maliki, Hanbali, or additional Shia maraji' overlays), and languages is needed before outside institutions consider it a viable shared standard?]
- [NEEDS CLARIFICATION: What currently blocks moving drafted items in `data/` (195 statements, 328 topics) through scholar review into non-empty `published/sunni.json` and `published/shia.json`, and ratifying the draft `CHARTER.md`?]
- [NEEDS CLARIFICATION: How does the non-commercial CC BY-NC-SA 4.0 licence (with separate commercial licensing) affect adoption as an open standard across schools, publishers, and software tools?]
- [NEEDS CLARIFICATION: How do schools and teachers adapt, consume, or adopt the standard in practice beyond editing raw JSON files in a git fork?]
