# Tutorial: Adding a new language and translating items

Canonical curriculum structure, IDs (`bo_`, `bt_`, `bl_`), prerequisite graphs, age bands, and source citations (`data/works.json`, `data/references.json`) are authored once in English (`data/*.json`). Additional languages live as ID-keyed overlays in `data/translations/<lang>.json`.

## 1. Register the language in `data/languages.json`

Add an entry using a lowercase BCP-47 language code (`ar`, `id`, `ms`, `ur`, `fr`, `tr`, etc.) and ISO 15924 4-letter script code (`Latn`, `Arab`, etc.):

```json
{
  "code": "id",
  "name": "Indonesian",
  "nativeName": "Bahasa Indonesia",
  "dir": "ltr",
  "script": "Latn",
  "publish": false
}
```

- Keep `"publish": false` while bootstrapping so `npm run publish:build` keeps disk output minimal; you can still build/preview at any time with `--lang id`.
- Flip `"publish": true` when you want `npm run publish:build` and `npm run publish:check` to maintain `published/id/<tradition>.json` on disk and hash them in `data/manifest.json`.
- For Arabic-script languages (`"script": "Arab"`, such as `ar`, `ur`, `fa`), `scripts/check-arabic.mjs` automatically switches from the 3-word English-prose heuristic to the **sacred-quote scanner** so normal Arabic sentences pass while typed Qur'an verses or hadith quotes are still blocked.

## 2. Create `data/translations/<lang>.json`

Validate against `schema/translation.schema.json`. Start by translating `notices`, `traditions`, and `subjects` (keyed by permanent slugs), then add `statements`, `topics`, and `dependencies` keyed by canonical ID:

```json
{
  "version": "v1",
  "language": "id",
  "notices": {
    "noReviewer": "Graf ini belum ditinjau oleh peninjau mana pun.",
    "inReview": "Graf ini sedang ditinjau. Butir bertanda draf belum ditinjau.",
    "awaitingInitialReview": "Graf ini menunggu peninjauan awal; belum ada butir yang diterbitkan."
  },
  "traditions": {
    "sunni": {
      "label": "Sunni",
      "fullLabel": "Ahlussunnah wal Jama'ah",
      "authorities": {
        "hanafi": "Mazhab Hanafi",
        "shafii": "Mazhab Syafi'i"
      }
    },
    "shia": {
      "label": "Syiah Itsna Asyariyah",
      "fullLabel": "Syiah Imamiyah Itsna Asyariyah",
      "authorities": {
        "sistani": "Ayatullah al-Sistani"
      }
    }
  },
  "subjects": {
    "arabic": {
      "name": "Bahasa Arab",
      "domains": {
        "reading-the-script": "Membaca huruf dan tulisan"
      }
    }
  },
  "statements": {},
  "topics": {},
  "dependencies": {}
}
```

## 3. Translate individual items (`T-01` to `T-05`)

Get the canonical English `sourceHash` of any item first:

```sh
node scripts/hash.mjs bt_sLIPBbzc2T
```

Add the translated prose under `statements`, `topics`, or `dependencies`:

```json
"bt_sLIPBbzc2T": {
  "sourceHash": "<64-char-hex-from-hash-mjs>",
  "name": "Menyebutkan huruf ba",
  "description": "Anak mengenali bentuk huruf ba dan menyebutkan namanya.",
  "evidence": [
    "Menunjuk huruf ba di antara huruf lain",
    "Menyebutkan nama huruf ba tanpa bantuan"
  ],
  "assessmentPrompt": "Tunjukkan huruf tersebut dan minta {{name}} menyebutkan namanya."
}
```

### Translation rules enforced by `npm run validate`

- **`T-02` (Valid keys):** Every translated ID, `subjectSlug`, `domainSlug`, `tradition`, and `authority` must exist in canonical data.
- **`T-03` (`sourceHash` drift):** If the canonical English item changes later, `validate` warns `T-03` and `publish.mjs` safely falls back to the updated English item (`untranslated: true`) instead of serving outdated translated doctrine.
- **`T-04` (Structural parity):**
  - `evidence.length` must equal the canonical topic's `evidence.length`.
  - `claims.length` (an array of translated `claim.text` strings) must equal the canonical item's `claims.length` (`source`, `grade`, and `refs` stay canonical and invariant).
  - `assessmentPrompt` must preserve the literal `{{name}}` placeholder.
  - `notTaught` statements keep `"summary": null`; taught statements have a non-empty `summary`.
  - If the canonical item has a `difference` note, the translation must translate `difference`.
- **`T-05` (Reverence and style):** No em dashes, and **never type Qur'anic verses or hadith** (no `﴿...﴾`, end-of-ayah signs, Bismillah ligature, or direct `"Allah Most High said: ..."` / `"The Messenger of Allah said: ..."` quote blocks).

## 4. Fallback behavior (`untranslated: true`)

You can translate incrementally:
- Translated items whose `sourceHash` matches canonical English appear in the target language, governed by that language's own scholar review status.
- Items not yet translated remain in the published graph with `"untranslated": true` (using localized subject/strand headers) so prerequisite links (`P-08`, `P-09`) never break mid-translation.

Preview progress anytime:

```sh
node scripts/publish.mjs build --preview --lang id
```

## 5. Scholar review for translations (`T-06`)

Because wording in creed and jurisprudence affects meaning, translations undergo their own per-tradition scholar review. Per `CHARTER.md` §7 ("English comes first"), a translation may only be marked `accepted` for a tradition once the canonical English item is currently `accepted` for that tradition (`T-06`); unreviewed draft bands remain `"draft, not yet reviewed"` in translated views as well.

1. List the target language code in the scholar's `languages` array in `data/reviewers.json` (for example `"languages": ["en", "id"]` or `["ar"]`).
2. Export translated items for review:
   ```sh
   node scripts/review-export.mjs --lang id
   ```
   This writes `review/taxonomy-content.id.json` with each translation's `sourceHash` and translation `hash` (`node scripts/hash.mjs <id> --lang id`).
3. Apply decisions:
   ```sh
   node scripts/review-apply.mjs review/decisions-id.json --lang id --dry-run
   node scripts/review-apply.mjs review/decisions-id.json --lang id
   ```
4. Run `npm run validate`, `npm run check:arabic`, and `npm test`.
