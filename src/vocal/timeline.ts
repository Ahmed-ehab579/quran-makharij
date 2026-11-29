import { CONTACTS, Pose, Pt, REST, VOWELS, lerpPose, lerpPt, makeHeavy } from './geometry'
import type { Clip, Letter } from '../data/letters'

// ---------------------------------------------------------------------------
// The animation is a list of timed keyframes (seconds). Timing comes from the
// real recording: the app finds where the voice starts and stops, and puts the
// contact exactly on the sound. The tongue moves as a chain: the part doing the
// work leads, the rest follows a moment later, so it bends instead of sliding.
// ---------------------------------------------------------------------------

export interface AudioTiming { onset: number; offset: number; duration: number }
export interface Key { t: number; pose: Pose; flowing: boolean; label?: string }
export interface Track { keys: Key[]; total: number; audioStart: number; focus: number }

/** Silence before the voice, so the tongue can get into position first */
export const LEAD = 0.45
const TAIL = 0.35

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

/** Which tongue point leads the movement (0 = tip … 8 = root) */
const FOCUS: Record<string, number> = {
  glottal_stop: -1, glottal_open: -1, pharyngeal: 7, uvular_narrow: 6, uvular_stop: 5, velar_stop: 5,
  lateral_molar: 3, alveolar_tap: 0, dental_root: 0, dental_root_raised: 0, sibilant_low: 0,
  sibilant_low_raised: 0, interdental: 0, interdental_raised: 0,
}

export function contactPose(l: Letter, heavy: boolean, heavyAmount = 1): Pose {
  let c = CONTACTS[l.contact]
  if (l.weight === 'rule' && heavy) c = makeHeavy(c, heavyAmount)
  const glottis = l.contact === 'glottal_stop' ? 0 : l.voiced ? 0.15 : 0.85
  return { ...c, voice: l.voiced && l.contact !== 'glottal_stop' ? 1 : 0, glottis, velum: 1 }
}

export function vowelPose(vowel: string, heavy: boolean, heavyAmount = 1): Pose {
  const v = { ...(VOWELS[vowel] ?? VOWELS.fatha), voice: 1, glottis: 0.15, velum: 1 }
  return heavy ? makeHeavy(v, heavyAmount) : v
}

const PREP: Pose = { ...REST, velum: 1, glottis: 0.6 } // breath in, soft palate up, ready

export function buildTrack(l: Letter, clip: Clip, a: AudioTiming): Track {
  const heavyAmt = clip.vowel === 'kasra' ? 0.55 : 1
  const contact = contactPose(l, clip.heavy, heavyAmt)
  const flowC = l.continuous
  const on = LEAD + a.onset
  const off = LEAD + a.offset
  const end = LEAD + a.duration + TAIL
  const span = Math.max(0.15, off - on)
  const approach = lerpPose(PREP, contact, 0.7)
  const focus = FOCUS[l.contact] ?? 0
  let keys: Key[]

  if (clip.key === 'sukun') {
    // أَ + letter with sukun: the vowel sounds first, then the letter closes and is held
    const v = vowelPose('fatha', clip.heavy, 0.6)
    const tc = on + Math.min(0.3, Math.max(0.1, span * 0.35))
    keys = [
      { t: 0, pose: REST, flowing: false, label: 'Rest' },
      { t: on - 0.2, pose: PREP, flowing: false },
      { t: on, pose: v, flowing: true },
      { t: tc - 0.06, pose: lerpPose(v, contact, 0.75), flowing: true, label: 'Approach' },
      { t: tc, pose: contact, flowing: flowC, label: 'Contact' },
      { t: Math.max(tc + 0.05, off - 0.02), pose: contact, flowing: flowC },
      { t: Math.min(end, off + 0.18), pose: lerpPose(contact, REST, 0.6), flowing: false, label: 'Release' },
      { t: end, pose: REST, flowing: false },
    ]
  } else if (clip.isWord) {
    // Words: show this letter's movement inside the word (approximate position)
    const v = vowelPose(clip.vowel, clip.heavy, heavyAmt)
    const tc = on + span * 0.3
    keys = [
      { t: 0, pose: REST, flowing: false, label: 'Rest' },
      { t: on, pose: vowelPose('fatha', clip.heavy, 0.5), flowing: true },
      { t: tc - 0.1, pose: approach, flowing: true, label: 'Approach' },
      { t: tc, pose: contact, flowing: flowC, label: 'Contact' },
      { t: tc + (flowC ? 0.16 : 0.08), pose: contact, flowing: flowC },
      { t: tc + 0.3, pose: v, flowing: true, label: 'Release' },
      { t: off, pose: v, flowing: true },
      { t: end, pose: REST, flowing: false },
    ]
  } else {
    // letter + vowel: contact lands on the start of the sound, then opens into the vowel
    const v = vowelPose(clip.vowel, clip.heavy, heavyAmt)
    const hold = flowC ? Math.min(0.2, span * 0.3) : 0.07
    const rel = on + hold + Math.min(0.16, span * 0.25)
    keys = [
      { t: 0, pose: REST, flowing: false, label: 'Rest' },
      { t: Math.max(0.1, on - 0.3), pose: PREP, flowing: false },
      { t: on - 0.1, pose: approach, flowing: false, label: 'Approach' },
      { t: on, pose: contact, flowing: flowC, label: 'Contact' },
      { t: on + hold, pose: contact, flowing: flowC },
      { t: rel, pose: v, flowing: true, label: 'Release' },
      { t: Math.max(rel + 0.05, off), pose: v, flowing: true },
      { t: end, pose: REST, flowing: false },
    ]
  }
  // keep times increasing
  for (let i = 1; i < keys.length; i++) if (keys[i].t <= keys[i - 1].t) keys[i].t = keys[i - 1].t + 0.02
  return { keys, total: keys[keys.length - 1].t, audioStart: LEAD, focus }
}

function at(keys: Key[], t: number): { pose: Pose; flowing: boolean } {
  if (t <= keys[0].t) return keys[0]
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i].t) {
      const a = keys[i - 1], b = keys[i]
      const u = easeInOut((t - a.t) / (b.t - a.t))
      return { pose: lerpPose(a.pose, b.pose, u), flowing: u < 0.5 ? a.flowing : b.flowing }
    }
  }
  return keys[keys.length - 1]
}

/** Pose at time t. Tongue points away from the working part follow with a small delay. */
export function sample(track: Track, t: number): { pose: Pose; flowing: boolean } {
  const base = at(track.keys, t)
  if (track.focus < 0) return base
  const tongue: Pt[] = base.pose.tongue.map((_, i) => {
    const lag = Math.abs(i - track.focus) * 0.018
    return lag === 0 ? base.pose.tongue[i] : at(track.keys, t - lag).pose.tongue[i]
  })
  // slight smoothing between neighbours keeps the surface soft
  const smooth = tongue.map((p, i) => (i === 0 || i === tongue.length - 1 ? p : lerpPt(p, lerpPt(tongue[i - 1], tongue[i + 1], 0.5), 0.12)))
  return { pose: { ...base.pose, tongue: smooth }, flowing: base.flowing }
}

export function keyframeTimes(track: Track) {
  return track.keys.filter((k) => k.label).map((k) => ({ label: k.label!, t: k.t }))
}

/** Mini tongue-back pose for a syllable in the trainer. */
export function trainerPose(heavy: boolean): Pose {
  return vowelPose('alif', heavy)
}
