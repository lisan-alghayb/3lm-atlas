# 3lm Atlas  
## The Open Islamic Curriculum Standard (Ages 6 to 12)

**[العربية ←](README.ar.md)**

An open curriculum map and alignment standard for Islamic schools, weekend madaris, homeschools, and education builders. *3lm* is pronounced "ilm" (عِلم), meaning knowledge.

3lm Atlas maps what children learn from age 6 to age 12 across six core subjects, with explicit prerequisite links between topics. Teachers and parents use it to see what to teach next and check mastery in plain English. Schools use it to benchmark their syllabus against international peers. Developers read it as clean, versioned JSON. It records what each tradition teaches and never issues religious rulings.

[![3lm Atlas: the cone of what a child learns, from age 6 at the tip to age 12 at the rim, rotating; a star is chosen and its card opens](docs/images/preview.gif)](https://bearwitness.fyi/curriculum)

Explore it visually → [bearwitness.fyi/curriculum](https://bearwitness.fyi/curriculum)

## Grounded in global practice, ready to adopt today

- **54 syllabuses across more than a dozen countries.** Built from real scope-and-sequence data across **8 national ministry standards** (Nigeria, UAE, Malaysia, Indonesia, Pakistan, Kenya, and Australia) alongside leading Sunni and Twelver Shia school networks and publishers in the UK, North America, South Africa, Singapore, India, and New Zealand.
- **Classroom textbook crosswalks included.** Over 80% of non-language topics map directly to widely taught classroom series: **Safar Publications** and **An Nasihah** on the Sunni view, and **World Federation MCE Tarbiyah** and **Al-Kisa Steps to Perfection** on the Twelver Shia view.
- **No developer tools required for schools.** Open self-contained printable guides (`published/guides/*.html`) in any browser or load scope-and-sequence and crosswalk packs (`published/exports/*.csv`) straight into Excel or Google Sheets. Follow the 15-minute [Pilot School & Madrasah Onboarding Guide](docs/pilot-onboarding.md).
- **Verified classical citations, zero sacred text.** Every History and Hadith claim cites a classical work and locator (`data/works.json`) with an explicit reliability grade, without typing Qur'an verses or hadith text into the data.
- **Free for schools, open IDs for publishers.** Non-profit schools, masjids, and families adopt and print it for free. Commercial textbook publishers and apps may reference 3lm Atlas topic IDs and crosswalk metadata royalty-free (see [COMMERCIAL.md](COMMERCIAL.md)).

## Built to be adapted

- **Traditions and legal authorities.** Registered traditions live in `data/traditions.json` with stable machine IDs (`sunni`, `shia`), full academic labels (`Sunni (Ahl al-Sunnah wa-l-Jama'ah)` and `Twelver Shia (Ithna 'Ashari)`), and per-tradition legal `authorities` (`defaultAuthority` plus optional `publishedAuthorities` such as `shafii`, emitting `published/<tradition>-<authority>.json` while sharing all non-fiqh subjects). Any tradition or authority overlay can also adapt an individual shared item non-destructively via `replaces` (with automatic prerequisite link rewiring), and subjects or strands in `data/subjects.json` can optionally scope `traditions` when a subject belongs to specific traditions only.
- **Multilingual overlays.** Canonical items are authored once in English (`data/*.json`), while registered languages live in `data/languages.json` with ID-keyed translation overlays in `data/translations/<lang>.json` (such as `ar`). Each translation tracks `sourceHash` against the English item, carries its own per-tradition scholar review, and falls back cleanly with `untranslated: true` on items not yet translated so prerequisite links stay whole.
- **Languages and subjects.** Subjects and their strands are data, in `data/subjects.json` (each with a permanent `slug` so display names can be renamed or localized safely). A school can drop a subject, reduce it, or add its own. For example, a school in Pakistan could teach less Arabic and add Urdu in its place, and keep the rest of the map.
- **Its own order.** The links between topics are data too. A school can follow its own sequence.

Today you can adopt or adapt it without developer tools using the printable curriculum guides (`published/guides/`), spreadsheet-ready exports (`published/exports/`), and classroom textbook crosswalks (`published/*-crosswalks.json`) explained in the [Pilot School & Madrasah Onboarding Guide](docs/pilot-onboarding.md), or edit the data files directly in your own copy. If you publish your version, share it under the same licence (see [Licences](#licences)), and tell us: good changes can come back into the base.


## The six base subjects

1. Arabic
2. History
3. Qur'an and Hadith
4. Beliefs
5. Worship and Rulings
6. Character

Every tradition shares these six subjects.

## Current Ages Supported: 6 to 12

The ages are in three bands: 6 to 7, 8 to 9, and 10 to 12.

## One shared base, two graphs

There is a shared base: what both traditions teach. On top of it sit two graphs, one Sunni and one Shia. Each graph holds the shared base plus that tradition's own items.

There is no single merged account. Where the traditions differ, each graph says what its own tradition teaches, and nothing is silently picked or blended.

Worship strands in a tradition's graph name the authority they follow. Today this is the Hanafi school for the Sunni graph, and the rulings of Ayatullah Sistani for the Shia graph.

## What the status words mean

- `accepted`: reviewed and accepted by a reviewer of each tradition it belongs to.
- `partially-accepted`: accepted by at least one tradition's reviewer, with `awaitingReviewFrom` listing the traditions that have not yet reviewed it.
- `draft, not yet reviewed`: no reviewer has looked at it yet. It is published as a draft and says so on every item.

Reviewers are scholars of each tradition. They are recorded by role. How review works is in [GOVERNANCE.md](GOVERNANCE.md).

## How to read the files

- `published/sunni.json` and `published/shia.json`: the complete Sunni and Twelver Shia JSON graphs (with complete Modern Standard Arabic editions at `published/ar/sunni.json` and `published/ar/shia.json`).
- `published/sunni-crosswalks.json` and `published/shia-crosswalks.json`: classroom textbook crosswalks and coverage-gap summaries (`Safar` and `An Nasihah` for Sunni; `MCE Tarbiyah` and `Al-Kisa Steps to Perfection` for Twelver Shia).
- `published/guides/sunni.html` and `published/guides/shia.html`: self-contained offline printable guides with built-in filtering for teachers, boards, and parents (with right-to-left Arabic guides at `published/ar/guides/sunni.html` and `published/ar/guides/shia.html`).
- `published/exports/*.csv` (and `published/ar/exports/*.csv`): spreadsheet-ready scope-and-sequence and crosswalk tables in English and Arabic for Microsoft Excel, Google Sheets, Numbers, and LibreOffice.

Each tradition's files are complete by themselves. For a step-by-step school evaluation walkthrough, read [docs/pilot-onboarding.md](docs/pilot-onboarding.md).

## Run the checks

You need Node 22. There is nothing to install.

```
npm run validate
npm test
```

## How to credit

When you use 3lm Atlas, write this line where people will see it:

> 3lm Atlas · https://bearwitness.fyi · CC BY-NC-SA 4.0

On a printed sheet, the short web address is enough. In an app or on a website, put it on an about or credits page with a link.

## Licences

| What | Licence |
|---|---|
| The data, documents and text | [CC BY-NC-SA 4.0](LICENSE) |
| The scripts and schemas | [Apache 2.0](LICENSE-CODE), except the files [NOTICE](NOTICE) lists under [CC BY-SA 4.0](LICENSE-CONTENT) |

It is free for non-commercial use: parents, masjids, schools and teachers who teach from it. Selling something built on it, or using it in an app or a paid product, needs a commercial licence. See [COMMERCIAL.md](COMMERCIAL.md).

The name and logo are not covered by these licences. See [TRADEMARKS.md](TRADEMARKS.md).

## Contributing

Corrections and additions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the step-by-step [Tutorials](docs/tutorials/README.md) (for adding topics, links, subjects, traditions, authorities, or languages). Contributors sign a [contributor agreement](CLA.md) and follow the [code of conduct](CODE_OF_CONDUCT.md). To report a problem privately, see [SECURITY.md](SECURITY.md).
