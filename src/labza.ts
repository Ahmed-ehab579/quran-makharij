import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

const canvas = document.getElementById('c') as HTMLCanvasElement
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x1b2430)
const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 5)
scene.add(new THREE.HemisphereLight(0xffffff, 0xb8a090, 1.6))
const dl = new THREE.DirectionalLight(0xffffff, 1.4)
dl.position.set(3, 2, 2)
scene.add(dl)

const controls = new OrbitControls(cam, canvas)
controls.enableDamping = true

const COLORS: Record<string, number> = {
  Tongue: 0xd9566a, 'Soft palate': 0xf0a58f, 'Uvula of palate': 0xe0508a,
  Oropharynx: 0xc0806a, Laryngopharynx: 0xc0806a, Epiglottis: 0xf0d84a,
}
let tongue: THREE.Mesh | null = null
const poses = [['rest', 'Rest'], ['tta', 'ط'], ['qaf', 'ق']] as const
const targets = [0, 0]
const cur = [0, 0]

new GLTFLoader().load(import.meta.env.BASE_URL + 'models/speech-cut.glb', (g) => {
  const box = new THREE.Box3().setFromObject(g.scene)
  const c = box.getCenter(new THREE.Vector3())
  const size = box.getSize(new THREE.Vector3())
  g.scene.traverse((o) => {
    const m = o as THREE.Mesh
    if (!m.isMesh) return
    const mn = (m.material as THREE.Material).name || ''
    const grp = mn.split('_')[0]
    let mat: THREE.Material
    if (grp === 'bone') {
      mat = new THREE.MeshPhysicalMaterial({ color: 0xcfe6f2, roughness: 0.1, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide })
    } else if (grp === 'nasal') {
      mat = new THREE.MeshStandardMaterial({ color: 0xcc6a66, roughness: 0.4, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide })
    } else {
      const col: Record<string, number> = { tongue: 0xd9566a, palate: 0xe39a8e, pharynx: 0xb8584e, larynx: 0xe8cf8a, trachea: 0xb9d0e0, teeth: 0xf8f6ee }
      mat = new THREE.MeshStandardMaterial({ color: col[grp] ?? 0xe8c0b0, roughness: 0.45, side: THREE.DoubleSide })
      if (mn.includes('Gingiva')) (mat as THREE.MeshStandardMaterial).color.set(0xd9726f)
      if (mn.includes('Epiglottis')) (mat as THREE.MeshStandardMaterial).color.set(0xe8c862)
    }
    m.material = mat
    if (grp === 'bone' || grp === 'nasal') m.renderOrder = 2
    if (mn.startsWith('tongue')) tongue = m
  })
  scene.add(g.scene)
  cam.position.set(c.x + Math.max(size.x, size.y, size.z) * 3.2, c.y, c.z)
  controls.target.copy(c)
  controls.update()
})

const row = document.getElementById('poses')!
poses.forEach(([id, label], i) => {
  const b = document.createElement('button')
  b.textContent = label
  if (i === 0) b.className = 'on'
  b.onclick = () => {
    row.querySelectorAll('button').forEach((x) => x.classList.remove('on'))
    b.classList.add('on')
    targets[0] = id === 'tta' ? 1 : 0
    targets[1] = id === 'qaf' ? 1 : 0
  }
  row.appendChild(b)
})

function resize() {
  const w = innerWidth, h = innerHeight
  renderer.setSize(w, h, false)
  cam.aspect = w / h
  cam.updateProjectionMatrix()
}
addEventListener('resize', resize)
resize()

renderer.setAnimationLoop(() => {
  for (let i = 0; i < 2; i++) cur[i] += (targets[i] - cur[i]) * 0.12
  const t = tongue
  if (t && t.morphTargetInfluences) {
    const names = Object.keys(t.morphTargetDictionary ?? {})
    names.forEach((n) => {
      const idx = t.morphTargetDictionary![n]
      if (n === 'tta') t.morphTargetInfluences![idx] = cur[0]
      if (n === 'qaf') t.morphTargetInfluences![idx] = cur[1]
    })
  }
  controls.update()
  renderer.render(scene, cam)
})
