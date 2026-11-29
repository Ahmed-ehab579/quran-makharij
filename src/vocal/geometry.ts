// Geometry of the 2D side cross-section (midsagittal view, face looking left).
// All coordinates live in a 400 x 440 SVG viewBox. Everything here is drawn
// in code by the app, so there is no third-party artwork to licence.

export type Pt = [number, number]

/** One articulatory pose. The app animates by blending between poses. */
export interface Pose {
  /** Upper surface of the tongue, 9 points from tip to root, in absolute coordinates. */
  tongue: Pt[]
  /** Jaw opening in degrees (0 = teeth together). */
  jaw: number
  /** Soft palate: 0 = lowered (air can pass through the nose), 1 = raised (nose closed). */
  velum: number
  /** Glottis: 0 = closed tight, 1 = wide open. */
  glottis: number
  /** Vocal fold vibration: 0 = none, 1 = buzzing. */
  voice: number
  /** Lip rounding / protrusion: 0 = neutral, 1 = rounded. */
  lips: number
  /** Epiglottis / tongue-root pull toward the back throat wall: 0 = rest, 1 = retracted. */
  epi: number
}

export const JAW_CENTER: Pt = [250, 160]

export function rotate(p: Pt, deg: number, c: Pt = JAW_CENTER): Pt {
  const a = (-deg * Math.PI) / 180
  const dx = p[0] - c[0]
  const dy = p[1] - c[1]
  return [c[0] + dx * Math.cos(a) - dy * Math.sin(a), c[1] + dx * Math.sin(a) + dy * Math.cos(a)]
}

/** Rotate a point by a fraction (weight) of the jaw angle. */
export function jawPt(p: Pt, jaw: number, w = 1): Pt {
  return rotate(p, jaw * w)
}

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

/** Floor of the mouth under the tongue (moves with the jaw). [point, jaw weight] */
export const TONGUE_FLOOR: [Pt, number][] = [
  [[234, 294], 0.15],
  [[200, 288], 0.5],
  [[150, 272], 0.8],
  [[110, 256], 1],
  [[86, 244], 1],
  [[77, 234], 1],
]

/** Tongue outline: upper surface (pose) + floor (jaw). */
export function tonguePath(pose: Pose): string {
  const floor = TONGUE_FLOOR.map(([p, w]) => jawPt(p, pose.jaw, w))
  return smoothPath([...pose.tongue, ...floor], true, 0.45)
}

// ---------------------------------------------------------------------------
// Poses. Tongue points: tip, blade, front, mid, dorsum, back, backlow, root1, root2
// ---------------------------------------------------------------------------

const base = { velum: 1, glottis: 0.5, voice: 0, lips: 0, epi: 0 }

export const REST: Pose = {
  ...base,
  velum: 0.15,
  glottis: 0.8,
  jaw: 2,
  tongue: [[77, 224], [90, 215], [110, 205], [138, 197], [170, 193], [200, 198], [222, 213], [236, 238], [240, 266]],
}

/** Tongue back raised toward the soft palate: the heavy (tafkhim) cue. */
export function makeHeavy(p: Pose, amount = 1): Pose {
  const lift: Pt[] = [[0, 0], [0, 0], [0, -2], [0, -5], [2, -11], [4, -14], [6, -10], [6, -4], [4, 0]]
  return { ...p, tongue: p.tongue.map((q, i) => [q[0] + lift[i][0] * amount, q[1] + lift[i][1] * amount]) }
}

/** Vowel targets after the release. */
export const VOWELS: Record<string, Pose> = {
  fatha: { ...base, jaw: 8, tongue: [[80, 230], [94, 222], [114, 213], [142, 205], [172, 202], [202, 206], [224, 220], [236, 242], [240, 268]] },
  alif: { ...base, jaw: 10, tongue: [[81, 234], [95, 226], [115, 217], [143, 209], [173, 206], [203, 209], [225, 222], [237, 243], [240, 268]] },
  kasra: { ...base, jaw: 4, tongue: [[78, 225], [90, 212], [108, 199], [134, 189], [164, 188], [196, 196], [220, 214], [234, 240], [240, 266]] },
  damma: { ...base, jaw: 5, lips: 1, tongue: [[80, 228], [94, 221], [114, 211], [142, 202], [174, 196], [204, 197], [228, 210], [242, 236], [244, 266]] },
  hold: REST,
}

