import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { CONTACTS, Pose, Pt, REST, TONGUE_FLOOR, VOWELS, jawPt, lerpPose, makeHeavy } from './vocal/geometry'

// Test page: a 3D head section built from separate drawn parts.
// px -> scene units. Face looks to +x. Origin near the middle of the mouth.
const S = 0.022
const X = (x: number) => (160 - x) * S
const Y = (y: number) => (300 - y) * S
const P = (p: Pt) => new THREE.Vector2(X(p[0]), Y(p[1]))

const canvas = document.getElementById('c') as HTMLCanvasElement
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = false
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
camera.position.set(-1, 0.4, 15)
const controls = new OrbitControls(camera, canvas)
controls.target.set(0, -0.3, 0)
controls.enableDamping = true
controls.minDistance = 4
controls.maxDistance = 30

scene.add(new THREE.HemisphereLight(0xffffff, 0xcdb8a8, 1.15))
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(4, 8, 10); scene.add(key)
const rim = new THREE.DirectionalLight(0xffd9c9, 0.8); rim.position.set(-6, 2, -8); scene.add(rim)

const root = new THREE.Group()
scene.add(root)

function slab(points: Pt[], depth: number, color: number, opts: { opacity?: number; hole?: Pt[]; z?: number; roughness?: number } = {}) {
  const shape = new THREE.Shape(points.map(P))
  if (opts.hole) shape.holes.push(new THREE.Path(opts.hole.map(P)))
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 16 })
  geo.translate(0, 0, -depth / 2 + (opts.z ?? 0))
  const mat = new THREE.MeshStandardMaterial({
    color, roughness: opts.roughness ?? 0.6, metalness: 0, side: THREE.DoubleSide,
    transparent: opts.opacity !== undefined, opacity: opts.opacity ?? 1,
  })
  const m = new THREE.Mesh(geo, mat)
  root.add(m)
  return m
}

// --- head section (the same outline and air space as the 2D drawing) ---
const OUTLINE: Pt[] = [[175, 20], [112, 30], [80, 58], [66, 96], [63, 116], [69, 128], [57, 150], [42, 170], [31, 181], [35, 189], [51, 191], [48, 199], [42, 207], [46, 213], [46, 217], [41, 225], [50, 237], [46, 254], [54, 271], [80, 287], [112, 297], [134, 308], [140, 345], [142, 440], [332, 440], [322, 330], [326, 292], [344, 240], [355, 168], [342, 92], [300, 42], [240, 21]].reverse() as Pt[]
const AIRWAY: Pt[] = [[34, 184], [52, 160], [78, 140], [120, 130], [175, 126], [225, 130], [256, 144], [267, 168], [269, 210], [270, 260], [268, 312], [264, 334], [262, 360], [240, 360], [236, 330], [232, 300], [204, 292], [152, 276], [108, 260], [80, 246], [68, 236], [56, 228], [49, 216], [49, 214], [56, 208], [64, 196], [58, 188]]
const head = slab(OUTLINE, 3.2, 0xefc9b0, { opacity: 0.42, hole: AIRWAY.slice().reverse() })

// bone: hard palate, vertebrae
slab([[60, 182], [100, 176], [150, 166], [206, 160], [208, 170], [196, 166], [160, 165], [126, 171], [102, 183], [90, 190], [82, 197], [70, 196]], 2.0, 0xefe6d8)
for (const y of [180, 214, 248, 282, 316, 350, 384]) slab([[290, y], [314, y], [314, y + 26], [290, y + 26]], 1.2, 0xe0d4bc)

