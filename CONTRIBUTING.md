# Contributing

You do not need to be a programmer to help. If you are a teacher, a school coordinator, a parent or a scholar, read the [Pilot School & Madrasah Onboarding Guide](docs/pilot-onboarding.md) to browse the printable curriculum guides (`published/guides/`) and spreadsheet packs (`published/exports/`). If you see something wrong in a topic or a textbook crosswalk, or something missing, please tell us.

## Report an error or propose a change

Open an issue in this repository and pick a template:

- **Error report**: something here is wrong.
- **Proposal**: something should be added or changed.

Please include:

1. **The item's id.** It looks like `bo_...`, `bt_...` or `bl_...`. If the item is new, say "none, this is new".
2. **Which tradition**: Sunni, Shia, or shared.
3. **What is wrong**, or what you propose, in plain words.
4. **A source**: the work and the place in it. Please do not paste a verse or a hadith. Give the chapter and verse, or the collection and number.

## What happens next

- You get a first answer within 14 days.
- A change to content is published only after a reviewer of that tradition accepts it. A model never reviews.
- A shared item needs a reviewer of each tradition. If either one objects, the item leaves the shared base and is handled in each tradition's graph.
- Your report goes through the same review as any other change.
- If the change is accepted and released, you are credited in the release notes. If you would rather not be named, tick the box in the template or say so in the issue. You can ask at any time.

## What we decline

A proposal that gives a ruling from a legal school or an authority this graph does not follow is declined. We say why. The graph names the authority it follows for each tradition's worship strands, and it records what each tradition teaches.

## What this repository does not do

- It does not issue rulings.
- It does not say which tradition is right.
- It does not hold anything about a child. Please do not put a child's name or details in an issue.

## If you edit the data yourself

You need Node 22. There is nothing to install.

1. Run `npm run validate` and `npm test` before you open a pull request. Both must pass.
2. Never write a reviewer's name into the data. Reviewers are recorded by role only ("Sunni reviewer", "Shia reviewer"), and only by the review process. Do not edit review records by hand.
3. Never type a verse or a hadith. Refer to it by chapter and verse, or by collection and number.
4. Get new ids from `npm run new-id`. Do not make them up or copy them.
5. Read [the curation principles](docs/curation/principles.md), [the working method](docs/curation/method.md), and the step-by-step [tutorials](docs/tutorials/README.md) (covering topics, links, subjects, traditions, legal authorities, and languages) first.
6. Never commit notes taken from a publisher's syllabus. They follow the publisher's own arrangement too closely to share. Keep them in `docs/syllabus-notes/`, which git ignores.

## Before your first pull request: sign the CLA

Every contributor signs the [Contributor Licence Agreement](CLA.md) once. A bot (CLA Assistant) asks you on your first pull request. You keep your copyright. By contributing you agree to the CLA, and your contribution is published under the project's licences: CC BY-NC-SA 4.0 for data and text, and Apache-2.0 for code. See [NOTICE](NOTICE). The maintainer may also use it under other terms, including commercial ones.

Please also read the [Code of Conduct](CODE_OF_CONDUCT.md) and [GOVERNANCE.md](GOVERNANCE.md).
