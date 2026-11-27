# Note on a lesson player

**None of this is built. Nothing here is decided.** This note only records what a player would need from the graph, and what must be answered first.

## What a player would do

A child works through short lessons. Each lesson is tied to one or a few topics in the graph. A parent or teacher can see which topics a lesson covers.

## What it needs from the graph

- **Stable topic ids**, so a lesson keeps pointing at the same claim.
- **The published file for the family's tradition**: `published/sunni.json` or `published/shia.json`. Each is complete by itself.
- **Each item's status.** Nothing unreviewed may be taught as accepted. An item marked `"draft, not yet reviewed"` or `"partially-accepted"` (with `awaitingReviewFrom`) must be shown as such, or left out.
- **Assessment and practice flags.** `selfContainedAssessment: false` warns that an assessment question leans on an external syllabus book list, and `applicability` distinguishes universal, recommended, and conditional practices.
- **The links**, to choose what comes next.
- **The claims and their sources**, so a lesson can show where something comes from.

## Questions to answer before one is built

1. **An AI tutor.** Should one be used at all, and if so, how?
   - What may it say about rulings, and about where the traditions differ?
   - Published religious rulings advise against relying on AI for rulings. These need to be read and followed.
   - Language models make known errors on hadith, such as wrong wording, wrong numbers and invented sources. How would this be prevented?
2. **Consent and age.** Who gives consent for a child aged 6 to 12? How is the age of a user known?
3. **The legal entity.** Who runs the player, and who is responsible for it?
4. **What is kept about a child.** If anything is kept at all, what, where, for how long, and who can see it? The graph itself holds nothing about a child.

Until these are answered, there should be no player design.