// soft palate: lowered and raised shapes, blended by morphing vertices
const VELUM_LOW: Pt[] = [[206, 160], [230, 166], [244, 184], [247, 204], [240, 206], [228, 190], [208, 171]]
const VELUM_HIGH: Pt[] = [[206, 160], [236, 156], [264, 160], [256, 178], [242, 182], [226, 178], [208, 171]]
function velumShape(v: number) {
  const pts = VELUM_LOW.map((p, i) => [p[0] + (VELUM_HIGH[i][0] - p[0]) * v, p[1] + (VELUM_HIGH[i][1] - p[1]) * v] as Pt)
  return new THREE.Shape(pts.map(P))
}
const velumMat = new THREE.MeshStandardMaterial({ color: 0xe58f8b, roughness: 0.55, side: THREE.DoubleSide })
let velumMesh: THREE.Mesh | null = null
function setVelum(v: number) {
  if (velumMesh) { root.remove(velumMesh); velumMesh.geometry.dispose() }
  const g = new THREE.ExtrudeGeometry(velumShape(v), { depth: 1.8, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 12 })
  g.translate(0, 0, -0.9)
  velumMesh = new THREE.Mesh(g, velumMat)
  root.add(velumMesh)
}

// teeth
const toothMat = new THREE.MeshStandardMaterial({ color: 0xfffdf6, roughness: 0.25 })
function teeth(x: number, y: number, tilt: number) {
  const g = new THREE.Group()
  for (let i = -3; i <= 3; i++) {
    const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.38, 6, 12), toothMat)
    const a = (i / 3) * 0.75
    t.position.set(Math.sin(a) * -0.2, 0, Math.cos(a) * 0.95 * (i === 0 ? 1 : 1) - 0.0)
    t.position.set(0, 0, i * 0.3)
    t.scale.set(0.8, 1, 1)
    g.add(t)
  }
  g.position.set(X(x), Y(y), 0)
  g.rotation.z = tilt
  root.add(g)
}
teeth(66, 205, 0.18)
teeth(70, 224, -0.12)

// lips
const lipMat = new THREE.MeshStandardMaterial({ color: 0xd98a86, roughness: 0.45 })
for (const [x, y] of [[47, 206], [45, 224]] as Pt[]) {
  const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.4, 8, 16), lipMat)
  l.position.set(X(x), Y(y), 0); l.rotation.x = Math.PI / 2; l.scale.set(1, 1, 1.0)
  root.add(l)
}

// vocal folds + cartilage ring
const foldMat = new THREE.MeshStandardMaterial({ color: 0xc2585f, roughness: 0.5 })
const foldA = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 1.0, 6, 12), foldMat)
const foldB = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 1.0, 6, 12), foldMat)
for (const f of [foldA, foldB]) { f.rotation.x = Math.PI / 2; root.add(f) }
function setGlottis(g: number) {
  const gap = 0.02 + g * 0.45
  foldA.position.set(X(251), Y(335) , -gap / 2 - 0.1 - 0.35)
  foldB.position.set(X(251), Y(335), gap / 2 + 0.1 + 0.35)
  foldA.rotation.set(0, 0, 0); foldB.rotation.set(0, 0, 0)
  foldA.rotation.x = 0; foldB.rotation.x = 0
  foldA.scale.set(1, 1, 1); foldB.scale.set(1, 1, 1)
  foldA.position.z = -(0.15 + gap / 2); foldB.position.z = 0.15 + gap / 2
  foldA.rotation.z = Math.PI / 2; foldB.rotation.z = Math.PI / 2
}
const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.07, 8, 28), new THREE.MeshStandardMaterial({ color: 0xbcd3e3, roughness: 0.4 }))
ring.position.set(X(251), Y(345), 0); ring.rotation.y = Math.PI / 2; ring.rotation.x = Math.PI / 2
root.add(ring)

