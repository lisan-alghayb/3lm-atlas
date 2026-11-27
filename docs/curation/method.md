# Method: adding from a syllabus

Follow these steps in order. Read [principles.md](principles.md) first; for concrete JSON templates and CLI walkthroughs (topics, links, subjects, traditions, authorities, and languages), see [docs/tutorials/README.md](../tutorials/README.md). Each step says what it protects against.

1. **Write notes in your own words.** Read the syllabus and note what is taught, at what age, and in which tradition. Keep the notes in `docs/syllabus-notes/`. That folder is in `.gitignore` and is never published. *Protects against:* copying a copyrighted syllabus.

2. **Search what exists, by meaning.** Open `data/outline.json`, `data/topics.json` and `data/dependencies.json`. Look for the same idea under other words, in other strands. In practice: list every statement of the subject (id, graph, strand, ages, summary, `drawnFrom`) and read them all. Then search the whole file for each key word and for its near words. A search on the syllabus's own words alone will miss an idea that sits in a different strand. To find statements that rest on one syllabus, run `node scripts/validate.mjs` and read the `O-05` warnings. *Protects against:* duplicates.

3. **Reuse, widen, or new.** Decide one of three, and write down why.
   - **Reuse.** The same signs would show the same thing, and the ages fit. Do not draft a new item. Add the syllabus's slug to the existing statement's `drawnFrom` (see "Adding a source to an existing statement" below).
   - **Widen.** The statement would need a change to cover this syllabus. A change to a statement is made on purpose, with a note of what changed, and the statement is reviewed again.
   - **New.** Nothing claims it. Write down the decisive difference from the closest candidates, then draft it in step 4.

   A thinner source does not support a more detailed statement. If the notes say "angels" and the statement says "the four angels and what each does", it is not a reuse. If the same idea appears at a different age, age alone does not make a new item, but a statement's ages are part of its claim: do not stretch the ages to fit. Record the age difference in the notes, and ask the maintainer if it matters. *Protects against:* a new item for every syllabus.

4. **Draft into `drafts/`.** One subject or strand at a time. Use `drafts/outline/`, `drafts/topics/` and `drafts/links/`. Get ids from `npm run new-id`. *Protects against:* half-finished work in the data, and made-up ids.

5. **Check every draft a second time, independently.** A second person or agent, who did not write the draft, compares each statement with the notes, not with the draft. *Protects against:* the drafter's own blind spots.

6. **Merge the drafts.** First `npm run merge:drafts` (a dry run, it writes nothing). Read it. Then `npm run merge:drafts -- --write`. *Protects against:* overwriting data by mistake.

7. **Validate.** `npm run validate`, `npm run check:arabic`, then `npm test`. *Protects against:* broken references, loops in what-comes-first, missing parts, empty cells, or accidental multi-word Arabic text.

8. **See it.** `npm run publish:build -- --preview` (or `npm run publish:build -- --preview --lang ar` for a secondary language) to check without changing files, or `npm run publish:build` to write `published/` and `data/manifest.json`, then look at the files in `published/` as a reader would. *Protects against:* things that pass the checks and still look wrong.

9. **Export for review.** `npm run review:export` (or `npm run review:export -- --lang ar` for a secondary language). *Protects against:* review of the wrong version, since each item carries a hash (and each translation carries both `sourceHash` and its own translation `hash`).

10. **Review in the staff portal.** A reviewer of each tradition accepts, objects or asks for changes. A model never does this.

11. **Apply the decisions.** `npm run review:apply -- <file> --dry-run`, read it, then run it without `--dry-run`. *Protects against:* applying a stale or unauthorised decision.

12. **Build the published files.** `npm run publish:build`. *Protects against:* showing an unreviewed item as accepted.

13. **Check the release.** `npm run release:check`. A person also confirms that nothing is copied from a syllabus and no verse or hadith is typed.

## Lessons from the first outline draft

These came from the independent checks of the first draft.

- **Drafters add plausible detail the notes do not show.** Words like "smoothly", "in more depth" or "say aloud" crept in. Check each word against the notes.
- **Shared statements pick up one tradition's detail.** A statement drawn from both sides can quietly use only one side's wording. Check that each tradition's notes support every part.
- **Arabic needs one syllabus, not one for each side.** In every strand of the subject Arabic, which belongs to neither tradition, a shared statement or topic must draw on at least one registered syllabus, and is flagged if all it draws on is one voice. Ages come only from syllabuses that print a year or grade. Other subjects, including the rules of Qur'an recitation and memorising under "Qur'an and Hadith", still need a syllabus used for each view.
- **A `difference` line must say what actually differs.** "Follows the other school's rulings" says nothing. Name what each side adds.
- **A thin source means a thin statement.** When the notes say little, write a short statement. Do not fill it out. Record the gap.
- **A statement must not teach for the tradition.** Write "this tradition teaches it", not the doctrine in the statement's own voice.
- Open questions go in `QUESTIONS.md` in the draft folder, for the maintainer and the reviewers.

## Adding a source to an existing statement

A draft cannot carry this edit, because `merge:drafts` skips a new item whose id is already in the data. A change to an existing item goes in an update file, and the merge applies it:

