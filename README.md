# Quran Makharij (pilot)

A free, installable web app that shows and plays where each Arabic letter is made,
for beginner Quran learners whose first language is English.

**Live:** https://ahmed-ehab579.github.io/quran-makharij/

- 17 pilot letters: animated side view of the head, makhraj highlight, ṣifāt, tips, Quranic examples
- Minimal-pair ear drill and record-and-compare (recordings never leave the phone)
- Heavy/light transition trainer: 4 patterns × 6 steps
- Map of all 17 makharij (Ibn al-Jazari)
- Works offline once opened; add to Home Screen on iPhone and Android

Status: **test build**. Audio is placeholder tones (see [AUDIO.md](AUDIO.md));
content is pending ijazah review (see [REVIEW.md](REVIEW.md)). Credits: [CREDITS.md](CREDITS.md).

## For developers
```
npm install
npm run dev       # local preview
npm run build     # production build in dist/
npm run deploy    # build and publish dist/ to the gh-pages branch
```
Where to edit: letter content `src/data/letters.ts`, trainer `src/data/trainer.ts`,
drawing and poses `src/vocal/geometry.ts` and `src/vocal/VocalTract.tsx`.
