// Geometry of the side cross-section. The background is Gray's Anatomy (1918)
// fig. 994, public domain, tinted (public/head-bg.jpg, made by tools/make_background.py).
// Coordinates are in the original 600 x 861 picture's pixels; the face looks RIGHT.
// The app draws the moving parts (tongue, soft palate, glottis) on top.

export type Pt = [number, number]

/** One articulatory pose. The app animates by blending between poses. */
export interface Pose {
  /** Upper surface of the tongue, 9 points from tip to root. */
  tongue: Pt[]
  /** Jaw opening (kept for future use; the background jaw does not move). */
  jaw: number
  /** Soft palate: 0 = lowered (air can pass through the nose), 1 = raised (nose closed). */
  velum: number
  /** Glottis: 0 = closed tight, 1 = wide open. */
  glottis: number
  /** Vocal fold vibration: 0 = none, 1 = buzzing. */
  voice: number
  /** Lip rounding (not drawn on the picture yet). */
  lips: number
  /** Tongue-root pull toward the back throat wall: 0 = rest, 1 = retracted. */
  epi: number
}

export const VIEW = { x: 150, y: 90, w: 450, h: 630 }

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const lerpPt = (a: Pt, b: Pt, t: number): Pt => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  return {
    tongue: a.tongue.map((p, i) => lerpPt(p, b.tongue[i], t)),
    jaw: lerp(a.jaw, b.jaw, t),
    velum: lerp(a.velum, b.velum, t),
    glottis: lerp(a.glottis, b.glottis, t),
    voice: lerp(a.voice, b.voice, t),
    lips: lerp(a.lips, b.lips, t),
    epi: lerp(a.epi, b.epi, t),
  }
}