1. Write the change in `drafts/outline-updates/<unit>.json` for a statement, or `drafts/topic-updates/<unit>.json` for a topic or a link. The file is a list of `{ "id": "bo_...", "set": { "drawnFrom": [...] }, "why": "..." }` (with optional `"expectedHash"` to guard against concurrent edits, and `"archived": true` once merged so later runs do not re-apply it). Name only the fields that change. For a link, `set` may hold only `strength` and `reason`. `set` never names `id`, `reviews`, `draftSince` or `graph`. Give the full new value of a field, not a patch. For a source, that is the whole `drawnFrom` list with the slug added. Do not redraft the summary.
2. Two update files must not set the same field of the same item to different values. The merge reports that as a conflict and applies neither.
3. A second reader checks each update against the notes (step 5).
4. Run `npm run merge:drafts`. It reports each update as applied, skipped (with the reason), in conflict, or rolled back. An update is rolled back when it makes its item fail a rule it passed before. Updates are applied before new items are checked.
5. Run `npm run merge:drafts -- --write`. The merge changes the data and nothing else on the item.
6. A changed item that carries a review keeps the review, but the hash no longer matches, because the changed field is a reviewed field. The merge lists such an item as needing review again. Say so in the commit. Run `node scripts/hash.mjs <id>` to see the new hash.
7. Run `node scripts/validate.mjs` and `npm test`.

A first-round draft that a newer draft replaces is retired in `drafts/SUPERSEDED.json`, a list of `{ "id": "bo_...", "by": "bo_...", "why": "..." }`. The merge ignores a draft listed there and drops it from `drafts/HELD.json` when it writes.

## Drafting and checking a History or Hadith topic

A History or Hadith topic differs from the rest because it asserts something about the past, so it carries claims, and each claim is checked against a place in a registered work (`data/works.json`). The steps above still apply; these are added.

1. **The candidate comes from the syllabus notes.** Note what each syllabus teaches about the event, person or hadith, and at what age. The candidate is what is taught, not what is known: nothing is added from general knowledge.
2. **A claim comes only from a place that was read.** The drafter opens the place in the work itself or in a published edition of it, and writes a claim of one or two sentences that says only what that place says, with the work, the locator and a grade (`firm`, `narrated`, `varies`, `context`). A place that was only carried from another file, or that could not be opened, is not cited as read; it goes on the held list with the reason.
3. **Everything the topic says about the past is covered by a claim.** The description, the signs and the assessment question may state nothing about the past that no claim carries. A detail that only one work gives stays out of a shared topic, or is moved to that tradition's own topic. A saying is not restated: the claim names what it is about.
4. **A base topic needs support from both sides.** It cites the Qur'an, or it carries a claim from a Sunni work and a claim from a Shia work, and the two say the same thing at the points the topic states (rule C-02). A tradition's topic may cite only shared works and that tradition's works. Where the accounts differ, state only what both hold, grade it `varies`, and give the lowest figure as "at least".
5. **A Hadith topic names a theme.** Where the syllabus names the hadith, cite it; where it names only the theme and the collection, cite a hadith on the theme and say in the claim that the class book's own is not identified. A theme taught by one publisher only is held, not drafted.
6. **The checker opens every place.** A second agent, who did not draft, opens each cited place in the work and compares it with the claim, not with the draft. It corrects a claim that says more than the place (a number, a name, a verb), cuts one it cannot confirm, and cuts a topic left with no claim or no real signs. It records every place it could not open.
7. **Reads of The Message and al-Irshad through a page reader are marked.** A reader that returns a summary confirms a chapter, not a sentence. Say so in the check report, and ask the reviewer of that tradition to look at each such claim.
8. **Sensitive matters stay out.** Nothing on the appearance of a sacred person; nothing on washing or burying the dead; no verse or saying typed.

## What a trial showed (2026-11-21)

One short section of a second syllabus (Kenya, grades 1 to 3 and 6, Beliefs) was taken through steps 1 to 4 on paper. Nothing was merged.

- Step 3 had no way to add a source to a statement that already exists. The merge script ignores existing ids. The section above now says how, and that it sends the statement back to review.
- "Search by meaning" had no practical form. Listing every statement of the subject and reading them was what worked.
- The same idea at a different age (angels and books at about ages 6 to 8, against a statement for 10 to 12) was not covered. The rule is now: do not stretch the ages, record the difference.
- A source that is thinner than a statement does not support it. This is now said in step 3.
- Notes that give grades, not ages, put one grade across two of our bands. The age is a guess, so say so in the notes. The method still has no rule for which band to use.
- Nothing yet says which strand a new statement goes in when none fits. The trial used the placeholder strand "What each tradition adds to these" (since renamed "Distinctive creed and pillars") and marked it as a guess.

## How links are drafted and checked (added 2026-11-22)

Links are drafted in their own pass, after the topics exist, one subject at a time.

1. **Each topic is linked as the later one.** A drafter owns a subject's topics as the later end of a link and looks across every topic in every subject for what each stands on. No two drafters can write the same link. *Protects against:* the same pair pointing two ways.
2. **The test.** "If a child had not learned the first, what would go wrong, or be harder, when learning the second?" The answer must follow from the two topics' own words. A shared age, strand or theme is not an answer. Nor is the order of a syllabus, or one event coming before another. *Protects against:* forced links.
3. **The reason says nothing new.** It is one plain sentence on what the first gives the second. It leans only on the two topics' name, description, signs and claims. It adds no event, cause, belief or ruling, names no tradition, and describes no person who carries an honorific. Where a link is sound and its reason says too much, the reason is reworded as a learning order. *Protects against:* history or doctrine entering through a link.
4. **Needed or helps.** "Needed" only where the second cannot be done without the first; otherwise "helps". A ruling counts only where the topic's own text states it.
5. **Ages and graphs.** The first is not taught later than the second. A shared topic stands only on shared topics; a tradition's topic on shared topics or its own. Never across the two traditions.
6. **A hadith on a theme stands on the habit it speaks of**, and only where both topics name the theme.
7. **A second agent checks every link** against both topics and cuts or rewords. In the first pass it cut about a quarter. A mechanical check then looks for repeats, opposite pairs and loops across all subjects.
8. **A topic may stay unlinked.** A true starting point, a story complete in itself and a separate memorising target are left alone, with a line saying why.
