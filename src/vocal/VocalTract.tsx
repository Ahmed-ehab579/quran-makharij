import { JAW_CENTER, Pose, Pt, ZONES, jawPt, lerpPt, smoothPath, tonguePath } from './geometry'

export interface Layers { labels: boolean; airflow: boolean; voice: boolean; heavy: boolean }

interface Props {
  pose: Pose
  /** Makhraj numbers to highlight */
  highlight?: number[]
  /** Show all 17 numbered zones (map mode) */
  map?: boolean
  onZone?: (n: number) => void
  layers?: Partial<Layers>
  /** Is the current sound heavy? Drives the tongue-lift marker. */
  heavy?: boolean
  /** Is air currently flowing (for the airflow layer)? */
  flowing?: boolean
  /** Current time in ms, for vibration / airflow animation */
  t?: number
  title?: string
  className?: string
}

const C = {
  skin: '#f2d6c2',
  skinLine: '#c99a7f',
  air: '#fffaf3',
  tissue: '#e7a9a0',
  tissueLine: '#b8746c',
  bone: '#efe6d8',
  boneLine: '#b9a88e',
  tongue: '#d9636a',
  tongueLine: '#9e3a42',
  tooth: '#ffffff',
  toothLine: '#a8a29a',
  spine: '#e5dccb',
  accent: '#f0a020',
}

// Head outline. [point, jaw weight]. The lower lip and chin follow the jaw.
const OUTLINE: [Pt, number][] = [
  [[175, 20], 0], [[112, 30], 0], [[80, 58], 0], [[66, 96], 0], [[63, 116], 0], [[69, 128], 0],
  [[57, 150], 0], [[42, 170], 0], [[31, 181], 0], [[35, 189], 0], [[51, 191], 0], [[48, 199], 0],
  [[42, 207], 0], [[46, 213], 0],
  [[46, 217], 1], [[41, 225], 1], [[50, 237], 1], [[46, 254], 1], [[54, 271], 1], [[80, 287], 0.7],
  [[112, 297], 0.35], [[134, 308], 0.1], [[140, 345], 0], [[142, 440], 0],
  [[332, 440], 0], [[322, 330], 0], [[326, 292], 0], [[344, 240], 0], [[355, 168], 0], [[342, 92], 0], [[300, 42], 0], [[240, 21], 0],
]

// Air space: nose, mouth and throat. [point, jaw weight]
const AIRWAY: [Pt, number][] = [
  [[34, 184], 0], [[52, 160], 0], [[78, 140], 0], [[120, 130], 0], [[175, 126], 0], [[225, 130], 0], [[256, 144], 0],
  [[267, 168], 0], [[269, 210], 0], [[270, 260], 0], [[268, 312], 0], [[264, 334], 0], [[262, 360], 0],
  [[240, 360], 0], [[236, 330], 0], [[232, 300], 0.1],
  [[204, 292], 0.5], [[152, 276], 0.8], [[108, 260], 1], [[80, 246], 1], [[68, 236], 1], [[56, 228], 1],
  [[49, 216], 1], [[49, 214], 0], [[56, 208], 0], [[64, 196], 0], [[58, 188], 0],
]

// Hard palate (bone + gum): nasal floor on top, roof of the mouth underneath.
const PALATE_TOP: Pt[] = [[60, 182], [100, 176], [150, 166], [206, 160]]
const PALATE_ROOF: Pt[] = [[208, 170], [196, 166], [160, 165], [126, 171], [102, 183], [90, 190], [82, 197], [70, 196]]

function velumPts(v: number): Pt[] {
  // v = 0 lowered (hangs into the mouth), 1 raised (seals the nose)
  const low: Pt[] = [[206, 160], [230, 166], [244, 184], [247, 204], [240, 206], [228, 190], [208, 171]]
  const high: Pt[] = [[206, 160], [236, 156], [264, 160], [256, 178], [242, 182], [226, 178], [208, 171]]
  return low.map((p, i) => lerpPt(p, high[i], v))
}

function zonePath(z: (typeof ZONES)[number]) {
  return { cx: z.x, cy: z.y, rx: z.rx, ry: z.ry }
}