/** Smooth path through points (Catmull-Rom converted to cubic Bezier). */
export function smoothPath(pts: Pt[], closed = false, tension = 0.5): string {
  if (pts.length < 2) return ''
  const p = closed ? [pts[pts.length - 1], ...pts, pts[0], pts[1]] : [pts[0], ...pts, pts[pts.length - 1]]
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`
  const n = closed ? pts.length : pts.length - 1
  for (let i = 1; i <= n; i++) {
    const p0 = p[i - 1], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2]
    const t = tension / 3
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t]
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t]
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
  }
  return closed ? d + 'Z' : d
}

/** Floor of the tongue, from the root round to under the tip (fixed: it sits on the floor-of-mouth muscles). */
export const TONGUE_FLOOR: Pt[] = [[257, 500], [272, 524], [330, 536], [396, 533], [430, 512], [434, 478], [438, 444], [446, 418]]

export function tonguePath(pose: Pose): string {
  return smoothPath([...pose.tongue, ...TONGUE_FLOOR], true, 0.42)
}

/** Soft palate outline, lowered (as in the picture) and raised (sealing the nose). */
const VELUM_LOW: Pt[] = [[308, 299], [278, 304], [254, 320], [240, 348], [234, 378], [236, 394], [248, 397], [256, 372], [270, 344], [292, 328], [308, 320]]
const VELUM_HIGH: Pt[] = [[308, 299], [280, 293], [254, 296], [232, 306], [223, 319], [234, 331], [246, 344], [254, 344], [262, 333], [284, 326], [308, 320]]
export function velumPts(v: number): Pt[] {
  return VELUM_LOW.map((p, i) => lerpPt(p, VELUM_HIGH[i], v))
}

// ---------------------------------------------------------------------------
// Poses. Tongue points: tip, blade, front, mid, dorsum, back, backlow, root1, root2
// Roof of the mouth on the picture: about y 318 from x 300 to 430, gum ridge 440-455.
// ---------------------------------------------------------------------------

const base = { velum: 1, glottis: 0.5, voice: 0, lips: 0, epi: 0, jaw: 0 }

export const REST: Pose = {
  ...base, velum: 0, glottis: 0.8,
  tongue: [[454, 390], [438, 374], [412, 358], [378, 347], [342, 342], [306, 350], [278, 372], [262, 410], [258, 455]],
}

/** Back of the tongue raised toward the soft palate: the heavy (tafkhim) cue. */
export function makeHeavy(p: Pose, amount = 1): Pose {
  const lift: Pt[] = [[0, 0], [0, 0], [0, -2], [0, -6], [-2, -13], [-3, -17], [-5, -12], [-6, -5], [-4, 0]]
  return { ...p, tongue: p.tongue.map((q, i) => [q[0] + lift[i][0] * amount, Math.max(323, q[1] + lift[i][1] * amount)] as Pt) }
}

/** Vowel targets after the release. */
export const VOWELS: Record<string, Pose> = {
  fatha: { ...base, tongue: [[452, 398], [436, 388], [410, 376], [376, 366], [340, 362], [304, 368], [278, 388], [263, 420], [258, 458]] },
  alif: { ...base, tongue: [[451, 403], [435, 394], [409, 383], [375, 373], [339, 369], [303, 374], [277, 392], [262, 422], [258, 458]] },
  kasra: { ...base, tongue: [[455, 392], [441, 372], [418, 352], [386, 337], [350, 336], [312, 348], [284, 372], [266, 412], [259, 455]] },
  damma: { ...base, lips: 1, tongue: [[452, 397], [436, 387], [410, 372], [376, 359], [338, 350], [302, 352], [272, 370], [256, 408], [254, 455]] },
  hold: REST,
}

/** Contact (closure / narrowing) pose for each articulation type. */
export const CONTACTS: Record<string, Pose> = {
  glottal_stop: { ...base, glottis: 0, tongue: REST.tongue },
  glottal_open: { ...base, glottis: 1, tongue: REST.tongue },
  // ع ح: tongue root pulls back toward the back wall of the middle throat
  pharyngeal: { ...base, epi: 1, tongue: [[453, 393], [437, 381], [411, 368], [378, 357], [340, 355], [303, 362], [268, 386], [238, 424], [234, 460]] },
  // غ خ: back of tongue rises toward the uvula / top of the throat, leaving a narrow gap
  uvular_narrow: { ...base, tongue: [[452, 393], [436, 381], [411, 367], [378, 352], [341, 340], [302, 333], [268, 338], [248, 366], [248, 424]] },
  // ق: deepest back of tongue closes on the soft palate near the uvula
  uvular_stop: { ...base, tongue: [[452, 392], [436, 380], [411, 364], [378, 346], [340, 334], [300, 327], [268, 332], [246, 358], [250, 418]] },
  // ك: back of tongue closes on the soft palate, a little further forward
  velar_stop: { ...base, tongue: [[453, 390], [437, 376], [413, 357], [380, 337], [344, 325], [306, 324], [281, 334], [262, 366], [258, 424]] },
  // ض: sides of tongue on the upper molars (side, not in this cut), tongue body raised
  lateral_molar: { ...base, tongue: [[454, 388], [438, 368], [416, 346], [384, 329], [346, 323], [308, 325], [278, 340], [258, 378], [254, 430]] },
  // ر: tip (and a little of its upper surface) on the gum ridge
  alveolar_tap: { ...base, tongue: [[449, 331], [434, 334], [410, 345], [378, 350], [342, 347], [306, 354], [279, 375], [263, 411], [258, 455]] },
  // ت د: tip on the roots of the upper front teeth, body low
  dental_root: { ...base, tongue: [[457, 345], [442, 350], [414, 356], [380, 352], [343, 348], [307, 354], [279, 375], [263, 411], [258, 455]] },
  // ط: same tip, whole tongue raised like a tray to the palate
  dental_root_raised: { ...base, tongue: [[457, 345], [440, 334], [416, 326], [386, 323], [350, 322], [312, 324], [282, 335], [259, 368], [254, 428]] },
  // س: tip near the lower front teeth, narrow channel
  sibilant_low: { ...base, tongue: [[455, 390], [448, 362], [428, 349], [392, 346], [352, 346], [310, 354], [281, 376], [264, 412], [258, 455]] },
  // ص: same tip, tongue body raised
  sibilant_low_raised: { ...base, tongue: [[455, 390], [448, 360], [428, 342], [392, 327], [352, 323], [312, 325], [282, 337], [259, 371], [254, 428]] },
  // ذ: tip to the edges of the upper front teeth
  interdental: { ...base, tongue: [[474, 383], [456, 376], [430, 367], [392, 356], [351, 350], [310, 356], [281, 377], [264, 412], [258, 455]] },
  // ظ: same tip, tongue body raised
  interdental_raised: { ...base, tongue: [[474, 383], [456, 372], [430, 352], [392, 332], [352, 324], [312, 326], [282, 338], [259, 371], [254, 428]] },
}

// ---------------------------------------------------------------------------
// The 17 makharij zones (Ibn al-Jazari), placed on the picture.
// ---------------------------------------------------------------------------
export interface Zone { n: number; x: number; y: number; rx: number; ry: number; dashed?: boolean }

export const ZONES: Record<number, Zone> = {
  1: { n: 1, x: 246, y: 440, rx: 13, ry: 40, dashed: true },
  2: { n: 2, x: 300, y: 660, rx: 18, ry: 8 },
  3: { n: 3, x: 238, y: 470, rx: 10, ry: 16 },
  4: { n: 4, x: 238, y: 410, rx: 10, ry: 14 },
  5: { n: 5, x: 262, y: 337, rx: 12, ry: 9 },
  6: { n: 6, x: 302, y: 326, rx: 11, ry: 8 },
  7: { n: 7, x: 368, y: 320, rx: 20, ry: 7 },
  8: { n: 8, x: 380, y: 330, rx: 34, ry: 6, dashed: true },
  9: { n: 9, x: 431, y: 322, rx: 8, ry: 6 },
  10: { n: 10, x: 441, y: 327, rx: 7, ry: 6 },
  11: { n: 11, x: 449, y: 333, rx: 8, ry: 7 },
  12: { n: 12, x: 458, y: 346, rx: 7, ry: 7 },
  13: { n: 13, x: 457, y: 389, rx: 7, ry: 7 },
  14: { n: 14, x: 474, y: 382, rx: 6, ry: 6 },
  15: { n: 15, x: 485, y: 395, rx: 7, ry: 7 },
  16: { n: 16, x: 507, y: 386, rx: 8, ry: 12 },
  17: { n: 17, x: 420, y: 240, rx: 50, ry: 16, dashed: true },
}
