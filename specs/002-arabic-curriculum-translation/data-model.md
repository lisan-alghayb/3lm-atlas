# Phase 1 Data Model: Complete Arabic Curriculum Edition & Educator Packs

**Feature**: `002-arabic-curriculum-translation`  
**Date**: 2026-11-25

## 1. Entity Schemas & Relationships

### 1.1 `LanguageRegistryEntry` (`data/languages.json`)

Governed by `schema/languages.schema.json`:

| Field | Type | Value for `ar` | Rule / Notes |
|-------|------|----------------|--------------|
| `code` | `string` | `"ar"` | Lowercase BCP-47 primary code (`T-01`). |
| `name` | `string` | `"Arabic"` | English language name. |
| `nativeName` | `string` | `"العربية"` | Native Arabic autonym. |
| `dir` | `"ltr" \| "rtl"` | `"rtl"` | Emitted as top-level `dir: "rtl"` on `published/ar/*.json` and `<html dir="rtl">` on Arabic guides. |
| `script` | `string` | `"Arab"` | ISO 15924 script code; activates sacred-quote-only mode in `scripts/check-arabic.mjs`. |
| `publish` | `boolean` | `true` (updated from `false`) | Instructs `publish.mjs build` and `publish.mjs check` to emit and verify `published/ar/**` and hash JSON views in `data/manifest.json`. |

---

### 1.2 `ArabicTranslationOverlay`, `StatementTranslation`, `TopicTranslation` & `DependencyTranslation` (`data/translations/ar.json`)

Governed by `schema/translation.schema.json` and validator rules `T-01` through `T-06`:

| Entity / Top-Level Key | Key Pattern | Count Target | Required Fields & Invariants |
|---------------|-------------|--------------|------------------------------|
| `ArabicTranslationOverlay.version` | literal | `"v1"` | Schema version string. |
| `ArabicTranslationOverlay.language` | literal | `"ar"` | Must match filename `ar.json` (`T-01`). |
| `ArabicTranslationOverlay.notices` | `{ noReviewer, inReview, awaitingInitialReview }` | `3` strings | Localized graph-level review banners. |
| `ArabicTranslationOverlay.traditions` | `sunni`, `shia` | `2` objects | Localized `label`, `fullLabel`, and `authorities` (`hanafi`, `shafii`, `maliki`, `hanbali`, `sistani`) (`T-02`). |
| `ArabicTranslationOverlay.subjects` | `subjectSlug` (`6`) -> `domains` (`28`) | `6` subjects, `28` domains | Localized Arabic subject and strand names (`T-02`, `T-05`). |
| `StatementTranslation` (`statements`) | `^bo_[A-Za-z0-9_-]{10}$` | `195` (`100%`) | `sourceHash` (64-hex SHA-256 of canonical statement), `summary` (`null` iff `notTaught === true`, else non-empty string), optional `difference` (required when canonical `difference` is non-empty), optional `claims` (`string[]` matching canonical length), `draftSince` (`Record<tradition, YYYY-MM-DD>`), optional `reviews`. |
| `TopicTranslation` (`topics`) | `^bt_[A-Za-z0-9_-]{10}$` | `328` (`100%`) | `sourceHash`, `name`, `description`, `evidence` (`string[]`, exact length `2..5` matching canonical topic, `uniqueItems: true`), `assessmentPrompt` (must contain literal `{{name}}`), optional `difference` (required when canonical `difference` is non-empty, `88` topics), optional `claims` (`string[]` matching canonical `claims.length`, `103` topics / `273` strings), `draftSince`, optional `reviews`. |
| `DependencyTranslation` (`dependencies`) | `^bl_[A-Za-z0-9_-]{10}$` | `249` (`100%`) | `sourceHash`, `reason` (non-empty Arabic learning-order explanation), `draftSince`, optional `reviews`. |

---

### 1.3 `PublishedArabicView` (`published/ar/<tradition>.json`)

