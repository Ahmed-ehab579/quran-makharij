import { JAW_CENTER, Pose, Pt, TONGUE_FLOOR, ZONES, jawPt, lerpPt, smoothPath, tonguePath } from './geometry'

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
  style?: Style
}

export type Style = 'classic' | 'medical' | 'bold' | 'soft'

interface Theme {
  skin: string; skinLine: string; air: string; tissue: string; tissueLine: string; bone: string; boneLine: string
  tongue: string; tongueLine: string; tooth: string; toothLine: string; spine: string; accent: string
  lip: string; lipLine: string; fold: string
  lineW: number
  rich: boolean // gradients, muscle fibres, extra anatomy
  detail: boolean // brain, sinuses, hyoid, cartilage
}

const THEMES: Record<Style, Theme> = {
  classic: {
    skin: '#f2d6c2', skinLine: '#c99a7f', air: '#fffaf3', tissue: '#e7a9a0', tissueLine: '#b8746c', bone: '#efe6d8', boneLine: '#b9a88e',
    tongue: '#d9636a', tongueLine: '#9e3a42', tooth: '#ffffff', toothLine: '#a8a29a', spine: '#e5dccb', accent: '#f0a020',
    lip: '#f2d6c2', lipLine: '#b9776f', fold: '#c56d74', lineW: 1, rich: false, detail: false,
  },
  medical: {
    skin: '#f3cdb4', skinLine: '#a8745c', air: '#4a5668', tissue: '#ee9a98', tissueLine: '#8c4a4a', bone: '#f3ead6', boneLine: '#9c8a68',
    tongue: '#d8626b', tongueLine: '#7b2630', tooth: '#fffdf4', toothLine: '#8f8b80', spine: '#efe3c6', accent: '#ffb000',
    lip: '#e58a86', lipLine: '#9a4a48', fold: '#c2585f', lineW: 1.15, rich: true, detail: true,
  },
  bold: {
    skin: '#ffd8b5', skinLine: '#0f3d3a', air: '#dff2ff', tissue: '#ff9aa2', tissueLine: '#0f3d3a', bone: '#fff0b8', boneLine: '#0f3d3a',
    tongue: '#ff6b6b', tongueLine: '#0f3d3a', tooth: '#ffffff', toothLine: '#0f3d3a', spine: '#fde28a', accent: '#ffb000',
    lip: '#ff8a8a', lipLine: '#0f3d3a', fold: '#d94862', lineW: 2.4, rich: false, detail: false,
  },
  soft: {
    skin: '#fbe4d6', skinLine: '#e7bfa8', air: '#fffdf9', tissue: '#f7bdb8', tissueLine: '#e39d98', bone: '#f6efe2', boneLine: '#dccfb6',
    tongue: '#f08c93', tongueLine: '#d0646e', tooth: '#ffffff', toothLine: '#d6d0c6', spine: '#f2e9d5', accent: '#f7a41d',
    lip: '#f4a6a3', lipLine: '#d9807c', fold: '#e0707a', lineW: 1, rich: true, detail: false,
  },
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

export default function VocalTract({ pose, highlight = [], map, onZone, layers = {}, heavy, flowing, t = 0, title, className, style = 'classic' }: Props) {
  const C = THEMES[style]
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

  const lw = C.lineW
  const rich = C.rich
  // fibres of the tongue (genioglossus fan): from the floor up to the surface
  const fibres = pose.tongue.slice(1, 8).map((q, i) => {
    const ax = 120 + i * 14, ay = 270 - i * 2
    const mid = lerpPt([ax, ay], q, 0.55)
    return `M${ax},${ay} Q${mid[0] + (3 - i) * 3},${mid[1] - 4} ${lerpPt([ax, ay], q, 0.94)[0]},${lerpPt([ax, ay], q, 0.94)[1]}`
  })
  const floorLine = (dy: number) => smoothPath(TONGUE_FLOOR.map(([p, w]) => { const q = jawPt(p, jaw, w); return [q[0], q[1] + dy] as Pt }), false, 0.4)
  const topSurface = smoothPath(pose.tongue.slice(0, 8).map(([x, y]) => [x, y + 2.5] as Pt), false, 0.4)
  const papillae = pose.tongue.slice(1, 7).flatMap(([x, y], i) => [0, 1].map((k) => [x + k * 5 + 3, y + 5 + ((i + k) % 2) * 2] as Pt))

  return (
    <svg viewBox="0 0 400 440" className={className} role="img" aria-label={title ?? 'Side view of the head'}>
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id="skinG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={style === 'medical' ? '#f8dcc6' : '#fdeee4'} />
          <stop offset="1" stopColor={style === 'medical' ? '#e8b898' : '#f6d5c0'} />
        </linearGradient>
        <radialGradient id="tongueG" cx="0.4" cy="0.2" r="0.9">
          <stop offset="0" stopColor={style === 'soft' ? '#ffc0c4' : '#f6a3a4'} />
          <stop offset="0.6" stopColor={C.tongue} />
          <stop offset="1" stopColor={style === 'medical' ? '#a8434d' : '#e6737b'} />
        </radialGradient>
        <linearGradient id="velumG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f8c8c0" /><stop offset="1" stopColor={C.tissue} />
        </linearGradient>
        <linearGradient id="airG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b4658" /><stop offset="1" stopColor="#5c6b7e" />
        </linearGradient>
        <radialGradient id="brainG" cx="0.5" cy="0.4" r="0.7">
          <stop offset="0" stopColor="#f3d3df" /><stop offset="1" stopColor="#d9a8c0" />
        </radialGradient>
        <clipPath id="tongueClip"><path d={tongue} /></clipPath>
        <filter id="shadow" x="-10%" y="-10%" width="120%" height="125%">
          <feDropShadow dx="0" dy="1.6" stdDeviation="1.4" floodColor="#3a1014" floodOpacity="0.35" />
        </filter>
        <marker id="arrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="#fff" />
        </marker>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.5" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      {/* head */}
      <path d={outline} fill={rich ? 'url(#skinG)' : C.skin} stroke={C.skinLine} strokeWidth={1.5 * lw} strokeLinejoin="round" />

      {C.detail && (
        <g>
          {/* skull and brain */}
          <path d="M92,118 C84,70 130,36 190,32 C262,28 318,64 332,112 C338,138 330,152 318,150 L120,138 C100,134 94,128 92,118Z" fill="#f6efdf" stroke="#9c8a68" strokeWidth={1.1} />
          <path d="M102,114 C98,76 140,46 192,43 C252,40 304,70 318,108 C322,126 312,136 296,134 L130,126 C112,124 104,122 102,114Z" fill="url(#brainG)" stroke="#a9708c" strokeWidth={1} />
          <path d="M140,70 C160,58 190,60 204,76 M170,52 C186,66 190,86 178,104 M224,58 C240,72 238,96 222,112 M262,72 C282,84 286,106 276,124 M120,100 C136,92 156,98 160,114" fill="none" stroke="#b97fa0" strokeWidth={1.1} opacity={0.7} />
          <path d="M214,122 C226,134 236,136 244,128 L246,116Z" fill="#c993b0" stroke="#a9708c" strokeWidth={0.8} />
          {/* sinuses */}
          <path d="M112,104 C110,90 124,84 134,90 C142,98 136,112 124,114Z" fill="#cfe4ee" stroke="#6f93a6" strokeWidth={0.9} />
          <path d="M212,142 C216,134 232,134 238,142 C240,152 226,156 216,152Z" fill="#cfe4ee" stroke="#6f93a6" strokeWidth={0.9} />
        </g>
      )}

      {/* spine */}
      {[180, 214, 248, 282, 316, 350, 384].map((y) => (
        <rect key={y} x={286} y={y} width={30} height={28} rx={8} fill={C.spine} stroke={C.boneLine} strokeWidth={0.9 * lw} />
      ))}
      {C.detail && [214, 248, 282, 316, 350].map((y) => <rect key={'d' + y} x={286} y={y - 4} width={30} height={5} rx={2.5} fill="#a8d0dc" stroke="#6f93a6" strokeWidth={0.6} />)}

      {/* air space */}
      <path d={airway} fill={style === 'medical' ? 'url(#airG)' : C.air} stroke={C.tissueLine} strokeWidth={1.2 * lw} strokeLinejoin="round" />
      {/* lining of the airway */}
      {style === 'medical' && <path d={airway} fill="none" stroke="#f3a9a6" strokeWidth={3} opacity={0.55} strokeLinejoin="round" />}
      {/* nasal conchae */}
      {style === 'medical' ? (
        <g stroke="#8c4a4a" strokeWidth={0.9} fill="#f4b3ae">
          <path d="M100,140 C118,130 150,128 176,134 C150,142 122,146 100,144Z" />
          <path d="M96,152 C122,142 160,140 200,146 C164,156 126,158 96,156Z" />
          <path d="M92,164 C122,156 160,156 190,162 C158,170 124,170 92,168Z" opacity={0.95} />
        </g>
      ) : (
        <path d="M95,150 q25,-10 50,-2 M110,140 q30,-8 60,0 M120,160 q25,-6 50,0" stroke={C.tissueLine} strokeWidth={1} fill="none" opacity={0.45} />
      )}
      {/* trachea rings */}
      {[372, 388, 404, 420].map((y) => (
        <path key={y} d={`M240,${y} q12,4 22,0`} stroke={style === 'medical' ? '#cfe0ea' : C.tissueLine} strokeWidth={style === 'medical' ? 2.4 : 1} fill="none" opacity={0.8} strokeLinecap="round" />
      ))}

      {/* palate */}
      <path d={palate} fill={C.bone} stroke={C.boneLine} strokeWidth={1.2 * lw} strokeLinejoin="round" />
      {/* soft palate + uvula */}
      <path d={velum} fill={rich ? 'url(#velumG)' : C.tissue} stroke={C.tissueLine} strokeWidth={1.2 * lw} strokeLinejoin="round" filter={rich ? 'url(#shadow)' : undefined} />

      {/* floor-of-mouth muscles (medical) */}
      {C.detail && (
        <g>
          <path d={`${floorLine(2)} L${jawPt([234, 308], jaw, 0.15)[0]},${jawPt([234, 308], jaw, 0.15)[1]} Z`} fill="#b84a52" stroke="#6e2229" strokeWidth={0.8} />
          <path d={floorLine(9)} fill="none" stroke="#8c3a42" strokeWidth={5} strokeLinecap="round" opacity={0.85} />
          <path d={floorLine(17)} fill="none" stroke="#d77a6e" strokeWidth={5} strokeLinecap="round" opacity={0.8} />
          {/* hyoid bone and thyroid cartilage */}
          <path d="M214,306 C222,300 234,302 236,310 C230,314 220,314 214,306Z" fill="#f3ead6" stroke="#9c8a68" strokeWidth={0.9} />
          <path d="M226,322 L240,318 L242,346 L230,352 Z" fill="#bcd6e6" stroke="#6f93a6" strokeWidth={0.9} />
          <path d="M228,356 L242,354 L242,364 L230,366 Z" fill="#cfe0ea" stroke="#6f93a6" strokeWidth={0.8} />
        </g>
      )}

      {/* teeth */}
      <path d={molarU} fill={C.tooth} stroke={C.toothLine} strokeWidth={0.8 * lw} opacity={0.9} />
      <path d={molarL} fill={C.tooth} stroke={C.toothLine} strokeWidth={0.8 * lw} opacity={0.9} />
      <path d={upperTooth} fill={C.tooth} stroke={C.toothLine} strokeWidth={lw} strokeLinejoin="round" />
      <path d={lowerTooth} fill={C.tooth} stroke={C.toothLine} strokeWidth={lw} strokeLinejoin="round" />

      {/* tongue */}
      <path d={tongue} fill={rich ? 'url(#tongueG)' : C.tongue} stroke={C.tongueLine} strokeWidth={1.4 * lw} strokeLinejoin="round" filter={rich ? 'url(#shadow)' : undefined} />
      {rich && style === 'medical' && (
        <g clipPath="url(#tongueClip)">
          <g stroke="#7e2a33" strokeWidth={0.9} fill="none" opacity={0.42}>{fibres.map((d, i) => <path key={i} d={d} />)}</g>
          <path d={floorLine(-6)} fill="none" stroke="#8c3a42" strokeWidth={4} opacity={0.35} />
        </g>
      )}
      {rich && <path d={topSurface} stroke="#ffe3e3" strokeWidth={1.3} fill="none" opacity={0.75} strokeLinecap="round" />}
      {style === 'medical' && papillae.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={0.9} fill="#f6b3b3" opacity={0.75} />)}

      {/* epiglottis */}
      <path d={epiglottis} fill={style === 'medical' ? '#f1d98a' : C.tissue} stroke={C.tissueLine} strokeWidth={lw} />
      {/* lips */}
      <path d={upperLip} fill={style === 'classic' ? C.skin : C.lip} stroke={C.lipLine} strokeWidth={1.3 * lw} strokeLinejoin="round" />
      <path d={lowerLip} fill={style === 'classic' ? C.skin : C.lip} stroke={C.lipLine} strokeWidth={1.3 * lw} strokeLinejoin="round" />
      {/* vocal folds */}
      <path d={foldFront} fill={C.fold} stroke={C.tissueLine} strokeWidth={0.8 * lw} />
      <path d={foldBack} fill={C.fold} stroke={C.tissueLine} strokeWidth={0.8 * lw} />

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
