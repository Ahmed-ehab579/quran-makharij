// Letter content for the 17-letter pilot.
// SOURCE: Phase 3 draft ("Letter content, heavy/light drills, audio plan", 28 Nov 2026)
// and Ahmed's rulings: 17 makharij (Ibn al-Jazari), classical label only for ق and ط,
// classical description of ض. Nothing here has passed the ijazah check list yet,
// so every letter carries status 'draft' and the app shows a "Pending ijazah review" ribbon.
//
// TO EDIT CONTENT: change the text below and push. To mark a letter as checked,
// set status: 'checked'. Audio files go in public/audio/<id>/ (see AUDIO.md).

export type Weight = 'light' | 'heavy' | 'heaviest' | 'rule'
export type Status = 'draft' | 'checked' | 'recorded'

export interface Example { ar: string; tr: string; ref: string; heavy?: boolean }

export interface Letter {
  id: string
  glyph: string
  name: string
  nameAr: string
  makhraj: number
  sifat: string[]
  weight: Weight
  /** IPA, hidden for letters where Phase 3 advised against showing it (pending ruling). */
  ipa?: string
  confused: string[]
  /** Pilot letter it is drilled against in the minimal-pair drill */
  pair?: string
  error: string
  tips: string[]
  examples: [Example, Example]
  /** Articulation used by the animation (see vocal/geometry.ts CONTACTS) */
  contact: string
  voiced: boolean
  continuous: boolean
  selfCheck: [string, string, string]
  /** Short description of the contact frame, for screen readers */
  frameText: string
  status: Status
  /** Items still open on the ijazah check list for this letter */
  pending: string[]
}

export const AREA_ORDER = ['Throat', 'Back of tongue', 'Side of tongue', 'Tip of tongue'] as const