Governed by `schema/published.schema.json` and publish rules `P-01` through `P-09`:

- Projected for `sunni` (`published/ar/sunni.json`) and `shia` (`published/ar/shia.json`).
- Top-level fields: `version` (`"0.1.0"`), `language` (`"ar"`), `dir` (`"rtl"`), `tradition`, `traditionLabel` (`"أهل السنة والجماعة"` / `"الشيعة الإمامية الإثنا عشرية"`), `hasReviewer` (`false`), `counts` (`{ accepted: 0, awaiting: 0, draft: N }`), `notice` (`"لم يراجع هذا المخطط أي مراجع بعد."`), `authority`, `authorityLabel`, `reference`, `retired`, `statements`, `topics`, `dependencies`.
- Every included item has `untranslated` **absent** (`0` fallback items because all `772` items match `sourceHash`), `subject` and `domain` localized in Arabic alongside invariant `subjectSlug` and `domainSlug`, and `claims[i].text` localized in Arabic alongside invariant `claims[i].source`, `claims[i].grade`, and `claims[i].refs`.

---

### 1.4 `ArabicEducatorPack` (`published/ar/guides/*.html` & `published/ar/exports/*.csv`)

Projected from `published/ar/<tradition>.json` + `buildCrosswalkView(data, arView, tradition)`:

| EntityField / Artifact Path | Format | Key Attributes |
|---------------|--------|----------------|
| `ArabicEducatorPack.sunniGuideHtml` (`published/ar/guides/sunni.html`) | Self-contained HTML5 (`<html lang="ar" dir="rtl">`) | Offline-openable (`CSP default-src 'none'`), RTL layout via logical CSS, Arabic UI chrome/filters/badges, `data-subject-slug` filter support, Arabic hidden-prerequisite alert. |
| `ArabicEducatorPack.shiaGuideHtml` (`published/ar/guides/shia.html`) | Self-contained HTML5 (`<html lang="ar" dir="rtl">`) | Same as above for Twelver Shia (`آية الله السيستاني`). |
| `ArabicEducatorPack.topicsCsv` (`published/ar/exports/<tradition>-topics.csv`) | UTF-8 with BOM (`\uFEFF`) RFC 4180 CSV | `23` columns with Arabic headers, localized topic prose, citations, anchor textbook crosswalks, and `3` blank school-planning columns. |
| `ArabicEducatorPack.outlineCsv` (`published/ar/exports/<tradition>-outline.csv`) | UTF-8 with BOM (`\uFEFF`) RFC 4180 CSV | `10` columns with Arabic headers and localized outline statements / difference notes. |
| `ArabicEducatorPack.crosswalksCsv` (`published/ar/exports/<tradition>-crosswalks.csv`) | UTF-8 with BOM (`\uFEFF`) RFC 4180 CSV | `14` columns mapping anchor textbook entries and coverage gaps to localized Arabic topic names and strands. |

---

### 1.5 `ArabicReviewExport` (`review/taxonomy-content.ar.json`)

Governed by `schema/review-export.schema.json`:

- Generated by `node scripts/review-export.mjs --lang ar`.
- Contains `language: "ar"`, `reviewers: []` (until human Arabic scholars are added to `data/reviewers.json`), and `items` (`772` items) with localized `text`, `claims`, `difference`, `subject`, `domain`, canonical `sourceHash`, and Arabic `hash` (`translationHashOf('ar', entry, kind)`).
- Excluded from `dist/public-release/` by `FORBIDDEN_PREFIXES` in `scripts/export-release-bundle.mjs`.

---

## 2. State Transitions & Integrity Rules

1. **Canonical Authoring -> Arabic Translation (`T-01..T-05`)**:
   - Canonical item `X` in `data/{outline,topics,dependencies}.json` yields `sourceHash = hashOf(X, kind)`.
   - `data/translations/ar.json` stores `entry` under `X.id` with `entry.sourceHash === sourceHash`.
   - `validate.mjs` enforces schema (`T-01`), valid slugs/IDs (`T-02`), `sourceHash` match (`T-03`), `evidence`/`claims`/`{{name}}`/`notTaught`/`difference` parity (`T-04`), and zero em dashes or sacred-quote markers (`T-05`).
