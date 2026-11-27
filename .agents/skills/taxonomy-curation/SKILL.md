---
name: taxonomy-curation
description: Use when drafting or checking outline statements, topics and links for 3lm Atlas from syllabus notes; not for writing lessons and not for reviewing.
---

# Taxonomy curation

Read [the principles](../../../docs/curation/principles.md), [the method](../../../docs/curation/method.md), and [the tutorials](../../../docs/tutorials/README.md) first. They are not repeated here.

## Never

- Never invent a topic id, a statement id or a link id. Get them from `npm run new-id`.
- Never invent a source, a citation, a verse or a hadith. Never type a verse or a hadith. Refer to one by chapter and verse, or by collection and number, only if the notes give it.
- Never write a reviewer's name. Never mark anything as reviewed.
- When the notes do not show something, leave it out and record a gap.

## Establish the task

State the subject, the strand, the graph (shared, Sunni or Shia), the ages (6 to 7, 8 to 9, 10 to 12) and which notes files you were given. If any is missing, ask.

## Work only from the notes

The notes are in `docs/syllabus-notes/`. Use nothing else. Do not fill in from general knowledge, even when you are sure. Do not copy wording from a syllabus. Write in your own words.

## Placement

Search the existing data by meaning before you write. Reuse an item when the same evidence shows the same thing. Put it in the shared base only when it holds for both traditions (use `agesByTradition` when shared mastery is taught in different age bands). If the claim differs, write each tradition's version in its own graph, pair the topics with symmetric `counterparts`, and make the `difference` line say what actually differs. A tradition alone does not make a new topic.

Every drafted topic must include non-empty `drawnFrom`, at least two `evidence` items, a non-empty `assessmentPrompt`, `selfContainedAssessment` (`false` when checking mastery requires a specific textbook list), `authority` (the tradition's school on Worship items, such as `"hanafi"` or `"sistani"`, else `null`), and `counterparts` (`[]` when unpaired). When a topic is intentionally left with no prerequisites, set `unlinkedReason`.

## Writing rules

- Plain English, short sentences, no em dashes.
- A statement names what is taught. It does not assert a fact or give a ruling.
- Write "this tradition teaches it", not the doctrine in the statement's voice.
- A thin source means a thin statement.
- Honorifics: "Prophet Muhammad ﷺ", "Imam Ali (as)", "Sayeda Fatima al-Zahra (as)".
- A link needs a learning reason. Syllabus order is not one.

## Where to write

Only into `drafts/`: `drafts/outline/`, `drafts/topics/`, `drafts/links/`. One subject or strand at a time. Do not edit `data/` or `published/`.

## Self-check

Before you hand over, compare each statement with the notes, word by word. Remove any detail the notes do not show. Check that a shared statement is supported by both traditions' notes. Run `npm run validate` if the drafts have been merged.

## Report

Say what you drafted, what you reused, what you left out and why, and every gap and open question. State what was checked and what was not. Never say an item is accepted or reviewed.
