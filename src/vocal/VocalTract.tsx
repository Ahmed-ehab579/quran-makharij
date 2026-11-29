import { Pose, Pt, VIEW, ZONES, lerpPt, smoothPath, tonguePath, velumPts } from './geometry'

export interface Layers { labels: boolean; airflow: boolean; voice: boolean; heavy: boolean }

interface Props {
  pose: Pose
  highlight?: number[]
  map?: boolean
  onZone?: (n: number) => void
  layers?: Partial<Layers>
  heavy?: boolean
  flowing?: boolean
  t?: number
  title?: string
  className?: string
  /** Show the whole picture (map) instead of the mouth-and-throat close-up */
  full?: boolean
}

const BG = `${import.meta.env.BASE_URL}head-bg.jpg`
const ACCENT = '#ffb000'

const CLOSE = { x: 165, y: 180, w: 420, h: 540 }

export default function VocalTract({ pose, highlight = [], map, onZone, layers = {}, heavy, flowing, t = 0, title, className, full }: Props) {
  const vb = full || map ? VIEW : CLOSE
  const tongue = tonguePath(pose)
  const velum = smoothPath(velumPts(pose.velum), true, 0.45)
  const tp = pose.tongue

  // fibres inside the tongue, fanning from the floor up to the surface (like the drawing's genioglossus)
  const anchor: Pt = [400, 528]
  const fibres = tp.slice(1, 8).map((p, i) => {
    const mid = lerpPt(anchor, p, 0.55)
    const bend: Pt = [mid[0] + (i - 3) * 4, mid[1] - 6]
    const end = lerpPt(anchor, p, 0.93)
    return `M${anchor[0] - 30 + i * 9},${anchor[1] - 4} Q${bend[0]},${bend[1]} ${end[0]},${end[1]}`
  })

  // glottis marker at the vocal folds
  const vib = pose.voice > 0.3 ? Math.sin(t / 9) * 2 * pose.voice : 0
  const gap = Math.max(0, pose.glottis * 16 + vib + (pose.voice > 0.3 ? 3 : 0))
  const gx = 296, gy = 660

  const flowPts: Pt[] = [[300, 720], [298, 670], [262, 600], [240, 520], [238, 430], [252, 368], [290, 338], [360, 333], [430, 336], [462, 360], [478, 384], [505, 386], [570, 388]]
  const flow = smoothPath(flowPts, false, 0.5)
  const showHeavy = layers.heavy && heavy

  return (
    <svg viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} className={className} role="img" aria-label={title ?? 'Side view of the head'}>
      {title && <title>{title}</title>}
      <defs>
        <radialGradient id="tongueFill" cx="0.45" cy="0.25" r="0.85">
          <stop offset="0" stopColor="#f3a2a3" />
          <stop offset="0.55" stopColor="#d9676e" />
          <stop offset="1" stopColor="#a8424b" />
        </radialGradient>
        <linearGradient id="velumFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6c4bd" />
          <stop offset="1" stopColor="#d98a86" />
        </linearGradient>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.5" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <filter id="soft" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" floodColor="#3a1014" floodOpacity="0.35" />
        </filter>
        <marker id="arrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="#fff" />
        </marker>
      </defs>

      <image href={BG} x={VIEW.x} y={VIEW.y} width={VIEW.w} height={VIEW.h} preserveAspectRatio="none" />

      {/* soft palate + uvula */}
      <path d={velum} fill="url(#velumFill)" stroke="#8a3d3a" strokeWidth={1.3} filter="url(#soft)" />

      {/* tongue */}
      <path d={tongue} fill="url(#tongueFill)" stroke="#6e2229" strokeWidth={1.6} filter="url(#soft)" />
      <g stroke="#7e2a33" strokeWidth={0.8} fill="none" opacity={0.4}>
        {fibres.map((d, i) => <path key={i} d={d} />)}
      </g>
      {/* glossy surface line */}
      <path d={smoothPath(tp.slice(0, 7).map(([x, y]) => [x, y + 3] as Pt), false, 0.4)} stroke="#ffe0e0" strokeWidth={1.4} fill="none" opacity={0.7} />

      {/* glottis */}
      <path d={`M${gx - 34},${gy - 5} L${gx - gap / 2},${gy} L${gx - 34},${gy + 5} Z`} fill="#c2585f" stroke="#6e2229" strokeWidth={0.8} />
      <path d={`M${gx + 34},${gy - 5} L${gx + gap / 2},${gy} L${gx + 34},${gy + 5} Z`} fill="#c2585f" stroke="#6e2229" strokeWidth={0.8} />
      {layers.voice && pose.voice > 0.3 && (
        <g stroke={ACCENT} strokeWidth={2.4} fill="none" strokeLinecap="round">
          <path d={`M${gx + 44},${gy - 8 + Math.sin(t / 30) * 1.5} q5,-5 10,0 q5,5 10,0 q5,-5 10,0`} />
          <path d={`M${gx + 44},${gy + 6 - Math.sin(t / 30) * 1.5} q5,-5 10,0 q5,5 10,0 q5,-5 10,0`} />
        </g>
      )}
      {layers.voice && (
        <text x={gx + 44} y={gy + 26} fontSize={12} fontWeight={700} fill="#33414f" paintOrder="stroke" stroke="#fff" strokeWidth={3}>
          {pose.voice > 0.3 ? 'voice on' : pose.glottis < 0.1 ? 'throat closed' : 'voice off'}
        </text>
      )}

      {layers.airflow && flowing && (
        <path d={flow} stroke="#1e88e5" strokeWidth={3} fill="none" strokeDasharray="7 8" strokeDashoffset={-t / 16} opacity={0.85} strokeLinecap="round" />
      )}

      {showHeavy && (
        <g>
          <path d={`M${tp[5][0]},${tp[5][1] + 44} l0,-28`} stroke="#fff" strokeWidth={3.5} markerEnd="url(#arrow)" />
          <rect x={vb.x + 8} y={688} width={222} height={24} rx={6} fill="#0f3d3a" opacity={0.88} />
          <text x={vb.x + 18} y={705} fontSize={13} fontWeight={700} fill="#fff">▲ Heavy: back of tongue lifts</text>
        </g>
      )}

      {!map && highlight.map((n) => {
        const z = ZONES[n]
        return (
          <ellipse key={n} cx={z.x} cy={z.y} rx={z.rx} ry={z.ry} fill={ACCENT} fillOpacity={z.dashed ? 0.2 : 0.5} stroke={ACCENT} strokeWidth={3}
            strokeDasharray={z.dashed ? '5 4' : undefined} filter="url(#glow)" className="pulse" />
        )
      })}

      {map && Object.values(ZONES).map((z) => {
        const on = highlight.includes(z.n)
        return (
          <g key={z.n} onClick={() => onZone?.(z.n)} style={{ cursor: 'pointer' }} role="button" aria-label={`Makhraj ${z.n}`}>
            <ellipse cx={z.x} cy={z.y} rx={z.rx} ry={z.ry} fill={on ? ACCENT : '#ffffff'} fillOpacity={on ? 0.6 : 0.55} stroke={on ? ACCENT : '#0f3d3a'} strokeWidth={1.6} strokeDasharray={z.dashed ? '4 3' : undefined} />
            <circle cx={z.x} cy={z.y} r={13} fill="transparent" />
          </g>
        )
      })}
      {map && Object.values(ZONES).map((z) => (
        <text key={'n' + z.n} x={z.x} y={z.y + 3.5} fontSize={9.5} fontWeight={800} textAnchor="middle" fill="#0f3d3a" pointerEvents="none">{z.n}</text>
      ))}

      {layers.labels && (
        <g fontSize={13} fontWeight={700} paintOrder="stroke" stroke="#fff" strokeWidth={3}>
          <text x={330} y={440} fill="#5a0f17">Tongue</text>
          <text x={176} y={290} fill="#5a0f17">Soft palate</text>
          <text x={392} y={300} fill="#3b2f22">Gum ridge</text>
          <text x={520} y={372} fill="#3b2f22">Lips</text>
          <text x={168} y={480} fill="#2b3440">Throat</text>
          <text x={170} y={655} fill="#2b3440">Vocal folds</text>
        </g>
      )}
    </svg>
  )
}