export const LETTERS: Letter[] = [
  {
    id: 'hamzah', glyph: 'ء', name: 'hamzah', nameAr: 'هَمْزَة', makhraj: 2,
    sifat: ['جهر', 'شدة', 'استفال', 'انفتاح', 'إصمات'], weight: 'light', ipa: 'ʔ',
    confused: ['ع'], pair: 'ayn',
    error: 'Dropped in the middle of a word or after sukun, or replaced by ع.',
    tips: ['Close the deep throat like the catch in "uh-oh", then release.', 'Keep it light: no squeeze.'],
    examples: [{ ar: 'أَحَدٌ', tr: 'aḥadun', ref: '112:1' }, { ar: 'يُؤْمِنُونَ', tr: 'yuʾminūna', ref: '2:3' }],
    contact: 'glottal_stop', voiced: true, continuous: false,
    selfCheck: ['Did your throat close fully for a moment?', 'Did the sound start cleanly, with no squeeze?', 'Was the hamzah heard, not dropped?'],
    frameText: 'The vocal folds close completely deep in the throat, then open.',
    status: 'draft', pending: ['Carrier for hamzah with sukun (e.g. أَءْ)'],
  },
  {
    id: 'ha', glyph: 'ه', name: 'hāʾ', nameAr: 'هَاء', makhraj: 2,
    sifat: ['همس', 'رخاوة', 'استفال', 'انفتاح', 'إصمات'], weight: 'light', ipa: 'h',
    confused: ['ح'], pair: 'hha',
    error: 'Faint or silent with sukun; turns into ح.',
    tips: ['Throat open, breathe out as if fogging a mirror.', 'No tightness in the middle of the throat.'],
    examples: [{ ar: 'اهْدِنَا', tr: 'ihdinā', ref: '1:6' }, { ar: 'هُوَ', tr: 'huwa', ref: '112:1' }],
    contact: 'glottal_open', voiced: false, continuous: true,
    selfCheck: ['Was your throat open and relaxed?', 'Could you hear the breath clearly?', 'Did it stay soft, not scratchy like ح?'],
    frameText: 'The vocal folds are apart and breath flows freely from the deepest throat.',
    status: 'draft', pending: [],
  },
  {
    id: 'ayn', glyph: 'ع', name: 'ʿayn', nameAr: 'عَيْن', makhraj: 3,
    sifat: ['جهر', 'توسط', 'استفال', 'انفتاح', 'إصمات'], weight: 'light', ipa: 'ʕ',
    confused: ['ء'], pair: 'hamzah',
    error: 'Replaced by a plain vowel or ء; made heavy.',
    tips: ['Squeeze the middle of the throat, as at the start of a gag, while the voice keeps running.', 'Tongue stays low.'],
    examples: [{ ar: 'نَعْبُدُ', tr: 'naʿbudu', ref: '1:5' }, { ar: 'الْعَالَمِينَ', tr: 'al-ʿālamīna', ref: '1:2' }],
    contact: 'pharyngeal', voiced: true, continuous: true,
    selfCheck: ['Did you feel the squeeze in the middle of your throat?', 'Did your voice keep running?', 'Did the vowel after it stay light?'],
    frameText: 'The root of the tongue pulls back toward the back wall of the middle throat. Voice on.',
    status: 'draft', pending: ['توسط listed in the ṣifāt'],
  },
  {
    id: 'hha', glyph: 'ح', name: 'ḥāʾ', nameAr: 'حَاء', makhraj: 3,
    sifat: ['همس', 'رخاوة', 'استفال', 'انفتاح', 'إصمات'], weight: 'light', ipa: 'ħ',
    confused: ['ه', 'خ'], pair: 'ha',
    error: 'Turns into English h (ه) or a scrape (خ).',
    tips: ['Say ع, then take the voice away: the breath left is ح.', 'Tighten the middle of the throat; nothing in the mouth moves.'],
    examples: [{ ar: 'الْحَمْدُ', tr: 'al-ḥamdu', ref: '1:2' }, { ar: 'الرَّحِيمِ', tr: 'ar-raḥīmi', ref: '1:1' }],
    contact: 'pharyngeal', voiced: false, continuous: true,
    selfCheck: ['Was the middle of your throat tight?', 'Was there no scrape at the back of the mouth?', 'Was your voice off?'],
    frameText: 'Same narrowing as ع in the middle throat, but breath only, no voice.',
    status: 'draft', pending: [],
  },
  {
    id: 'ghayn', glyph: 'غ', name: 'ghayn', nameAr: 'غَيْن', makhraj: 4,
    sifat: ['جهر', 'رخاوة', 'استعلاء', 'انفتاح', 'إصمات'], weight: 'heavy',
    confused: ['خ', 'English g'], pair: 'kha',
    error: 'Becomes a hard g, or too light.',
    tips: ['A gentle gargle with the voice on.', 'The back of the tongue rises close to the soft palate but does not touch; air keeps flowing.'],
    examples: [{ ar: 'غَيْرِ', tr: 'ghayri', ref: '1:7' }, { ar: 'الْمَغْضُوبِ', tr: 'al-maghḍūbi', ref: '1:7' }],
    contact: 'uvular_narrow', voiced: true, continuous: true,
    selfCheck: ['Did the air keep flowing (no full stop)?', 'Was your voice on, like a gargle?', 'Did the back of your tongue rise?'],
    frameText: 'The back of the tongue rises toward the uvula, at the top of the throat, leaving a narrow gap. Voice on.',
    status: 'draft', pending: ['IPA: velar or uvular, show one or none'],
  },
  {
    id: 'kha', glyph: 'خ', name: 'khāʾ', nameAr: 'خَاء', makhraj: 4,
    sifat: ['همس', 'رخاوة', 'استعلاء', 'انفتاح', 'إصمات'], weight: 'heavy',
    confused: ['ك', 'ح'], pair: 'ghayn',
    error: 'Becomes k or h.',
    tips: ['Same place as غ with no voice, like the "ch" in Scottish "loch".', 'Keep the air moving.'],
    examples: [{ ar: 'خَلَقَ', tr: 'khalaqa', ref: '96:1' }, { ar: 'الْخَنَّاسِ', tr: 'al-khannāsi', ref: '114:4' }],
    contact: 'uvular_narrow', voiced: false, continuous: true,
    selfCheck: ['Did the air keep flowing?', 'Was your voice off?', 'Did the back of your tongue rise (heavy)?'],
    frameText: 'Same narrowing as غ near the uvula, breath only.',
    status: 'draft', pending: ['IPA: velar or uvular, show one or none'],
  },
  {
    id: 'qaf', glyph: 'ق', name: 'qāf', nameAr: 'قَاف', makhraj: 5,
    sifat: ['جهر', 'شدة', 'استعلاء', 'انفتاح', 'إصمات', 'قلقلة'], weight: 'heavy',
    confused: ['ك'], pair: 'kaf',
    error: 'Said as English k (too far forward) or as ء.',
    tips: ['Touch the very back of the tongue to the soft palate, deeper than k.', 'The vowel after it is heavy.', 'At sukun, add the qalqalah bounce.'],
    examples: [{ ar: 'قُلْ', tr: 'qul', ref: '112:1' }, { ar: 'الْفَلَقِ', tr: 'al-falaqi', ref: '113:1' }],
    contact: 'uvular_stop', voiced: true, continuous: false,
    selfCheck: ['Was the contact deeper than English k?', 'Did the vowel after it sound heavy?', 'At sukun, did you hear a bounce?'],
    frameText: 'The deepest part of the back of the tongue closes against the soft palate, near the uvula.',
    status: 'draft', pending: ['IPA hidden (Phase 3 suggestion)'],
  },
  {
    id: 'kaf', glyph: 'ك', name: 'kāf', nameAr: 'كَاف', makhraj: 6,
    sifat: ['همس', 'شدة', 'استفال', 'انفتاح', 'إصمات'], weight: 'light', ipa: 'k',
    confused: ['ق'], pair: 'qaf',
    error: 'Made heavy beside ق or other heavy letters.',
    tips: ['Further forward than ق.', 'The back of the tongue drops after contact; let a little breath through (hams).'],
    examples: [{ ar: 'إِيَّاكَ', tr: 'iyyāka', ref: '1:5' }, { ar: 'الْكَوْثَرَ', tr: 'al-kawthara', ref: '108:1' }],
    contact: 'velar_stop', voiced: false, continuous: false,
    selfCheck: ['Was the contact further forward than ق?', 'Did a little breath come out after it?', 'Did the vowel stay light?'],
    frameText: 'The back of the tongue closes on the soft palate, a little forward of ق.',
    status: 'draft', pending: [],
  },
  {
    id: 'dad', glyph: 'ض', name: 'ḍād', nameAr: 'ضَاد', makhraj: 8,
    sifat: ['جهر', 'رخاوة', 'استعلاء', 'إطباق', 'إصمات', 'استطالة'], weight: 'heaviest',
    confused: ['د', 'ظ'], pair: 'dal',
    error: 'Becomes د, ظ, z or English d.',
    tips: ['Press one or both sides of the tongue along the upper molars.', 'Raise the tongue body (iṭbāq), voice on.', 'Let the sound stretch along the side before release. Don\'t cut it short like د.'],
    examples: [{ ar: 'الضَّالِّينَ', tr: 'aḍ-ḍāllīna', ref: '1:7' }, { ar: 'الْمَغْضُوبِ', tr: 'al-maghḍūbi', ref: '1:7' }],
    contact: 'lateral_molar', voiced: true, continuous: true,
    selfCheck: ['Did the side of your tongue press on the upper molars?', 'Was your tongue body raised?', 'Did the sound stretch, not stop short like د?'],
    frameText: 'The side of the tongue presses along the upper molars (out of this side cut, shown dashed), with the tongue body raised.',
    status: 'draft', pending: ['ṣifāt: رخاوة and استطالة', 'IPA hidden (Phase 3 suggestion)', 'Tongue tip position in the drawing'],
  },
  {
    id: 'ra', glyph: 'ر', name: 'rāʾ', nameAr: 'رَاء', makhraj: 11,
    sifat: ['جهر', 'توسط', 'استفال', 'انفتاح', 'إذلاق', 'انحراف', 'تكرير'], weight: 'rule', ipa: 'r / ɾ',
    confused: ['English r'],
    error: 'English r (curled, no contact) or over-rolled.',
    tips: ['The tip taps once on the gum ridge behind the upper teeth.', 'One tap: takrīr is a quality to control, not to show.', 'Pilot rule: heavy with fatḥah or ḍammah, light with kasrah.'],
    examples: [{ ar: 'رَبِّ', tr: 'rabbi', ref: '1:2', heavy: true }, { ar: 'غَيْرِ', tr: 'ghayri', ref: '1:7', heavy: false }],
    contact: 'alveolar_tap', voiced: true, continuous: false,
    selfCheck: ['Did your tongue tip touch the gum ridge?', 'Was it one tap, not a roll?', 'Did your lips stay still (no English r)?'],
    frameText: 'The tongue tip, and a little of its upper surface, taps the gum ridge behind the upper front teeth.',
    status: 'draft', pending: ['Simple rāʾ rule for the pilot', 'توسط listed in the ṣifāt'],
  },
  {
    id: 'tta', glyph: 'ط', name: 'ṭāʾ', nameAr: 'طَاء', makhraj: 12,
    sifat: ['جهر', 'شدة', 'استعلاء', 'إطباق', 'إصمات', 'قلقلة'], weight: 'heaviest',
    confused: ['ت'], pair: 'ta',
    error: 'Becomes ت or a puffy English t.',
    tips: ['Tip on the roots of the upper front teeth.', 'The whole tongue rises like a tray to the palate.', 'Firm closure, no puff of air. Qalqalah at sukun.'],
    examples: [{ ar: 'الصِّرَاطَ', tr: 'aṣ-ṣirāṭa', ref: '1:6' }, { ar: 'طَيْرًا', tr: 'ṭayran', ref: '105:3' }],
    contact: 'dental_root_raised', voiced: true, continuous: false,
    selfCheck: ['Did your whole tongue rise to the palate?', 'Was there no puff of air?', 'At sukun, did you hear a bounce?'],
    frameText: 'The tip closes on the roots of the upper front teeth and the whole tongue rises to the palate.',
    status: 'draft', pending: ['IPA hidden (Phase 3 suggestion)'],
  },
  {
    id: 'dal', glyph: 'د', name: 'dāl', nameAr: 'دَال', makhraj: 12,
    sifat: ['جهر', 'شدة', 'استفال', 'انفتاح', 'إصمات', 'قلقلة'], weight: 'light', ipa: 'd',
    confused: ['ض'], pair: 'dad',
    error: 'Flapped between vowels; no qalqalah at sukun.',
    tips: ['Tip on the roots of the upper front teeth, clean release.', 'At a stop, a small bounce: الصَّمَدْ.'],
    examples: [{ ar: 'الدِّينِ', tr: 'ad-dīni', ref: '1:4' }, { ar: 'الصَّمَدُ', tr: 'aṣ-ṣamadu', ref: '112:2' }],
    contact: 'dental_root', voiced: true, continuous: false,
    selfCheck: ['Did your tip touch the roots of the upper teeth?', 'Was the release clean?', 'At sukun, did you hear a small bounce?'],
    frameText: 'The tip closes on the roots of the upper front teeth; the tongue body stays low.',
    status: 'draft', pending: [],
  },
  {
    id: 'ta', glyph: 'ت', name: 'tāʾ', nameAr: 'تَاء', makhraj: 12,
    sifat: ['همس', 'شدة', 'استفال', 'انفتاح', 'إصمات'], weight: 'light', ipa: 't',
    confused: ['ط'], pair: 'tta',
    error: 'Made heavy next to ط or ص.',
    tips: ['Same spot as ط, but the tongue stays flat and low.', 'A light breath after it is normal (hams).'],
    examples: [{ ar: 'تَبَّتْ', tr: 'tabbat', ref: '111:1' }, { ar: 'الْمُسْتَقِيمَ', tr: 'al-mustaqīma', ref: '1:6' }],
    contact: 'dental_root', voiced: false, continuous: false,
    selfCheck: ['Did your tongue stay flat and low?', 'Did a little breath come out?', 'Did the vowel stay light?'],
    frameText: 'Same contact as ط, but the tongue body stays flat and low.',
    status: 'draft', pending: [],
  },
  {
    id: 'sad', glyph: 'ص', name: 'ṣād', nameAr: 'صَاد', makhraj: 13,
    sifat: ['همس', 'رخاوة', 'استعلاء', 'إطباق', 'إصمات', 'صفير'], weight: 'heaviest', ipa: 'sˤ',
    confused: ['س'], pair: 'sin',
    error: 'Said as س; lips rounded to fake heaviness.',
    tips: ['Start from س, then lift the tongue body to the palate.', 'Heaviness comes from the tongue, not the lips: keep lips neutral.'],
    examples: [{ ar: 'الصِّرَاطَ', tr: 'aṣ-ṣirāṭa', ref: '1:6' }, { ar: 'الصَّمَدُ', tr: 'aṣ-ṣamadu', ref: '112:2' }],
    contact: 'sibilant_low_raised', voiced: false, continuous: true,
    selfCheck: ['Did your tongue rise?', 'Were your lips neutral?', 'Did you hear a whistle?'],
    frameText: 'The tip sits near the front teeth with a narrow channel for the whistle; the tongue body rises to the palate.',
    status: 'draft', pending: ['Tongue tip: behind the lower or the upper front teeth'],
  },
  {
    id: 'sin', glyph: 'س', name: 'sīn', nameAr: 'سِين', makhraj: 13,
    sifat: ['همس', 'رخاوة', 'استفال', 'انفتاح', 'إصمات', 'صفير'], weight: 'light', ipa: 's',
    confused: ['ص', 'ث'], pair: 'sad',
    error: 'Lisped toward ث, or made heavy next to ص.',
    tips: ['Tip near the lower front teeth, teeth almost closed.', 'A clear whistle (ṣafīr).', 'Tongue low and flat.'],
    examples: [{ ar: 'النَّاسِ', tr: 'an-nāsi', ref: '114:1' }, { ar: 'الْمُسْتَقِيمَ', tr: 'al-mustaqīma', ref: '1:6' }],
    contact: 'sibilant_low', voiced: false, continuous: true,
    selfCheck: ['Were your teeth almost closed?', 'Did you hear a clear whistle?', 'Did your tongue stay low?'],
    frameText: 'The tip sits near the front teeth with a narrow channel; the tongue body stays low.',
    status: 'draft', pending: ['Tongue tip: behind the lower or the upper front teeth'],
  },
  {
    id: 'zza', glyph: 'ظ', name: 'ẓāʾ', nameAr: 'ظَاء', makhraj: 14,
    sifat: ['جهر', 'رخاوة', 'استعلاء', 'إطباق', 'إصمات'], weight: 'heaviest', ipa: 'ðˤ',
    confused: ['ذ', 'English z'], pair: 'dhal',
    error: 'Becomes English z or ض.',
    tips: ['Tip to the edges of the upper front teeth (just visible).', 'Tongue body raised, voice on.'],
    examples: [{ ar: 'ظَهْرَكَ', tr: 'ẓahraka', ref: '94:3' }, { ar: 'الْعَظِيمُ', tr: 'al-ʿaẓīmu', ref: '2:255' }],
    contact: 'interdental_raised', voiced: true, continuous: true,
    selfCheck: ['Was your tongue tip just visible at the teeth?', 'Was your tongue body raised?', 'Was your voice on?'],
    frameText: 'The tip touches the edges of the upper front teeth; the tongue body rises.',
    status: 'draft', pending: [],
  },
  {
    id: 'dhal', glyph: 'ذ', name: 'dhāl', nameAr: 'ذَال', makhraj: 14,
    sifat: ['جهر', 'رخاوة', 'استفال', 'انفتاح', 'إصمات'], weight: 'light', ipa: 'ð',
    confused: ['ظ', 'English z'], pair: 'zza',
    error: 'Becomes z or d.',
    tips: ['Tip to the edges of the upper front teeth, like "th" in "this".', 'Tongue stays low.'],
    examples: [{ ar: 'الَّذِينَ', tr: 'alladhīna', ref: '1:7' }, { ar: 'ذَٰلِكَ', tr: 'dhālika', ref: '2:2' }],
    contact: 'interdental', voiced: true, continuous: true,
    selfCheck: ['Was your tongue tip at the edge of the upper teeth?', 'Did your tongue stay low?', 'Was your voice on?'],
    frameText: 'The tip touches the edges of the upper front teeth; the tongue body stays low.',
    status: 'draft', pending: [],
  },
]

