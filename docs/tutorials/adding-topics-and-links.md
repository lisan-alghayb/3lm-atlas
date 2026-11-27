# Tutorial: Adding topics, outline statements, and connections

This guide walks through adding new curriculum content or adapting existing items without breaking graph invariants.

## 1. Before you draft: search by meaning

Never create a duplicate topic when the same mastery evidence already exists under different wording.

1. Inspect `data/subjects.json` to pick the exact `subject`, `domain`, `subjectSlug`, and `domainSlug`, and check `home` (`"base"`, `"tradition"`, or `"both"`), `requiresClaims`, and `requiresAuthority`.
2. Inspect `data/age-bands.json` (`6-7`, `8-9`, `10-12`) and `data/references.json` for registered syllabus slugs.
3. Read all existing statements and topics in your target subject in `data/outline.json` and `data/topics.json`.
   - **Same mastery signs and compatible ages:** reuse the existing item and add your syllabus slug via an update file (Section 4).
   - **Shared concept taught at different ages across traditions:** keep one `"base"` topic with the outer envelope on `ageRangeStart`/`ageRangeEnd` and set `agesByTradition`.
   - **Genuinely distinct mastery claim:** mint a new ID and draft into `drafts/`.

## 2. Adding a topic (`bt_...`)

### Step 1: Mint an ID

```sh
node scripts/new-id.mjs topic 1
```

### Step 2: Create or append to `drafts/topics/<unit>.json`

Every topic requires:
- `id`: minted `bt_...` ID.
- `type`: `"CONCEPTUAL"`, `"PROCEDURAL"`, `"REPRESENTATIONAL"`, `"LANGUAGE"`, or `"META"`.
- `subject` and `domain`: exact names from `data/subjects.json` (plus optional `subjectSlug` and `domainSlug`).
- `name`: short capability phrase (for example `"Tells when tayammum is used"`).
- `description`: 1 to 3 plain sentences stating what the child knows or can do.
- `evidence`: 2 to 5 observable signs (`uniqueItems: true`).
- `assessmentPrompt`: plain check question containing `{{name}}` (for example `"Ask {{name}} when a person may use tayammum."`).
- `selfContainedAssessment`: `true` if a parent or teacher can use the prompt from the topic text alone; `false` if checking mastery requires a specific textbook list.
- `ageRangeStart` and `ageRangeEnd`: integer ages within `data/age-bands.json`.
- `graph`: `"base"` or a tradition ID from `data/traditions.json`.
- `authority`: legal authority slug (such as `"hanafi"` or `"sistani"`) on tradition items in `requiresAuthority` strands, else `null`.
- `drawnFrom`: non-empty array of syllabus slugs from `data/references.json`.
  - `"base"` items outside neutral `Arabic` strands need at least one syllabus `usedFor` each registered tradition.
  - Tradition items may cite only syllabuses whose `usedFor` includes that tradition.
- `claims`: required (`minItems: 1`) when the strand has `requiresClaims: true` (such as `History` and `Hadith`); `[]` otherwise.
- `difference`: required non-empty string when `graph !== "base"` and a parallel topic exists in another tradition; `null` on `"base"`.
- `counterparts`: symmetric array of paired topic IDs in other traditions (`[]` when unpaired). Note: when pairing two new tradition topics, add both in the same batch pointing to each other so rule `R-06` passes.

Optional fields:
- `agesByTradition`: `{ "sunni": { "start": 8, "end": 9 }, "shia": { "start": 6, "end": 7 } }` on `"base"` topics whose band differs by tradition (`S-06`).
- `applicability`: `"all"` (default), `"female"`, or `"male"`.
- `unlinkedReason`: short explanation when a topic is intentionally a root entry point with no prerequisites.
- `replaces`: `["bt_..."]` when overriding a `"base"` or sibling-authority topic for this view (see Section 5).

Example `drafts/topics/character-manners.json`:

```json
{
  "unit": "character-manners-example",
  "topics": [
    {
      "id": "bt_AbCdEfGhIj",
      "type": "PROCEDURAL",
      "subject": "Character",
      "domain": "Manners",
      "subjectSlug": "character",
      "domainSlug": "manners",
      "name": "Greets family members on entering the home",
      "description": "The child greets those at home with the Islamic greeting when coming through the door.",
      "ageRangeStart": 6,
      "ageRangeEnd": 7,
      "centrality": null,
      "evidence": [
        "Gives the greeting on entering the home without prompting",
        "Replies to the greeting when another person enters"
      ],
      "assessmentPrompt": "Notice over a few days whether {{name}} gives the greeting when coming home, and ask what to reply when greeted.",
      "selfContainedAssessment": true,
      "applicability": "all",
      "unlinkedReason": "First-step everyday habit with no earlier topic needed.",
      "standards": [],
      "graph": "base",
      "authority": null,
      "agesByTradition": null,
      "drawnFrom": [
        "safar-learn-about-islam",
        "wf-tarbiyah"
      ],
      "claims": [],
      "difference": null,
      "counterparts": [],
      "draftSince": null,
      "reviews": {}
    }
  ]
}
```

