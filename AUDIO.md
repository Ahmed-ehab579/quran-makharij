# Adding Ahmed's recordings

The app plays a real recording whenever the file exists, and a placeholder tone
(marked "PLACEHOLDER AUDIO") when it doesn't. No code change is needed.
Never use text-to-speech.

## Where each file goes

Put files in `public/audio/`. Allowed formats: `.m4a` (preferred), `.mp3`, `.wav`.

### Letters: `public/audio/<letter-id>/<clip>.m4a`

| Clip name | What to recite (example for ص) |
|---|---|
| `sukun` | أَصْ |
| `alif` | صَا |
| `fatha` | صَ |
| `kasra` | صِ |
| `damma` | صُ |
| `word1` | first example word |
| `word2` | second example word |

Letter ids: `hamzah` ء · `ha` ه · `ayn` ع · `hha` ح · `ghayn` غ · `kha` خ · `qaf` ق · `kaf` ك ·
`dad` ض · `ra` ر · `tta` ط · `dal` د · `ta` ت · `sad` ص · `sin` س · `zza` ظ · `dhal` ذ

Example: `public/audio/ra/alif.m4a` is رَا.

### Trainer: `public/audio/trainer/<item-id>.m4a`

Item ids look like `hl-2-0` (pattern `hl`, step 2, item 0). The "leaked" (wrong)
version for step 1 is `<item-id>-leak.m4a`, e.g. `hl-1-0-leak.m4a`.
Patterns: `hl` heavy then light, `lh` light then heavy, `hlh`, `lhl`.
The full list of items with their Arabic is in `src/data/trainer.ts`.

### Welcome sound check: `public/audio/welcome/alhamdu.m4a` (الْحَمْدُ)

## Easiest way to upload (no coding)

1. Open the repo on github.com, go to `public/audio/`, click **Add file → Upload files**.
2. Drag the folder (e.g. `ra` with its 7 files) in, then **Commit changes**.
3. Ask Claude to redeploy, or run `npm run deploy` (see README).

## How clips are processed (Claude does this for you)

Send the raw recordings (video or audio, any phone format). Each one is:
trimmed to about 60 ms of silence at each end, set to the same loudness
(−16 LUFS, peaks limited), converted to mono AAC `.m4a` at 96 kbps, and placed
under the right name. Originals are kept in the project files under
`audio-originals/<letter-id>/`.

## Recorded so far

| Letter | Clips |
|---|---|
| ع (`ayn`) | all 7: sukun, alif, fatha, kasra, damma, word1 نَعْبُدُ, word2 الْعَالَمِينَ |