export const byId = (id: string) => LETTERS.find((l) => l.id === id)
export const byGlyph = (g: string) => LETTERS.find((l) => l.glyph === g)

export function areaOf(l: Letter): (typeof AREA_ORDER)[number] {
  if (l.makhraj <= 4) return 'Throat'
  if (l.makhraj <= 7) return 'Back of tongue'
  if (l.makhraj === 8) return 'Side of tongue'
  return 'Tip of tongue'
}

export const isHeavy = (l: Letter) => l.weight === 'heavy' || l.weight === 'heaviest'

// The 7 practice sounds per letter (Phase 3 audio plan)
export type ClipKey = 'sukun' | 'alif' | 'fatha' | 'kasra' | 'damma' | 'word1' | 'word2'
export const CLIP_KEYS: ClipKey[] = ['sukun', 'alif', 'fatha', 'kasra', 'damma', 'word1', 'word2']

export interface Clip { key: ClipKey; ar: string; label: string; vowel: 'fatha' | 'alif' | 'kasra' | 'damma' | 'hold'; heavy: boolean; isWord: boolean }

export function clipsFor(l: Letter): Clip[] {
  const g = l.glyph
  const heavyLetter = isHeavy(l)
  // rāʾ follows the pilot rule: heavy with fatḥah/ḍammah (and after fatḥah at sukun), light with kasrah
  const h = (v: string) => (l.weight === 'rule' ? v !== 'kasra' : heavyLetter)
  return [
    { key: 'sukun', ar: `أَ${g}ْ`, label: 'with sukun', vowel: 'hold', heavy: h('sukun'), isWord: false },
    { key: 'alif', ar: `${g}َا`, label: 'with alif', vowel: 'alif', heavy: h('alif'), isWord: false },
    { key: 'fatha', ar: `${g}َ`, label: 'fatḥah', vowel: 'fatha', heavy: h('fatha'), isWord: false },
    { key: 'kasra', ar: `${g}ِ`, label: 'kasrah', vowel: 'kasra', heavy: h('kasra'), isWord: false },
    { key: 'damma', ar: `${g}ُ`, label: 'ḍammah', vowel: 'damma', heavy: h('damma'), isWord: false },
    { key: 'word1', ar: l.examples[0].ar, label: l.examples[0].ref, vowel: 'fatha', heavy: l.examples[0].heavy ?? h('word'), isWord: true },
    { key: 'word2', ar: l.examples[1].ar, label: l.examples[1].ref, vowel: 'kasra', heavy: l.examples[1].heavy ?? h('word'), isWord: true },
  ]
}