### Adding historical or hadith `claims` (`C-01` to `C-05`)

When `requiresClaims` is `true`:
- A `"base"` item must either cite `"quran"` (`tradition: "shared"`) or include at least one claim from a work of **each** tradition (`C-02`).
- Never type a verse or hadith; use `refs` for structured citations:

```json
"claims": [
  {
    "text": "The Qur'an mentions Prophet Yunus calling out in the darkness and being saved.",
    "source": {
      "work": "quran",
      "locator": "21:87-88"
    },
    "grade": "firm",
    "refs": [
      {
        "kind": "quran",
        "ref": "21:87-88"
      }
    ]
  }
]
```

## 3. Adding a prerequisite connection (`bl_...`)

A link states that learning `prerequisiteId` is needed (`"hard"`) or helpful (`"soft"`) before learning `topicId`.

### Rules (`L-01` to `L-06` and `S-10`)

1. **Learning reason, not syllabus order.** Ask: *"What would go wrong or be harder in `topicId` without `prerequisiteId`?"* State that in one plain sentence using only concepts already in the two topics.
2. **Graph compatibility (`L-05`, `S-10`):**
   - A `"base"` topic can stand **only** on `"base"` prerequisites (`link.graph = "base"`).
   - A tradition topic (`"sunni"` or `"shia"`) can stand on `"base"` topics or its **own** tradition's topics (`link.graph = that tradition`), never across two different traditions.
3. **Age ordering (`L-06`):** `prerequisiteId` must not sit wholly above `topicId` in any tradition's projected ages (`prereq.start > topic.end` fails `L-06`).
4. **No loops or duplicates (`L-01`, `L-02`, `L-04`):** Links form a strict directed acyclic graph (DAG).

### Draft into `drafts/links/<unit>.json`

```sh
node scripts/new-id.mjs link 1
```

```json
{
  "unit": "character-links-example",
  "dependencies": [
    {
      "id": "bl_XyZaBcDeFg",
      "topicId": "bt_LaterTopic",
      "prerequisiteId": "bt_AbCdEfGhIj",
      "strength": "soft",
      "reason": "Greeting people at home gives the child practice with the greeting before using it with guests and neighbours.",
      "graph": "base",
      "draftSince": null,
      "reviews": {}
    }
  ]
}
```

## 4. Modifying an existing item (`drafts/*-updates/`)

`merge:drafts` skips draft files whose `id` already exists in `data/`. To update an existing item in place (for example to add a syllabus to `drawnFrom`, pair `counterparts`, or refine wording):

Create `drafts/topic-updates/<unit>.json` (for topics or links) or `drafts/outline-updates/<unit>.json` (for outline statements):

```json
{
  "unit": "add-source-example",
  "updates": [
    {
      "id": "bt_ExistingId",
      "expectedHash": "optional-64-hex-sha256-from-scripts-hash-mjs",
      "set": {
        "drawnFrom": [
          "safar-learn-about-islam",
          "wf-tarbiyah",
          "kenya-kicd-ire"
        ]
      },
      "why": "Kenya Grade 1 notes teach the same home greeting outcome."
    }
  ]
}
```

- `set` replaces whole field values (never `id`, `graph`, `reviews`, or `draftSince`).
- Once merged (`--write`), set `"archived": true` on the update entry (or delete temporary one-off update files) if you later edit the item again.

## 5. Overriding a shared item for one tradition or authority (`replaces`)

If an existing `"base"` item holds for other traditions, and one tradition or legal authority needs a modified version **without** ejecting the `"base"` item for everyone else:

1. Mint a new ID (`bt_...` or `bo_...`) in your tradition's `graph` (and `authority`, if authority-specific).
2. Add `"replaces": ["bt_BaseTopicId"]` on the new item.
3. During `publish:build`:
   - Other traditions continue receiving `bt_BaseTopicId` unchanged.
   - Your tradition's view substitutes your new topic in place of `bt_BaseTopicId` and **automatically rewires incoming and outgoing prerequisite links** to your new topic ID (`R-07`, `L-04`, `P-08`).

## 6. Merge, validate, and verify

```sh
npm run merge:drafts              # Dry run: check nothing is held back
npm run merge:drafts -- --write   # Write into data/
npm run validate                  # Must report 0 failures
npm run check:arabic              # Must report 0 long runs needing confirmation
npm run publish:build             # Update published/ and data/manifest.json
npm run publish:check             # Verify P-01..P-09 and schemas
npm test                          # Run all tests
```