2. **Draft Stamping & View Publication (`P-01..P-09`)**:
   - On `npm run publish:build`, `markTranslationDrafts` stamps `draftSince` per applicable tradition on newly published unreviewed entries in `data/translations/ar.json`.
   - `publish.mjs` emits `published/ar/{sunni,shia}.json`, `export-educator.mjs` emits `published/ar/guides/*.html` and `published/ar/exports/*.csv`, and `data/manifest.json` records SHA-256 digests and byte lengths for `data/translations/ar.json` and `published/ar/{sunni,shia}.json`.
3. **Future Source Drift Fallback**:
   - If canonical English `X` is later edited, `hashOf(X)` changes -> `validate.mjs` warns `T-03` and `publish.mjs` falls back to English `X` with `untranslated: true` until the Arabic entry is updated and re-hashed.
4. **Future Human Arabic Scholar Review (`T-06`)**:
   - When human Sunni/Shia Arabic scholars are registered in `data/reviewers.json` (`languages: ["ar"]`), decisions applied via `review-apply.mjs --lang ar` transition items from `"draft, not yet reviewed"` to `"partially-accepted"` / `"accepted"`.

---

## 3. Standard Arabic Terminology & Honorifics Table

| Canonical English | Standard Arabic Rendering |
|-------------------|---------------------------|
| Prophet Muhammad ﷺ | النبي محمد ﷺ / رسول الله ﷺ (never followed by `:` + quote) |
| Prophets (e.g., Adam, Nuh, Ibrahim, Musa, Isa) | آدم، نوح، إبراهيم، موسى، عيسى (عليهم السلام / عليه السلام) |
| Sayeda Khadija / Sayeda Fatima al-Zahra (as) | السيدة خديجة / السيدة فاطمة الزهراء (عليها السلام) |
| Companions (Sunni context) | الصحابة (رضي الله عنهم)؛ أبو بكر الصديق، عمر بن الخطاب، عثمان بن عفان، علي بن أبي طالب (رضي الله عنه) |
| Twelve Imams (Twelver Shia context) | الأئمة الاثنا عشر (عليهم السلام): الإمام علي، الإمام الحسن، الإمام الحسين، الإمام علي زين العابدين (علي بن الحسين)، الإمام محمد الباقر، الإمام جعفر الصادق، الإمام موسى الكاظم، الإمام علي الرضا، الإمام محمد التقي (الجواد)، الإمام علي النقي (الهادي)، الإمام الحسن العسكري، الإمام المهدي (عليه السلام) |
| `Usul al-Din` / `Furu' al-Din` | أصول الدين / فروع الدين |
| `Imamah` / `Ghaybah` / `Adalah` / `Taqlid` / `Marja'` | الإمامة / الغيبة / العدل الإلهي / التقليد / المرجع |
| Five Pillars / Six Articles of Faith | أركان الإسلام الخمسة / أركان الإيمان الستة |
| `Wudu` / `Ghusl` / `Tayammum` / `Najasah` / `Taharah` | الوضوء / الغُسل / التيمم / النجاسة / الطهارة |
| Rulings (`fard`/`wajib`, `sunnah`/`mustahabb`, `mubah`, `makruh`, `haram`) | فرض / واجب، سنة / مستحب، مباح (جائز)، مكروه، حرام |
| `{{name}}` placeholder in `assessmentPrompt` | Preserved verbatim as `{{name}}` (e.g., `اطلب من {{name}} أن...` / `اسأل {{name}}...`) |
| Punctuation discipline | Standard Arabic comma `،`, semicolon `؛`, period `.` — **zero em dashes (`—`)**, **zero `﴿...﴾` or verbatim verses/hadiths** |
