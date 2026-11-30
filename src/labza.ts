import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

const canvas = document.getElementById('c') as HTMLCanvasElement
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
const scene = new THREE.Scene()
scene.background = new THREE.Color(0xf3efe6)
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
    m.material = new THREE.MeshStandardMaterial({
      color: COLORS[Object.keys(COLORS).find((k) => m.name.startsWith(k.replace(/ /g, '_')) || m.name.startsWith(k)) ?? ''] ?? 0xe8d8c8, roughness: 0.55, side: THREE.DoubleSide,
    })
    if (m.name.startsWith('Tongue')) tongue = m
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
