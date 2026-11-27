# Pilot School & Madrasah Onboarding Guide

This guide shows school principals, weekend madrasah coordinators, curriculum committees, and homeschooling families how to evaluate, customize, and pilot 3lm Atlas without installing developer tools.

## 1. Pick your tradition packet (2 minutes, no software needed)

Open the self-contained curriculum guide for your tradition directly in any web browser (offline or online):

- **Sunni (Hanafi worship rulings)**: `published/guides/sunni.html` (Arabic right-to-left edition: `published/ar/guides/sunni.html`)
- **Twelver Shia (Ayatullah al-Sistani worship rulings)**: `published/guides/shia.html` (Arabic right-to-left edition: `published/ar/guides/shia.html`)

Inside the guide you can:

1. Filter by **Age band** (`6-7`, `8-9`, `10-12`), **Subject**, and **Review status**.
2. Filter by **Anchor textbook** (`Safar` or `An Nasihah` for Sunni; `MCE Tarbiyah` or `Al-Kisa Steps to Perfection` for Shia) to see which 3lm Atlas outcomes your current books already cover, or switch to **Uncovered gaps** to spot outcomes your current book skips.
3. Click **Print Scope & Sequence** to print a clean packet or save a PDF for a board or teacher meeting.

## 2. Customize your school's scope and sequence in a spreadsheet

Open the spreadsheet files in Microsoft Excel, Google Sheets, Apple Numbers, or LibreOffice Calc:

- `published/exports/sunni-topics.csv` or `published/exports/shia-topics.csv` (Arabic: `published/ar/exports/*-topics.csv`)
- `published/exports/sunni-outline.csv` or `published/exports/shia-outline.csv` (Arabic: `published/ar/exports/*-outline.csv`)
- `published/exports/sunni-crosswalks.csv` or `published/exports/shia-crosswalks.csv` (Arabic: `published/ar/exports/*-crosswalks.csv`)

Each `*-topics.csv` file includes three blank columns at the right edge for your curriculum lead:

- `keep_in_school`: mark `yes`, `optional`, or `skip` for your programme's teaching hours.
- `target_term_or_week`: assign your term, grade, or week number.
- `school_notes`: record the page in your school's workbook or local teaching notes.

If you drop or defer a topic, check the `hard_prerequisites` column first so a later class does not assume a skill pupils have not met yet.

## 3. Understand review and assessment badges

- **`accepted`**: reviewed and accepted by a human scholar of each tradition it belongs to. A model never reviews.
- **`partially-accepted`**: accepted by one tradition's human scholar and awaiting the other on a shared topic.
- **`draft, not yet reviewed`**: published as an explicit phased draft (`CHARTER.md` section 5) while human scholar review progresses band by band. Treat draft items as provisional and verify them with your school's scholar or lead teacher.
- **`Requires class word/surah list`** (`self_contained_assessment = false`): because 3lm Atlas never types Qur'an verses or hadith text (`CHARTER.md` section 2), checking exact recitation, supplication wording, or class vocabulary lists uses your class book alongside the prompt.

## 4. Licensing for schools and teachers

Non-profit schools, masjids, and weekend madrasahs (including programmes that charge fees to cover running costs) may use and adapt 3lm Atlas free of charge with credit (`COMMERCIAL.md`):

> 3lm Atlas · https://bearwitness.fyi · CC BY-NC-SA 4.0

If you publish an adapted version, use your own school's name (never call a fork `"3lm Atlas"`) and share published adaptations under the same licence (`TRADEMARKS.md`).

## 5. Report errors, propose changes, or join as an adopting institution

- **Open an issue** using the **Error report** or **Proposal** template in the public repository.
- **14-day response commitment**: every report receives a first maintainer answer within 14 calendar days and is logged publicly in `releases/reports.md`.
- **Child privacy & sacred-text rules**: never include any child's name or personal details in an issue, and never paste a Qur'an verse or hadith text (cite chapter and verse, or collection and number).
- **Steering group pathway (`GOVERNANCE.md`)**: once 2 adopting institutions (or 3 active outside maintainers) formally adopt 3lm Atlas, process governance transitions from the single maintainer to the multi-institution steering group. Write to `feedback@bearwitness.fyi` to register a formal school pilot.