export const SIFAT_INFO: Record<string, { tr: string; en: string; opposite?: string }> = {
  'جهر': { tr: 'jahr', en: 'The breath is held back when the letter is said, so the sound is strong and voiced.', opposite: 'همس' },
  'همس': { tr: 'hams', en: 'Breath flows out with the letter, so you hear a soft breathiness.', opposite: 'جهر' },
  'شدة': { tr: 'shiddah', en: 'The sound is fully blocked at the makhraj, then released: it cannot be stretched.', opposite: 'رخاوة' },
  'رخاوة': { tr: 'rakhāwah', en: 'The sound flows on through the makhraj and can be stretched.', opposite: 'شدة' },
  'توسط': { tr: 'tawassuṭ', en: 'In between: the sound is neither fully blocked nor fully flowing.' },
  'استعلاء': { tr: 'istiʿlāʾ', en: 'The back of the tongue rises toward the roof of the mouth, which makes the letter heavy.', opposite: 'استفال' },
  'استفال': { tr: 'istifāl', en: 'The tongue stays low, away from the roof of the mouth, which keeps the letter light.', opposite: 'استعلاء' },
  'إطباق': { tr: 'iṭbāq', en: 'The tongue body presses up and covers the palate like a lid: the heaviest letters.', opposite: 'انفتاح' },
  'انفتاح': { tr: 'infitāḥ', en: 'The tongue stays apart from the palate, with space between them.', opposite: 'إطباق' },
  'إذلاق': { tr: 'idhlāq', en: 'Said easily from the tip of the tongue or the lips.', opposite: 'إصمات' },
  'إصمات': { tr: 'iṣmāt', en: 'Not one of the easy tip-and-lip letters; said with more effort.', opposite: 'إذلاق' },
  'قلقلة': { tr: 'qalqalah', en: 'A small bounce or echo when the letter has sukun.' },
  'صفير': { tr: 'ṣafīr', en: 'A whistle-like sound as air passes through a narrow channel.' },
  'استطالة': { tr: 'istiṭālah', en: 'The sound stretches along the side of the tongue from back to front.' },
  'انحراف': { tr: 'inḥirāf', en: 'The sound leans away from its makhraj (toward another).' },
  'تكرير': { tr: 'takrīr', en: 'The tongue tip tends to repeat (roll). It is controlled, not shown.' },
}

