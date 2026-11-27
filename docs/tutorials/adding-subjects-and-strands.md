# Tutorial: Adding or renaming subjects and strands

Subjects and strands (called `domains` in JSON) are data-driven in `data/subjects.json`. There is no hardcoded subject list in the schemas or scripts.

## 1. Understand `data/subjects.json` fields

Each subject in `data/subjects.json` has:
- `slug`: permanent kebab-case identifier (`^[a-z0-9]+(-[a-z0-9]+)*$`). Used in review hashes and translations so `name` can be renamed without invalidating scholar reviews.
- `name`: English display title.
- `traditions` *(optional)*: non-empty array of tradition IDs (for example `["pesantren"]`). When omitted, the subject applies to **every** registered tradition.
- `domains`: non-empty array of strands.

Each strand (`domain`) has:
- `slug`: permanent kebab-case identifier within the subject.
- `name`: English display title.
- `home`: where items in this strand may live (`S-05`):
  - `"base"`: only shared `"base"` items allowed.
  - `"tradition"`: only tradition-specific items allowed (`graph !== "base"`).
  - `"both"`: both `"base"` and tradition items allowed.
- `traditions` *(optional)*: narrows the strand to specific traditions (must be a subset of `subject.traditions` if both are set; `S-04`).
- `neutral` *(optional boolean)*: `true` only on language strands whose `home` is `"base"` (`S-14`, currently `Arabic`). Allows `"base"` items to rest on a single syllabus rather than requiring one per tradition.
- `requiresAuthority` *(optional boolean)*: `true` when tradition items must name a legal authority (`authority`, rule `O-04`, such as `Worship and Rulings`).
- `requiresClaims` *(optional boolean)*: `true` when topics must carry sourced `claims` (`C-03`, such as `History` and `Hadith`).

## 2. Adding a universal subject or strand

When a new subject or strand applies to **all** traditions (no `traditions` filter):

1. Add the subject or strand to `data/subjects.json` with a fresh `slug`.
2. Add localized labels for the new `slug` in `data/translations/*.json` (for example `data/translations/ar.json` under `subjects`).
3. **Cover every age band (`O-02` and `P-07`):**
   Outline coverage requires every `(tradition x subject x strand x age-band)` cell to have either a `"base"` statement or a statement for each tradition (which may be `"notTaught": true, "summary": null` when a strand is not taught at ages `6-7`).
   - Mint statement IDs with `node scripts/new-id.mjs outline <count>`.
   - Draft statements into `drafts/outline/<subject>.json` and merge with `npm run merge:drafts -- --write`.
4. Run `npm run validate`, `npm run publish:build`, `npm run publish:check`, and `npm test`.

## 3. Adding a tradition-scoped subject or strand (school/tradition specific)

If a school or tradition adds a subject that other traditions do not teach (for example `"Tasawwuf"` for `"pesantren"`, or `"Urdu"` in a local adaptation):

1. Set `"traditions": ["pesantren"]` on the subject or strand in `data/subjects.json`, and set `"home": "tradition"`:

```json
{
  "slug": "tasawwuf",
  "name": "Tasawwuf",
  "traditions": ["pesantren"],
  "domains": [
    {
      "slug": "adab-and-dhikr",
      "name": "Adab and dhikr",
      "home": "tradition"
    }
  ]
}
```

2. Draft outline statements (`bo_...`) across the age bands **only for `"pesantren"`**.
   - `validate.mjs` (`O-02`) and `publish.mjs` (`P-07`) automatically skip `"sunni"` and `"shia"` for that subject, so other traditions need zero dummy `notTaught` entries.
   - `S-05` prevents items in that strand from accidentally using `"base"` or an unlisted tradition.

## 4. Safely renaming a subject or strand

Because `scripts/hash.mjs` hashes `subjectSlug ?? subject` and `domainSlug ?? domain`:

1. Keep `slug` **unchanged** in `data/subjects.json`.
2. Ensure items in `data/outline.json` and `data/topics.json` carry `subjectSlug` and `domainSlug` (or update `subject` / `domain` display strings to match the new `name` in `data/subjects.json` so `S-04` passes).
3. Run `npm run validate`, `npm run publish:build`, `npm run review:export`, and `npm test`.