// --- the tongue: its side profile (from the 2D poses) swelled into a soft 3D body ---
const N = 72 // samples around the profile
const M = 28 // slices across the width
const tongueGeo = new THREE.BufferGeometry()
const pos = new Float32Array(N * (M + 1) * 3)
tongueGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
const uv = new Float32Array(N * (M + 1) * 2)
for (let k = 0; k < N; k++) for (let m = 0; m <= M; m++) { uv[(k * (M + 1) + m) * 2] = (k / N) * 6; uv[(k * (M + 1) + m) * 2 + 1] = (m / M) * 2 }
tongueGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
const idx: number[] = []
for (let k = 0; k < N; k++) {
  const k2 = (k + 1) % N
  for (let m = 0; m < M; m++) {
    const a = k * (M + 1) + m, b = k2 * (M + 1) + m, c = k2 * (M + 1) + m + 1, d = k * (M + 1) + m + 1
    idx.push(a, b, d, b, c, d)
  }
}
tongueGeo.setIndex(idx)

// procedural surface texture: tiny bumps (papillae) and fine lines
function tongueTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256
  const g = c.getContext('2d')!
  g.fillStyle = '#d5636b'; g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * 256, y = Math.random() * 256, r = 1 + Math.random() * 2.2
    g.fillStyle = `rgba(${200 + Math.random() * 40},${110 + Math.random() * 50},${115 + Math.random() * 40},${0.35 + Math.random() * 0.4})`
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill()
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace
  return t
}
const tex = tongueTexture()
const tongueMat = new THREE.MeshPhysicalMaterial({ map: tex, bumpMap: tex, bumpScale: 1.2, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.35, sheen: 0.6, sheenColor: new THREE.Color(0xffb0b0), side: THREE.DoubleSide })
const tongue = new THREE.Mesh(tongueGeo, tongueMat)
root.add(tongue)

let groove = 0 // central groove on the front of the tongue (for the whistling letters)

function profile(pose: Pose): THREE.Vector2[] {
  const floor = TONGUE_FLOOR.map(([p, w]) => jawPt(p, pose.jaw, w))
  const pts = [...pose.tongue, ...floor].map(P)
  const curve = new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(v.x, v.y, 0)), true, 'catmullrom', 0.4)
  return curve.getSpacedPoints(N).slice(0, N).map((v) => new THREE.Vector2(v.x, v.y))
}

function updateTongue(pose: Pose) {
  const prof = profile(pose)
  const c = prof.reduce((a, v) => a.add(v), new THREE.Vector2()).multiplyScalar(1 / N)
  // widest in the middle of the body; narrower at the tip and root
  let xmin = Infinity, xmax = -Infinity
  prof.forEach((v) => { xmin = Math.min(xmin, v.x); xmax = Math.max(xmax, v.x) })
  const topY = Math.max(...prof.map((v) => v.y))
  for (let k = 0; k < N; k++) {
    const v = prof[k]
    const s = (v.x - xmin) / (xmax - xmin) // 0 = root, 1 = tip
    const half = 0.95 * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, Math.max(0, s * 0.92 + 0.04)))) * (0.75 + 0.25 * (1 - s))
    const upper = v.y > c.y
    for (let m = 0; m <= M; m++) {
      const t = (m / M) * 2 - 1
      const sh = Math.sqrt(Math.max(0, 1 - t * t))
      // scale the profile toward its centre as we go to the side: a rounded body
      const f = Math.pow(sh, 0.5)
      const x = c.x + (v.x - c.x) * f
      let y = c.y + (v.y - c.y) * f
      if (upper && groove > 0) y -= groove * 0.16 * Math.exp(-Math.pow(t / 0.22, 2)) * Math.max(0, (s - 0.45) * 2)
      if (upper) y += (1 - t * t) * 0.03 * Math.sin(k * 0.8) // faint surface ridges
      const i = (k * (M + 1) + m) * 3
      pos[i] = x; pos[i + 1] = y; pos[i + 2] = t * half
    }
  }
  tongueGeo.attributes.position.needsUpdate = true
  tongueGeo.computeVertexNormals()
  void topY
}

