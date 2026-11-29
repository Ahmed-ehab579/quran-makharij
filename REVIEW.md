# Pending ijazah review

Everything shown in the pilot is a **draft** until Ahmed ticks it here.
The app shows a "Draft · pending ijazah review" note on every letter.

## From the Phase 3 check list
- [ ] ص س tongue tip: behind the lower or the upper front teeth (drawing currently follows the draft text: near the lower front teeth)
- [ ] All 17 ṣifāt rows, especially ض (رخاوة, استطالة) and ع / ر (توسط)
- [ ] IPA: currently hidden for ق ط ض غ خ, shown for the rest
- [ ] Simple rāʾ rule: heavy with fatḥah/ḍammah, light with kasrah
- [ ] Order and number of tafkhīm grades (trainer step 3)
- [ ] Every tip matches how you teach
- [ ] Every Quranic word: vowels, spelling and sūrah:āyah against the muṣḥaf
- [ ] Waqf forms on screen for single words; carrier for ء with sukun (app shows أَءْ)
- [ ] Using طَيْرًا in the Heavy-light-heavy drill
- [ ] Recording "leaked" syllables (never Quranic words) for trainer step 1

## New in the build (also needs your eye)
- [ ] Tongue and soft-palate poses for all 17 letters on the Gray's Anatomy picture (src/vocal/geometry.ts, CONTACTS). The jaw and lips do not move yet.
- [ ] ض drawing: tongue body raised; the molar contact is at the side, so it is shown dashed
- [ ] Voice layer: shows the vocal folds buzzing for every مجهور letter, including ق and ط
- [ ] Plain-English meaning of each ṣifah (src/data/letters.ts, SIFAT_INFO)
- [ ] 3 self-check questions per letter
- [ ] One-line frame descriptions per letter (used by screen readers)
- [ ] Trainer step 3 and 4 syllables (generated from the Phase 3 pattern)
- [ ] Arabic names of makharij 6, 9, 10, 11, 14, 15 (left blank: not in Phase 3)