// Arabic names copied from the Phase 3 table only; blanks were not given there and are left for Ahmed.
export const MAKHARIJ: Record<number, { ar: string; en: string; letters: string }> = {
  1: { ar: 'الجَوْف', en: 'The open space of the mouth and throat', letters: 'ا و ي (madd)' },
  2: { ar: 'أقصى الحلق', en: 'Deepest part of the throat', letters: 'ء ه' },
  3: { ar: 'وسط الحلق', en: 'Middle of the throat', letters: 'ع ح' },
  4: { ar: 'أدنى الحلق', en: 'Part of the throat nearest the mouth', letters: 'غ خ' },
  5: { ar: 'أقصى اللسان', en: 'Deepest back of the tongue with the soft palate', letters: 'ق' },
  6: { ar: '', en: 'Back of the tongue, a little forward of ق', letters: 'ك' },
  7: { ar: 'وسط اللسان', en: 'Middle of the tongue with the hard palate', letters: 'ج ش ي' },
  8: { ar: 'حافة اللسان', en: 'Side of the tongue with the upper molars', letters: 'ض' },
  9: { ar: '', en: 'Front side edges of the tongue with the upper gums', letters: 'ل' },
  10: { ar: '', en: 'Tip of the tongue, just below ل', letters: 'ن' },
  11: { ar: '', en: 'Tip of the tongue and a little of its upper surface, near ن', letters: 'ر' },
  12: { ar: 'أصول الثنايا العليا', en: 'Tip of the tongue with the roots of the upper front teeth', letters: 'ط د ت' },
  13: { ar: 'فُوَيْقَ الثنايا السفلى', en: 'Tip of the tongue just above the lower front teeth (pending review)', letters: 'ص س ز' },
  14: { ar: '', en: 'Tip of the tongue with the edges of the upper front teeth', letters: 'ظ ذ ث' },
  15: { ar: '', en: 'Inside of the lower lip with the edges of the upper front teeth', letters: 'ف' },
  16: { ar: 'الشفتان', en: 'Both lips', letters: 'ب م و' },
  17: { ar: 'الخيشوم', en: 'The nasal cavity', letters: 'ghunnah (غُنَّة)' },
}
