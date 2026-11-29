import { CONTACTS, Pose, REST, VOWELS, lerpPose, makeHeavy } from './geometry'
import type { Clip, Letter } from '../data/letters'

export const KEYFRAMES = [
  { label: 'Rest', at: 0 },
  { label: 'Approach', at: 0.25 },
  { label: 'Contact', at: 0.45 },
  { label: 'Release', at: 0.75 },
] as const

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

export function contactPose(l: Letter, heavy: boolean, heavyAmount = 1): Pose {
  let c = CONTACTS[l.contact]
  if (l.weight === 'rule' && heavy) c = makeHeavy(c, heavyAmount)
  const glottis = l.contact === 'glottal_stop' ? 0 : l.voiced ? 0.15 : 0.85
  return { ...c, voice: l.voiced && l.contact !== 'glottal_stop' ? 1 : 0, glottis, velum: 1 }
}

export function vowelPose(vowel: string, heavy: boolean, heavyAmount = 1): Pose {
  const v = { ...VOWELS[vowel] ?? VOWELS.fatha, voice: 1, glottis: 0.15, velum: 1 }
  return heavy ? makeHeavy(v, heavyAmount) : v
}

interface Track { t: number; pose: Pose; flowing: boolean }

export function buildTrack(l: Letter, clip: Clip): Track[] {
  const heavyAmt = clip.vowel === 'kasra' ? 0.55 : 1
  const contact = contactPose(l, clip.heavy, heavyAmt)
  const flowC = l.continuous
  const approach = lerpPose(REST, contact, 0.6)
  if (clip.key === 'sukun') {
    // أَ + letter with sukun: short vowel first, then the letter is held
    const a = vowelPose('fatha', clip.heavy, 0.6)
    return [
      { t: 0, pose: REST, flowing: false },
      { t: 0.2, pose: a, flowing: true },
      { t: 0.45, pose: contact, flowing: flowC },
      { t: 0.78, pose: contact, flowing: flowC },
      { t: 1, pose: REST, flowing: false },
    ]
  }
  const v = vowelPose(clip.vowel, clip.heavy, heavyAmt)
  return [
    { t: 0, pose: REST, flowing: false },
    { t: 0.25, pose: approach, flowing: false },
    { t: 0.45, pose: contact, flowing: flowC },
    { t: 0.58, pose: contact, flowing: flowC },
    { t: 0.75, pose: v, flowing: true },
    { t: 0.9, pose: v, flowing: true },
    { t: 1, pose: REST, flowing: false },
  ]
}

export function sample(track: Track[], p: number): { pose: Pose; flowing: boolean } {
  if (p <= 0) return { pose: track[0].pose, flowing: track[0].flowing }
  for (let i = 1; i < track.length; i++) {
    if (p <= track[i].t) {
      const a = track[i - 1], b = track[i]
      const local = (p - a.t) / (b.t - a.t || 1)
      return { pose: lerpPose(a.pose, b.pose, ease(local)), flowing: local < 0.5 ? a.flowing : b.flowing }
    }
  }
  const last = track[track.length - 1]
  return { pose: last.pose, flowing: last.flowing }
}

/** Mini tongue-back pose for a syllable in the trainer. */
export function trainerPose(heavy: boolean): Pose {
  return vowelPose('alif', heavy)
}