// --- poses and animation ---
const letters: [string, string, string, boolean][] = [
  ['ر', 'alveolar_tap', 'fatha', true], ['ع', 'pharyngeal', 'fatha', false], ['ق', 'uvular_stop', 'fatha', true],
  ['ك', 'velar_stop', 'fatha', false], ['ص', 'sibilant_low_raised', 'alif', true], ['س', 'sibilant_low', 'alif', false],
  ['ط', 'dental_root_raised', 'fatha', true], ['ت', 'dental_root', 'fatha', false], ['ض', 'lateral_molar', 'fatha', true], ['ظ', 'interdental_raised', 'alif', true],
]
let current: { from: Pose; to: Pose; t0: number; dur: number } | null = null
let shown: Pose = REST
let shownGroove = 0

function contactOf(key: string, heavy: boolean): Pose {
  const c = CONTACTS[key]
  return { ...(heavy && key === 'alveolar_tap' ? makeHeavy(c) : c), velum: 1, glottis: 0.5 }
}

function play(i: number) {
  const [, key, vowel, heavy] = letters[i]
  const contact = contactOf(key, heavy)
  const v = { ...VOWELS[vowel], velum: 1, glottis: 0.2 }
  const seq: [Pose, number, number][] = [[REST, 0.35, 0], [lerpPose(REST, contact, 0.7), 0.4, 0], [contact, 0.35, key.includes('sibilant') ? 1 : 0], [contact, 0.4, key.includes('sibilant') ? 1 : 0], [heavy ? makeHeavy(v, 0.9) : v, 0.5, 0], [REST, 0.6, 0]]
  let idx0 = 0
  const stepOnce = () => {
    if (idx0 >= seq.length) { current = null; return }
    const [pose, dur, gr] = seq[idx0++]
    current = { from: shown, to: pose, t0: performance.now(), dur: dur * 1000 }
    groove = gr
  }
  nextStep = stepOnce
  stepOnce()
}
let nextStep: (() => void) | null = null

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function resize() {
  const w = innerWidth, h = innerHeight
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  camera.position.z = Math.max(12, 15 * (0.9 / Math.min(1.4, w / h)))
  camera.updateProjectionMatrix()
}
addEventListener('resize', resize); resize()

const lettersDiv = document.getElementById('letters')!
letters.forEach(([g], i) => {
  const b = document.createElement('button'); b.className = 'ar'; b.textContent = g
  b.onclick = () => { lettersDiv.querySelectorAll('button').forEach((x) => x.classList.remove('on')); b.classList.add('on'); play(i) }
  lettersDiv.appendChild(b)
})
const viewsDiv = document.getElementById('views')!
const views: [string, [number, number, number]][] = [['Side', [-1, 0.4, 15]], ['Front-left', [-9, 3, 11]], ['Top', [-1, 14, 4]], ['Behind', [-4, 2, -13]]]
views.forEach(([n, p]) => {
  const b = document.createElement('button'); b.textContent = n
  b.onclick = () => camera.position.set(...p)
  viewsDiv.appendChild(b)
})
const cut = document.createElement('button'); cut.textContent = 'Head: see-through'; cut.className = 'on'
cut.onclick = () => { const m = head.material as THREE.MeshStandardMaterial; const on = m.opacity < 0.9; m.opacity = on ? 0.42 : 0.12; cut.classList.toggle('on', on) }
viewsDiv.appendChild(cut)

setVelum(0); setGlottis(0.8); updateTongue(REST)
let lastVelum = -1
function frame(now: number) {
  if (current) {
    const u = Math.min(1, (now - current.t0) / current.dur)
    shown = lerpPose(current.from, current.to, ease(u))
    shownGroove += (groove - shownGroove) * 0.2
    if (u >= 1) { shown = current.to; const n = nextStep; if (n) n(); else current = null }
  } else shownGroove += (0 - shownGroove) * 0.2
  const gSave = groove; groove = shownGroove
  updateTongue(shown)
  groove = gSave
  if (Math.abs(shown.velum - lastVelum) > 0.02) { setVelum(shown.velum); lastVelum = shown.velum }
  setGlottis(shown.glottis)
  controls.update()
  renderer.render(scene, camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