/** Contact (closure / narrowing) pose for each articulation type. */
export const CONTACTS: Record<string, Pose> = {
  // ء: glottis shut tight, mouth neutral
  glottal_stop: { ...base, jaw: 5, glottis: 0, tongue: REST.tongue },
  // ه: glottis open, air flows freely
  glottal_open: { ...base, jaw: 5, glottis: 1, tongue: REST.tongue },
  // ع ح: middle of the throat narrows (tongue root + epiglottis pulled back)
  pharyngeal: {
    ...base, jaw: 5, epi: 1,
    tongue: [[78, 226], [92, 218], [112, 209], [140, 201], [172, 199], [204, 204], [232, 220], [254, 244], [258, 268]],
  },
  // غ خ: tongue back rises toward the uvula and the top of the throat, without touching
  uvular_narrow: {
    ...base, jaw: 5,
    tongue: [[79, 226], [92, 218], [112, 208], [140, 198], [172, 190], [206, 184], [236, 186], [252, 206], [250, 244]],
  },
  // ق: deepest back of tongue closes against the soft palate / uvula area
  uvular_stop: {
    ...base, jaw: 4,
    tongue: [[79, 225], [92, 217], [112, 206], [140, 194], [174, 184], [208, 177], [232, 180], [250, 200], [248, 240]],
  },
  // ك: back of tongue closes a little further forward, on the soft palate
  velar_stop: {
    ...base, jaw: 3,
    tongue: [[78, 224], [91, 214], [110, 201], [138, 186], [170, 176], [200, 171], [222, 180], [238, 206], [242, 246]],
  },
  // ض: sides of tongue along the upper molars, tongue body raised (itbaq)
  lateral_molar: {
    ...base, jaw: 3,
    tongue: [[76, 222], [90, 208], [108, 193], [136, 180], [168, 174], [200, 175], [226, 188], [244, 214], [246, 250]],
  },
  // ر: tip (and a little of its upper surface) taps the gum ridge
  alveolar_tap: {
    ...base, jaw: 4,
    tongue: [[88, 194], [100, 196], [116, 202], [140, 199], [170, 196], [200, 200], [222, 214], [236, 238], [240, 266]],
  },
  // ت د: tip on the roots of the upper front teeth, tongue body low
  dental_root: {
    ...base, jaw: 3,
    tongue: [[79, 199], [92, 202], [112, 204], [140, 199], [170, 196], [200, 200], [222, 214], [236, 238], [240, 266]],
  },
  // ط: same tip contact, whole tongue raised like a tray to the palate (itbaq)
  dental_root_raised: {
    ...base, jaw: 3,
    tongue: [[79, 199], [90, 193], [106, 185], [132, 175], [164, 170], [196, 171], [222, 182], [242, 208], [246, 248]],
  },
  // س: tip near the lower front teeth, narrow channel, teeth almost closed
  sibilant_low: {
    ...base, jaw: 1,
    tongue: [[70, 214], [82, 203], [100, 196], [130, 194], [164, 194], [198, 199], [222, 214], [236, 238], [240, 266]],
  },
  // ص: same tip, tongue body raised (itbaq)
  sibilant_low_raised: {
    ...base, jaw: 1,
    tongue: [[70, 214], [82, 202], [100, 192], [130, 178], [164, 172], [196, 173], [222, 184], [242, 210], [246, 248]],
  },
  // ذ: tip to the edges of the upper front teeth
  interdental: {
    ...base, jaw: 4,
    tongue: [[60, 217], [74, 213], [96, 208], [128, 200], [164, 196], [198, 200], [222, 214], [236, 238], [240, 266]],
  },
  // ظ: same tip, tongue body raised (itbaq)
  interdental_raised: {
    ...base, jaw: 4,
    tongue: [[60, 217], [74, 212], [96, 202], [128, 184], [162, 174], [196, 174], [222, 186], [242, 210], [246, 248]],
  },
}

// ---------------------------------------------------------------------------
// The 17 makharij zones (Ibn al-Jazari), placed on the drawing.
// ---------------------------------------------------------------------------
export interface Zone { n: number; x: number; y: number; rx: number; ry: number; dashed?: boolean }

export const ZONES: Record<number, Zone> = {
  1: { n: 1, x: 214, y: 236, rx: 16, ry: 30, dashed: true },
  2: { n: 2, x: 251, y: 334, rx: 12, ry: 7 },
  3: { n: 3, x: 258, y: 262, rx: 10, ry: 14 },
  4: { n: 4, x: 256, y: 206, rx: 10, ry: 12 },
  5: { n: 5, x: 236, y: 186, rx: 11, ry: 9 },
  6: { n: 6, x: 211, y: 175, rx: 10, ry: 8 },
  7: { n: 7, x: 148, y: 171, rx: 18, ry: 7 },
  8: { n: 8, x: 168, y: 181, rx: 30, ry: 6, dashed: true },
  9: { n: 9, x: 104, y: 186, rx: 7, ry: 6 },
  10: { n: 10, x: 92, y: 191, rx: 6, ry: 5 },
  11: { n: 11, x: 89, y: 195, rx: 7, ry: 6 },
  12: { n: 12, x: 79, y: 200, rx: 6, ry: 6 },
  13: { n: 13, x: 69, y: 213, rx: 6, ry: 6 },
  14: { n: 14, x: 60, y: 216, rx: 5, ry: 5 },
  15: { n: 15, x: 52, y: 221, rx: 6, ry: 6 },
  16: { n: 16, x: 42, y: 214, rx: 6, ry: 9 },
  17: { n: 17, x: 120, y: 150, rx: 40, ry: 12, dashed: true },
}
