# CHECK-2: beliefs, worship-and-rulings, character

Checked against the three notes files, the drafting brief, subjects.json, references.json and the charter. JSON re-parsed after editing. Mechanical checks (strand names, 60 words, no em dash, no Arabic script, no "must/obligatory/forbidden/invalid/has to", `authority`, honorifics, Sunni slugs in Shia statements and the reverse, a Sunni and a Shia slug on every base) are all clean.

## beliefs.json

| Id | What was wrong | Before | After |
|---|---|---|---|
| bo_71rRTgpPMS | Safar places "who God is" in Textbook 6 (ages 10 to 12); it shows names of God at 8 to 9, not what this statement says | drawnFrom: safar, singapore, wf-tarbiyah | drawnFrom: singapore, wf-tarbiyah |
| bo_cQjSZTWkFd | "what some of them tell about God" is not in the notes; they say only that names recur | "...book by book, and can say what some of them tell about God as taught." | "A child keeps learning more names of God, book by book, as taught." |
| bo_pxmfSaXNLV | "in more depth" is not in the notes | "...angels, books and messengers in more depth, as the fifth textbook teaches them." | "...angels, books and messengers, as the fifth textbook teaches them." |
| bo_C1Dkmf_aW9 | Safar's notes show good and bad from God at Textbook 1, not decree at 10 to 12 | drawnFrom: safar, canada, indonesia, pakistan | drawnFrom: canada, indonesia, pakistan |
| bo_Rq5dW36AT7 | "as divinely appointed" was a doctrine in the statement's own voice | "...with a virtue for each, as divinely appointed, and meets the idea..." | "...with a virtue for each, and can say that this tradition teaches them as divinely appointed. The child meets the idea of the twelfth Imam in occultation, as taught." |
| bo_HmpcoEQO4f | "Imamah is a belief" was in the statement's own voice | "A child can say that Imamah is a belief, as it is first taught, and can speak of..." | "A child can say that this tradition teaches Imamah as a belief, as it is first taught, and can speak of..." |

### For the reviewers or the owner (beliefs)

