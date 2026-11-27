# Curation principles

These principles guide anyone, person or agent, who adds to this graph. The working steps are in [method.md](method.md). The repository's rules are in [CHARTER.md](../../CHARTER.md).

## One assessable claim per topic

A topic is one thing a child can do or explain, with at least two signs (`evidence`) that it has been reached and a plain question (`assessmentPrompt`) a parent or teacher can use to check it. The description, the signs and the question must agree about what "reached" means. When checking mastery still depends on a named textbook's word list rather than the topic text alone, set `selfContainedAssessment` to `false`.

Do not make two topics where the same evidence would show the same thing. Reuse a topic when the same evidence shows mastery, even if a different syllabus words it differently. A tradition alone does not make a new topic. Neither does an age, a country, a book or a different word for the same idea. When a shared topic is taught at different ages across traditions, keep the outer envelope on `ageRangeStart` and `ageRangeEnd` and record each tradition's band in `agesByTradition`; the publisher projects each tradition's band onto its view.

Make a separate topic only when success on one would not show success on the other. Before you add a topic, search what exists, read the closest candidates, and write down the decisive difference. Do not split a progression into many near copies.

## Links need a learning reason

A link says one topic must come before another, or only helps. Give the reason a child needs the first to learn the second, and say whether it is needed or only helpful. The order of a syllabus is not a reason. Neither is sharing an age or a theme. Where no real order exists, leave the topic without a link and record why in `unlinkedReason` when it is a deliberate entry point or standalone story. A link is reviewed like any other item.

## Stable ids

An id stays with its claim. Get new ids from `npm run new-id`. Never make one up. If a claim is widened, narrowed, split or merged, do it on purpose and write down what changed and which links it touches. A retired id is never used again.

## The shared base and the two graphs

There is a shared base, a Sunni graph and a Shia graph. Each graph holds the base plus its own items.

- **Same evidence in both traditions: shared.** If a reviewer of each tradition would accept the same signs as showing the child has reached it, it goes in the base once.
- **The claim itself differs: each tradition's graph.** Write each version in its own graph, link paired tradition topics with symmetric `counterparts`, and write down what differs. Where one tradition or legal authority needs to adapt a single shared `base` item without ejecting it for every other tradition, set `replaces` on the overlay item; the publisher substitutes it in that view and rewires prerequisite links automatically. A `difference` line must say what actually differs, not only that the traditions are different.
- Being taught in both traditions does not by itself make something shared. Check that the claim is the same.
- If either reviewer objects that a shared item is not taught alike, it leaves the base.
- Worship strands in a tradition's graph name the authority they follow (`hanafi` on the Sunni view and `sistani` on the Shia view). Optional or conditional practices (such as voluntary fasts or adult-conditional obligations) set `applicability`.
- **Arabic is neutral.** The maintainer decided on 2026-11-22 that Arabic belongs to neither tradition. A shared item in any strand of the subject Arabic needs at least one syllabus, not one for each tradition, and is flagged if it rests on one voice only. Ages come only from syllabuses that print a year or grade. Each reviewer still accepts or rejects every item for their view. The rules of Qur'an recitation and memorising sit under "Qur'an and Hadith" and keep the both-sides rule.

Never silently pick one tradition's version, and never blend the two.

## Claims, sources and review

- Every statement and every topic records the syllabuses it was drawn from (`drawnFrom`, at least one). A claim of fact names a registered work and the place in it (`refs`), and carries a grade. An outline statement only names what is taught and asserts no historical fact of its own.
- Nothing comes from general knowledge. If the notes do not show it, leave it out and record a gap. A thin source means a thin statement.
- No verse and no hadith is typed. Refer to them by chapter and verse, or by collection and number.
- The graph issues no ruling and does not say which tradition is right.
- Honorifics follow the charter: "Prophet Muhammad ﷺ", "Imam Ali (as)", "Sayeda Fatima al-Zahra (as)".
- Review is by a person of each tradition, never a model. Do not write a reviewer's name into the data, and do not mark anything as reviewed.

## Scope

Ages 6 to 12, in three bands. Syllabuses are copyrighted: work from your own notes, in your own words, and copy no passage.
