# Tutorial: Adding traditions, legal authorities, and scholar reviews

3lm Atlas separates **denominational tradition** (`tradition`: creed, history, and hadith canon, such as `sunni` or Twelver `shia`) from **legal authority** (`authority`: *madhhab* or *marja'*, such as `hanafi`, `shafii`, or `sistani`, which varies only on `requiresAuthority` strands like `Worship and Rulings`).

Choose **Option A** when adding another legal school inside an existing tradition (for example `Sunni Shafi'i`), or **Option B** when adding a peer tradition or independent school profile (for example `Isma'ili`, `Zaydi`, `Ibadi`, or `Pesantren`).

---

## Option A: Add a legal authority inside an existing tradition (for example `Sunni Shafi'i`)

With this approach, `Sunni Shafi'i` automatically shares 5 of the 6 Sunni subjects (`Arabic`, `History`, `Qur'an and Hadith`, `Beliefs`, `Character`) without duplicating or re-authoring any non-fiqh items.

### Step 1: Enable the authority in `data/traditions.json`

Ensure the authority slug is in `authorities`, and add it to `publishedAuthorities` when ready to emit `published/sunni-shafii.json`:

```json
{
  "id": "sunni",
  "label": "Sunni",
  "fullLabel": "Sunni (Ahl al-Sunnah wa-l-Jama'ah)",
  "defaultAuthority": "hanafi",
  "publishedAuthorities": ["shafii"],
  "authorities": {
    "hanafi": "Hanafi school",
    "shafii": "Shafi'i school",
    "maliki": "Maliki school",
    "hanbali": "Hanbali school"
  }
}
```

*(Tip: while drafting, you can keep `publishedAuthorities` omitted and preview anytime with `node scripts/publish.mjs build --preview --authority sunni:shafii`.)*

### Step 2: Register the Shafi'i reference syllabus in `data/references.json`

Add at least one read Shafi'i syllabus with `"tradition": "sunni"`, `"usedFor": ["sunni"]`, `"authority": "shafii"`, and `"role": "reference"` (`O-07`), and document what was read in `SOURCES.md`.

### Step 3: Draft Shafi'i `Worship and Rulings` statements and topics

- Mint IDs with `node scripts/new-id.mjs outline <n>` and `node scripts/new-id.mjs topic <n>`.
- Set `"graph": "sunni"` and `"authority": "shafii"` on each Shafi'i Worship statement (`O-01` and `O-02` allow one `hanafi` and one `shafii` statement per Worship slot without collision).
- For Shafi'i Worship topics that replace a specific Hanafi or `base` topic in prerequisite chains, set `"replaces": ["bt_TargetId"]` so `publish.mjs` rewires prerequisite links automatically (`R-07`).

### Step 4: Build and verify

```sh
npm run merge:drafts -- --write
npm run validate
npm run publish:build        # Writes published/sunni.json and published/sunni-shafii.json
npm run publish:check
npm test
```

---

## Option B: Add a peer tradition or school profile (for example `ismaili` or `pesantren`)

Use this when creed, history, hadith works, or custom subjects also differ from existing traditions.

### Step 1: Register the tradition in `data/traditions.json`

```json
{
  "id": "ismaili",
  "label": "Isma'ili Shia",
  "fullLabel": "Isma'ili Shia",
  "defaultAuthority": "ismaili-fiqh",
  "authorities": {
    "ismaili-fiqh": "Isma'ili jurisprudence"
  }
}
```

### Step 2: Register works and syllabuses

1. Add classical/canonical works for the tradition in `data/works.json` (`"tradition": "ismaili"`), documented in `SOURCES.md`.
2. Add syllabuses read in `data/references.json` (`"usedFor": ["ismaili"]`), marking one `"role": "reference"` (`O-07`).

### Step 3: Audit universal `"base"` items (`O-05`, `S-13`, `C-02`)

Because `"base"` means *shared by every registered tradition*:
- Once `"ismaili"` has registered syllabuses in `data/references.json`, `validate.mjs` checks that `"base"` statements (`O-05`) and `"base"` topics (`S-13`) outside neutral `Arabic` cite at least one `"ismaili"` syllabus, and that `"base"` historical claims citing non-`shared` works cite an `"ismaili"` work (`C-02`).
- For `"base"` items supported by your new tradition's notes, append your syllabus slug via `drafts/outline-updates/` and `drafts/topic-updates/`.
- Where a single `"base"` item needs tailored wording for your tradition alone without disturbing other traditions, draft a `"graph": "ismaili"` item with `"replaces": ["bt_..."]` (and still record source support or split truly non-universal items).

### Step 4: Add optional tradition-scoped subjects and tradition-home strands

- If your tradition teaches an extra subject, add it to `data/subjects.json` with `"traditions": ["ismaili"]` (see [adding-subjects-and-strands.md](adding-subjects-and-strands.md)).
- Draft `"graph": "ismaili"` outline statements for `home: "tradition"` strands (`Later history`, `Hadith`, `Distinctive creed and pillars`, `Classifying acts and following a scholar`, `Coming of age`) so `O-02` passes.
- Draft `"graph": "ismaili"` topics and links, merge, and run `npm run publish:build` -> emits **`published/ismaili.json`**.

---

## Human scholar review workflow (`review-export` and `review-apply`)

Until a tradition has a listed reviewer in `data/reviewers.json`, `publish:build` marks its items `"draft, not yet reviewed"`.

1. **Register a human scholar** in `data/reviewers.json` (never an AI model; `R-01` rejects model/bot names):
   ```json
   {
     "name": "Sunni reviewer",
     "traditions": ["sunni"],
     "languages": ["en"],
     "since": "2026-11-23"
   }
   ```
2. **Export for portal review:** `npm run review:export` writes `review/taxonomy-content.json` with each item's SHA-256 `hash`.
3. **Apply scholar decisions:**
   ```sh
   npm run review:apply -- review/decisions.json --dry-run
   npm run review:apply -- review/decisions.json
   npm run publish:build
   ```
   - `"accept"` requires at least one check (`"teaching"`, `"placement"`, `"sources"`, `"order"`).
   - `"object"` and `"withdraw"` require a non-empty `reason` (`checks` may be `[]`).
   - Any later edit to a reviewed field changes the item's `hash`, automatically marking the earlier review stale (`R-03`) and withholding post-onboarding unreviewed edits until re-reviewed.