- bo_71rRTgpPMS (base, God, 8 to 9): "speak of God as one" is shown for Shia only at 6 to 7 (Band B); Band C shows who Allah is and why we were created. Sunni support is Singapore age 9 only. Is oneness shared at 8 to 9, or should this base be reworded or dropped?
- bo_jy4clTsrqb, bo_pxmfSaXNLV, bo_ecvuN9tD4y, bo_8HuXp-XVJQ, bo_F-dLA1YfFa, bo_nP9W8aQm8c (Sunni): each rests on Safar alone, and Safar's book ages are inferred. The drafter's gaps cover this.
- bo_aLmAIXtVbC (Sunni testimony of faith): Safar shows it as belief; Kenya and Indonesia show it under worship (pillars, testimony). Kept; confirm the strand.
- bo_CEO2GxqPq9 (base, prophets, 6 to 7): "God guides people" is the Shia module framing; Sunni notes show only books, messengers and the articles of faith. Is "guides" shared wording?
- bo_C1Dkmf_aW9: "later lessons on the Last Day" ties decree to the Last Day. Canada lists fate beside paradise and hell, but Indonesia lists decree beside the Last Day only loosely. Confirm.
- Angels have no strand of their own (drafter's proposal stands).

Statements checked 31; changed 6; removed 0; left with open questions 8.

## worship-and-rulings.json

| Id | What was wrong | Before | After |
|---|---|---|---|
| bo_bkNr1WDBcd | "carry out the steps in order" is not in the Shia notes, which show wudu, hygiene, taharah, najasah | "A child can carry out the steps of washing for prayer (wudu) in order, and learns the words taharah..." | "A child learns washing for prayer (wudu) and hygiene, and the words taharah (what is pure) and najasah (what is impure), following the rulings of Ayatullah Sistani." |
| 18 tradition statements with a base (bo_ez0_C_B4K5, bo_bkNr1WDBcd, bo_8PovfIUQAy, bo_C4UzDTEZvD, bo_RKMsWb8jVJ, bo_yXc2QwJHoj, bo_fJrX0CsYRw, bo_YnrhauTWWX, bo_M8ru62vf8O, bo_CHFnMtEbcG, bo_A_f7iUE3h_, bo_qjw6WMwPEc, bo_l_Cm5LZfIb, bo_DXJTDLMdGv, bo_0nWtbkv8fx, bo_gmGKErOVjL, bo_cNMovEtrcm, bo_QLbtmtYAgG) | `difference` said only that the details "follow the Hanafi school's / Sistani's rulings, not the other's". That says nothing about what differs, and implies the rulings differ in content, which the notes do not show | e.g. "The steps follow the Hanafi school's rulings, not the Shia rulings of Ayatullah Sistani." | Each now names what each tradition's notes add, e.g. bo_M8ru62vf8O: "Adds Sunnah prayers, Witr and group prayer; the Shia notes add the intention (niyyah) and making prayer beautiful." bo_l_Cm5LZfIb: "Adds zakah and sadaqah; the Shia notes add a first look at khums and Laylat al-Qadr." (bo_l_Cm5LZfIb also lost "only", which the notes do not support) |
| bo_jYBihHpnHf | "who is in occultation" in the statement's own voice | "...Imam al-Mahdi (as), who is in occultation, alongside..." | "...Imam al-Mahdi (as), whom this tradition teaches to be in occultation, alongside..." |
| bo_i2thRXQMsV, bo_sOhYgKTfA4, bo_JZneoDhb8m | "to say aloud" is not in the notes | "...learning du'as to say aloud, as part of..." | "...learning du'as, as part of..." |
| bo_EjGgV19Xjz | Safar notes: "Eid: nothing found before TB7", so no support for 10 to 12 | drawnFrom: talimi, safar | drawnFrom: talimi, canada (Canada lists Eid in grade 5) |

### For the reviewers or the owner (worship)

- bo_cKLGkFfk8Q (base, prayer, 6 to 7): "describe the call to prayer (adhan)". The adhan is done differently by the two traditions; does "describe" imply a shared form? Safar shows the call at Textbook 6, not at 6 to 7; support at this age is Singapore, Pakistan and Shia Band B.
- bo_U-ZavEDUFv (base, prayer, 10 to 12): "describe praying in a group". Group prayer is not shown to be done alike. Same question.
- bo_rtCL6giQJH (base, fasting and Hajj, 8 to 9): "what fasting and the Hajj pilgrimage involve" may imply a shared way of doing them.
- bo_y159DUDQFo (base, purification, 10 to 12): Shia Band D and E notes show purifying agents, tayammum, the period and ghusl, but not wudu at 10 to 12. "learns more about each" is not shown for wudu on the Shia side.
- bo_PxzPabarYo, bo_e6W1d8Xt7H (base): "what is clean and unclean in worship" and "talk about keeping the body clean" are general; confirm both reviewers accept the level.
- All Sunni statements: `hanafi` rests on the brief; no Sunni note names a school (the drafter's gap and proposal stand).
- bo_FpohRJ794l (Sunni, Eids at 6 to 7): Pakistan only; Safar shows no Eid before Textbook 7.
- bo_A_f7iUE3h_ and bo_cNMovEtrcm lean on Singapore and Talimi, whose own book ages are inferred.
- The Qunut du'a proposal stands.

Statements checked 41; changed 23 ids; removed 0; left with open questions 9.

## character.json

| Id | What was wrong | Before | After |
|---|---|---|---|
| bo_PdHVKwB7TT | "at the start of tasks" is not in the notes (Bismillah is named only) | "...and say Bismillah at the start of tasks." | "...and the use of Bismillah." |
| bo_0ebOV6IrMy | "relatives" is shown for the Shia side only; no Sunni note shows it | "...respect for parents and relatives, of being a good friend..." | "...respect for parents, of being a good friend..." |
| bo_bIecnbS3Qh | "what the syllabus teaches" names a syllabus and states the topics as taught without a tradition voice | "...say what the syllabus teaches about the wider Muslim community (the ummah) and about hijab." | "A child can also speak of the wider Muslim community (the ummah) and of hijab, as this tradition teaches them." |
| bo_L06cUXxz9p | same | "...say what the syllabus teaches about the body and the soul." | "A child can also speak of the body and the soul, as this tradition teaches." |
| bo_ja0TlgU1DD | Singapore's tolerance is at age 8, outside 10 to 12; "with respect" is not in the notes. Only "dialogue between faiths" (Indonesia, phase C) is at this age | "...explain how Muslims are taught to treat people of other faiths, with tolerance and with respect." drawnFrom: indonesia, singapore | "A child can also talk about dialogue between people of different faiths, as taught." drawnFrom: indonesia. `difference` now "Adds dialogue between faiths to the shared statement." |
| bo_N_BmmqgqST | IQRA's notes show anger, trust, time, ihsan at these grades, none of patience, pride or maturity | drawnFrom: wf, safar, pakistan, iqra | drawnFrom: wf, safar, pakistan |

Gaps edited: the Sunni "Dealing with others, 10 to 12" gap now says Singapore was not cited. One gap added: no Sunni note shows neighbours or the wider community at 10 to 12.

### For the reviewers or the owner (character)

- bo_n9GPGAl3sT (base, Following the Prophet, 8 to 9): not shown to be shared. Safar shows only love for the Prophet; the Shia notes show his mercy and persistence (under Seerah) and, in this strand, only the Imams' virtues. "with love" is Sunni only and "qualities" is Shia only. Recommend it is not accepted as base without both reviewers.
- bo_Mau1k173Or (base, neighbours and the wider community, 10 to 12): Sunni notes do not show it at this band (Canada grade 4, Kenya grade 2). "wider community" is Shia only.
- bo_1HreGTxDPQ (base, Manners, 8 to 9): Sunni support is Kenya grade 3 alone.
- bo_LjtT9l8Ptm (Sunni, manners of dress): Safar files dress under bettering oneself, not manners. Waste is Kenya grade 6 only.
- bo_W0Q-GQCr0o (base, good deeds and sins, 8 to 9): "say why" comes from the Shia "harm of sin"; Sunni notes show only virtues of actions and sins.
- bo_N_BmmqgqST (base, 10 to 12): "leaving pride" is Pakistan on the Sunni side and conceit in Shia Band D; "responsibility" is Safar maturity. Are these the same teaching?
- bo_jEHh4t5fFm (Sunni, 6 to 7): Singapore only.
- Modesty and hijab placement stands as the drafter's proposal.

Statements checked 27; changed 6; removed 0; left with open questions 9.

## Things in the notes that may matter

- Safar's notes do not name a school of law, so every `hanafi` label rests on the brief alone.
- Shia content comes from lesson titles only, so every Shia statement may be thinner than the teaching.
- Several Sunni statements rest on one document (Safar) with inferred book ages.

Nothing was written beyond the three draft files and this file.