export default function VocalTract({ pose, highlight = [], map, onZone, layers = {}, heavy, flowing, t = 0, title, className }: Props) {
  const jaw = pose.jaw
  const outline = smoothPath(OUTLINE.map(([p, w]) => jawPt(p, jaw, w)), true, 0.4)
  const airway = smoothPath(AIRWAY.map(([p, w]) => jawPt(p, jaw, w)), true, 0.35)
  const palate = smoothPath([...PALATE_TOP, ...PALATE_ROOF], true, 0.4)
  const velum = smoothPath(velumPts(pose.velum), true, 0.45)

  // Lips: rounding pushes both lips forward
  const lp = pose.lips * 5
  const upperLip = smoothPath([[52, 190], [45, 199], [39 - lp, 207], [45 - lp, 213], [57, 211], [64, 200], [62, 192]], true, 0.45)
  const ll = (p: Pt) => jawPt(p, jaw, 1)
  const lowerLip = smoothPath([ll([46 - lp, 217]), ll([39 - lp, 224]), ll([46, 235]), ll([60, 234]), ll([66, 226]), ll([58, 218])], true, 0.45)

  // Teeth
  const upperTooth = 'M70,193 C68,201 63,209 59,216 L64,217 C69,211 74,203 78,195 Z'
  const lt = (p: Pt) => jawPt(p, jaw, 1)
  const lowerTooth = smoothPath([lt([66, 211]), lt([71, 210]), lt([77, 222]), lt([80, 236]), lt([72, 238]), lt([68, 224])], true, 0.3)
  const molarU = 'M150,166 l8,6 l8,-1 l6,-6 Z'
  const molarL = smoothPath([lt([150, 186]), lt([172, 186]), lt([168, 192]), lt([154, 192])], true, 0.2)

  // Epiglottis: tilts back toward the throat wall when the root retracts
  const eTip = lerpPt([246, 262], [256, 266], pose.epi)
  const epiglottis = smoothPath([[236, 300], [240, 284], eTip, [eTip[0] + 4, eTip[1] + 3], [244, 286], [242, 302]], true, 0.4)

  // Vocal folds: two lips meeting in the middle of the larynx
  const vib = pose.voice > 0.3 ? Math.sin(t / 9) * 2.2 * pose.voice : 0
  const gap = Math.max(0, pose.glottis * 9 + vib + (pose.voice > 0.3 ? 2 : 0))
  const mid = 250
  const foldFront = `M236,330 L${mid - gap / 2},334 L236,339 Z`
  const foldBack = `M264,330 L${mid + gap / 2},334 L264,339 Z`

  // Airflow line through the vocal tract
  const flowPts: Pt[] = [[252, 400], [252, 340], [256, 300], [258, 250], [252, 205], [225, 200], [180, 208], [130, 218], [90, 222], [55, 222], [20, 224]]
  const flow = smoothPath(flowPts, false, 0.5)

  const tongue = tonguePath(pose)
  const showHeavy = layers.heavy && heavy

  return (
    <svg viewBox="0 0 400 440" className={className} role="img" aria-label={title ?? 'Side view of the head'}>
      {title && <title>{title}</title>}
      {/* head */}
      <path d={outline} fill={C.skin} stroke={C.skinLine} strokeWidth={1.5} />
      {/* spine */}
      {[180, 214, 248, 282, 316, 350, 384].map((y) => (
        <rect key={y} x={286} y={y} width={30} height={28} rx={8} fill={C.spine} stroke={C.boneLine} strokeWidth={0.8} />
      ))}
      {/* air space */}
      <path d={airway} fill={C.air} stroke={C.tissueLine} strokeWidth={1.2} />
      {/* nasal conchae (decorative folds) */}
      <path d="M95,150 q25,-10 50,-2 M110,140 q30,-8 60,0 M120,160 q25,-6 50,0" stroke={C.tissueLine} strokeWidth={1} fill="none" opacity={0.45} />
      {/* trachea rings and oesophagus hint */}
      {[372, 388, 404, 420].map((y) => (
        <path key={y} d={`M240,${y} q12,4 22,0`} stroke={C.tissueLine} strokeWidth={1} fill="none" opacity={0.5} />
      ))}
      {/* palate */}
      <path d={palate} fill={C.bone} stroke={C.boneLine} strokeWidth={1.2} />
      {/* soft palate + uvula */}
      <path d={velum} fill={C.tissue} stroke={C.tissueLine} strokeWidth={1.2} />
      {/* teeth */}
      <path d={molarU} fill={C.tooth} stroke={C.toothLine} strokeWidth={0.8} opacity={0.8} />
      <path d={molarL} fill={C.tooth} stroke={C.toothLine} strokeWidth={0.8} opacity={0.8} />
      <path d={upperTooth} fill={C.tooth} stroke={C.toothLine} strokeWidth={1} />
      <path d={lowerTooth} fill={C.tooth} stroke={C.toothLine} strokeWidth={1} />
      {/* tongue */}
      <path d={tongue} fill={C.tongue} stroke={C.tongueLine} strokeWidth={1.4} />
      {/* epiglottis */}
      <path d={epiglottis} fill={C.tissue} stroke={C.tissueLine} strokeWidth={1} />
      {/* lips */}
      <path d={upperLip} fill={C.skin} stroke="#b9776f" strokeWidth={1.3} />
      <path d={lowerLip} fill={C.skin} stroke="#b9776f" strokeWidth={1.3} />
      {/* vocal folds */}
      <path d={foldFront} fill="#c56d74" stroke={C.tissueLine} strokeWidth={0.8} />
      <path d={foldBack} fill="#c56d74" stroke={C.tissueLine} strokeWidth={0.8} />

      {/* voice layer */}
      {layers.voice && pose.voice > 0.3 && (
        <g stroke={C.accent} strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.9}>
          <path d={`M214,${330 + Math.sin(t / 30) * 1.5} q4,-4 8,0 q4,4 8,0`} />
          <path d={`M210,${342 - Math.sin(t / 30) * 1.5} q4,-4 8,0 q4,4 8,0`} />
        </g>
      )}
      {layers.voice && (
        <text x={208} y={362} fontSize={10} fill="#6b5b4b" textAnchor="end">{pose.voice > 0.3 ? 'voice on' : 'voice off'}</text>
      )}

      {/* airflow layer */}
      {layers.airflow && flowing && (
        <path d={flow} stroke="#2b8fd6" strokeWidth={2.2} fill="none" strokeDasharray="6 7" strokeDashoffset={-t / 18} opacity={0.75} strokeLinecap="round" />
      )}

      {/* heavy marker: arrow under the back of the tongue */}
      {showHeavy && (
        <g>
          <path d={`M${pose.tongue[5][0]},${pose.tongue[5][1] + 34} l0,-22`} stroke="#fff" strokeWidth={3} markerEnd="url(#arrow)" />
          <text x={92} y={312} fontSize={12} fontWeight={700} fill="#0f3d3a">▲ Heavy: back of tongue lifts</text>
        </g>
      )}
      <defs>
        <marker id="arrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="#fff" />
        </marker>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.5" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      {/* makhraj highlight */}
      {!map && highlight.map((n) => {
        const z = ZONES[n]
        return (
          <ellipse key={n} {...zonePath(z)} fill={C.accent} fillOpacity={z.dashed ? 0.18 : 0.45} stroke={C.accent} strokeWidth={2.5}
            strokeDasharray={z.dashed ? '4 3' : undefined} filter="url(#glow)" className="pulse" />
        )
      })}

      {/* map mode: all 17 zones, numbered */}
      {map && Object.values(ZONES).map((z) => {
        const on = highlight.includes(z.n)
        return (
          <g key={z.n} onClick={() => onZone?.(z.n)} style={{ cursor: 'pointer' }} role="button" aria-label={`Makhraj ${z.n}`}>
            <ellipse {...zonePath(z)} fill={on ? C.accent : '#0f3d3a'} fillOpacity={on ? 0.5 : 0.12} stroke={on ? C.accent : '#0f3d3a'} strokeWidth={1.5} strokeDasharray={z.dashed ? '4 3' : undefined} />
            <circle cx={z.x} cy={z.y} r={12} fill="transparent" />
          </g>
        )
      })}

      {/* labels */}
      {layers.labels && (
        <g fontSize={10} fill="#4a3f35" className="labels">
          <text x={150} y={118}>nasal cavity</text>
          <text x={118} y={160} opacity={0.8}>hard palate</text>
          <text x={272} y={150}>soft palate</text>
          <line x1={270} y1={153} x2={246} y2={168} stroke="#4a3f35" strokeWidth={0.6} />
          <text x={128} y={232} fill="#fff" fontWeight={600}>tongue</text>
          <text x={276} y={262}>throat</text>
          <text x={272} y={336}>vocal folds</text>
          <text x={8} y={262}>lips</text>
          <line x1={26} y1={255} x2={40} y2={225} stroke="#4a3f35" strokeWidth={0.6} />
          <text x={80} y={176}>gum ridge</text>
          <text x={6} y={205} opacity={0.8}>teeth</text>
          <line x1={34} y1={204} x2={60} y2={212} stroke="#4a3f35" strokeWidth={0.6} />
        </g>
      )}

      {/* map numbers on top */}
      {map && Object.values(ZONES).map((z) => (
        <text key={'n' + z.n} x={z.x} y={z.y + 3.5} fontSize={9} fontWeight={700} textAnchor="middle" fill="#0f3d3a" pointerEvents="none">{z.n}</text>
      ))}
      <circle cx={JAW_CENTER[0]} cy={JAW_CENTER[1]} r={0} />
    </svg>
  )
}
