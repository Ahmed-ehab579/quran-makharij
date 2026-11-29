// Heavy/light transition trainer. SOURCE: Phase 3 draft, section 4.
// Steps 3 and 4 items are generated syllables (not Quranic text) and are drafts.

export interface Syl { ar: string; heavy: boolean }
export interface Item { id: string; syl: Syl[]; ref?: string }
export type StepType = 'listen' | 'repeat' | 'record'
export interface Step { n: number; title: string; hint: string; type: StepType; items: Item[] }
export interface Pattern { id: string; name: string; cue: string; shape: boolean[]; steps: Step[] }

// heavy / light pairs (Phase 3)
const PAIRS: [string, string][] = [['ص', 'س'], ['ط', 'ت'], ['ظ', 'ذ'], ['ض', 'د'], ['ق', 'ك']]
const F = 'َ' // fatḥah
const K = 'ِ' // kasrah
const D = 'ُ' // ḍammah
const A = F + 'ا'

const s = (g: string, v: string, heavy: boolean): Syl => ({ ar: g + v, heavy })

function chain(shape: boolean[], pair: [string, string], v: string): Syl[] {
  return shape.map((h) => s(h ? pair[0] : pair[1], v, h))
}

const WORDS: Record<string, [string, string][]> = {
  hl: [['قُلْ', '112:1'], ['الضَّالِّينَ', '1:7'], ['الصَّمَدُ', '112:2'], ['الْخَنَّاسِ', '114:4'], ['ظَهْرَكَ', '94:3']],
  lh: [['الْفَلَقِ', '113:1'], ['الْمَغْضُوبِ', '1:7'], ['الْمُسْتَقِيمَ', '1:6'], ['الْعَظِيمُ', '2:255'], ['وَالضُّحَىٰ', '93:1']],
  hlh: [['خَلَقَ', '96:1'], ['صَدَقَ', '3:95'], ['الْخَالِقُ', '59:24'], ['طَيْرًا', '105:3']],
  lhl: [['أَطِيعُوا', '4:59'], ['يَقُولُ', '2:8'], ['لِّلْمُطَفِّفِينَ', '83:1'], ['تَصْلَىٰ', '88:4']],
}

// Mixed-letter syllables for step 4 (Phase 3 gives قَ‑لَ and طَ‑مَ as the model)
const MIXED: Record<string, [string, string][]> = {
  hl: [['ق', 'ل'], ['ط', 'م'], ['ص', 'ن'], ['ظ', 'ب'], ['خ', 'ف']],
  lh: [['ل', 'ق'], ['م', 'ط'], ['ن', 'ص'], ['ب', 'ظ'], ['ف', 'خ']],
  hlh: [['ق', 'ل'], ['ط', 'م'], ['ص', 'ن'], ['ظ', 'ب'], ['خ', 'ف']],
  lhl: [['ل', 'ق'], ['م', 'ط'], ['ن', 'ص'], ['ب', 'ظ'], ['ف', 'خ']],
}

function build(id: string, name: string, cue: string, shape: boolean[]): Pattern {
  const longV = PAIRS.map((p, i) => ({ id: `${id}-2-${i}`, syl: chain(shape, p, A) }))
  const vowels = [F, D, K, F, D]
  const changeV = PAIRS.map((p, i) => ({ id: `${id}-3-${i}`, syl: chain(shape, p, vowels[i]) }))
  const mixed = MIXED[id].map(([a, b], i) => {
    const heavyG = shape[0] ? a : b
    const lightG = shape[0] ? b : a
    return { id: `${id}-4-${i}`, syl: shape.map((h) => s(h ? heavyG : lightG, F, h)) }
  })
  const words = WORDS[id].map(([w, ref], i) => ({ id: `${id}-5-${i}`, syl: [{ ar: w, heavy: false }], ref }))
  return {
    id, name, cue, shape,
    steps: [
      { n: 1, title: 'Hear it', hint: 'Which one is said correctly?', type: 'listen', items: longV.map((x) => ({ ...x, id: x.id.replace('-2-', '-1-') })) },
      { n: 2, title: 'Long vowel pairs', hint: 'The alif shows the weight most clearly.', type: 'repeat', items: longV },
      { n: 3, title: 'Change the vowel', hint: 'Kasrah is the hardest: the heavy letter is still heavy, just less.', type: 'repeat', items: changeV },
      { n: 4, title: 'Mixed letters', hint: 'No matched partner to lean on.', type: 'repeat', items: mixed },
      { n: 5, title: 'Quranic words', hint: 'Slow first, then normal speed.', type: 'repeat', items: words },
      { n: 6, title: 'Record and compare', hint: 'Did the vowel after the light letter stay thin?', type: 'record', items: words },
    ],
  }
}

export const PATTERNS: Pattern[] = [
  build('hl', 'Heavy then light', 'Drop the back of the tongue at once after the heavy letter.', [true, false]),
  build('lh', 'Light then heavy', 'Lift the back of the tongue before the heavy letter starts, not on its vowel.', [false, true]),
  build('hlh', 'Heavy, light, heavy', 'Down, then straight back up; the middle letter stays thin.', [true, false, true]),
  build('lhl', 'Light, heavy, light', "Up for one letter only, then drop; don't let the heavy spread both ways.", [false, true, false]),
]

export const patternById = (id: string) => PATTERNS.find((p) => p.id === id)
