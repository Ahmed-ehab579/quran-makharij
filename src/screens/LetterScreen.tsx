import { useEffect, useMemo, useRef, useState } from 'react'
import VocalTract from '../vocal/VocalTract'
import { buildTrack, keyframeTimes, sample } from '../vocal/timeline'
import { Clip, Letter, SIFAT_INFO, byGlyph, clipsFor, isHeavy } from '../data/letters'
import { Timing, getTiming, letterClipBase, playClip, stopAll } from '../audio'
import { markLetter, setSetting, useStore } from '../store'
import { Ar, DraftNote, PlaceholderTag, Sheet, TopBar, Translit, WeightBadge, go } from '../ui'

type Speed = 1 | 0.75 | 0.5

export default function LetterScreen({ letter }: { letter: Letter }) {
  const clips = useMemo(() => clipsFor(letter), [letter])
  const [clip, setClip] = useState<Clip>(clips[1])
  const [timing, setTiming] = useState<Timing>({ onset: 0.05, offset: 0.95, duration: 1, placeholder: true })
  const [t, setT] = useState<number | null>(null) // null = show the contact frame
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<Speed>(1)
  const [placeholder, setPlaceholder] = useState(false)
  const [layers, setLayers] = useState({ labels: false, airflow: true, voice: true, heavy: true })
  const [sifah, setSifah] = useState<string | null>(null)
  const [now, setNow] = useState(0)
  const reduce = useStore((s) => s.settings.reduceMotion)
  const drawStyle = useStore((s) => s.settings.drawStyle)
  const raf = useRef(0)
  const run = useRef(0)

  useEffect(() => { setClip(clips[1]); setT(null) }, [clips])
  useEffect(() => () => { cancelAnimationFrame(raf.current); stopAll() }, [])
  // measure where the voice is in this clip, so the contact lands on the sound
  useEffect(() => {
    let alive = true
    getTiming(letterClipBase(letter.id, clip.key)).then((x) => { if (alive) { setTiming(x); setPlaceholder(x.placeholder) } })
    return () => { alive = false }
  }, [letter, clip])

  // Idle loop for vibration / airflow shimmer
  useEffect(() => {
    if (reduce) return
    let id = 0
    const tick = (x: number) => { setNow(x); id = requestAnimationFrame(tick) }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [reduce])

  const track = useMemo(() => buildTrack(letter, clip, timing), [letter, clip, timing])
  const keyTimes = keyframeTimes(track)
  const contactT = keyTimes.find((k) => k.label === 'Contact')?.t ?? 0
  const shownT = t ?? contactT
  const { pose, flowing } = sample(track, shownT)

  async function play(c = clip) {
    const myRun = ++run.current
    cancelAnimationFrame(raf.current)
    stopAll()
    setPlaying(true)
    markLetter(letter.id, { watched: true })
    const base = letterClipBase(letter.id, c.key)
    const tm = await getTiming(base)
    if (myRun !== run.current) return
    const tr = buildTrack(letter, c, tm)
    setTiming(tm)
    setPlaceholder(tm.placeholder)
    const stretch = speed === 1 ? 1 : speed === 0.75 ? 1 / 0.75 : 2 // animation time scale
    if (reduce) {
      setT(null)
      const r = await playClip(base, speed === 0.5 ? 1 : speed, tm.duration, speed === 0.5)
      await r.done
      if (myRun === run.current) setPlaying(false)
      return
    }
    // the tongue moves into place first, then the voice starts
    window.setTimeout(() => {
      if (myRun === run.current && speed !== 0.5) playClip(base, speed, tm.duration)
    }, tr.audioStart * stretch * 1000)
    const start = performance.now()
    const step = (x: number) => {
      if (myRun !== run.current) return
      const tt = (x - start) / 1000 / stretch
      setT(Math.min(tt, tr.total))
      if (tt < tr.total) raf.current = requestAnimationFrame(step)
      else { setPlaying(false); setT(null) }
    }
    raf.current = requestAnimationFrame(step)
  }

  function stop() { run.current++; cancelAnimationFrame(raf.current); stopAll(); setPlaying(false) }

  function pick(c: Clip) { stop(); setClip(c); setT(null); play(c) }

  const pair = letter.pair
  const confusedLetters = letter.confused.map((g) => byGlyph(g)).filter(Boolean) as Letter[]
  const heavyNow = clip.heavy
  const share = async () => {
    const url = location.href
    if (navigator.share) navigator.share({ title: `${letter.name} – Quran Makharij`, url }).catch(() => undefined)
    else { await navigator.clipboard?.writeText(url); alertLite('Link copied') }
  }

  return (
    <div className="screen letter-screen">
      <TopBar title={<>{letter.name}</>} onBack={() => go('')} right={<button className="icon-btn" onClick={share} aria-label="Share this letter">⤴︎</button>} />

      <section className="hero" aria-label="How the letter is made">
        <div className="hero-glyph"><Ar size="glyph">{letter.glyph}</Ar></div>
        <VocalTract style={drawStyle} pose={pose} highlight={[letter.makhraj]} layers={layers} heavy={heavyNow} flowing={flowing} t={now}
          title={`${letter.name}: ${letter.frameText}`} className="tract" />
        <div className="layer-toggles" role="group" aria-label="Drawing style">
          {(['classic', 'medical', 'bold', 'soft'] as const).map((k, i) => (
            <button key={k} className={`chip small ${drawStyle === k ? 'on' : ''}`} aria-pressed={drawStyle === k} onClick={() => setSetting('drawStyle', k)}>
              {'ABCD'[i]}. {k === 'medical' ? 'Medical' : k[0].toUpperCase() + k.slice(1)}
            </button>
          ))}
        </div>
        <div className="layer-toggles" role="group" aria-label="Diagram layers">
          {(['labels', 'airflow', 'voice', 'heavy'] as const).map((k) => (
            <button key={k} className={`chip small ${layers[k] ? 'on' : ''}`} aria-pressed={layers[k]} onClick={() => setLayers({ ...layers, [k]: !layers[k] })}>
              {k === 'heavy' ? 'Tongue-lift' : k[0].toUpperCase() + k.slice(1)}
            </button>
          ))}
        </div>
      </section>

      <section className="transport" aria-label="Playback">
        <button className="play-btn" onClick={() => (playing ? stop() : play())} aria-label={playing ? 'Stop' : 'Play'}>{playing ? '■' : '▶'}</button>
        <div className="transport-mid">
          <div className="seg" role="radiogroup" aria-label="Speed">
            {([1, 0.75, 0.5] as Speed[]).map((s) => (
              <button key={s} role="radio" aria-checked={speed === s} className={speed === s ? 'on' : ''} onClick={() => setSpeed(s)}>
                {s === 0.5 ? 'Silent slow-mo' : `${s}×`}
              </button>
            ))}
          </div>
          <input type="range" min={0} max={1000} value={Math.round((shownT / track.total) * 1000)} aria-label="Scrub the animation"
            onChange={(e) => { stop(); setT((+e.target.value / 1000) * track.total) }} />
          <div className="keyframes">
            {keyTimes.map((k) => (
              <button key={k.label} className={Math.abs(shownT - k.t) < 0.03 ? 'on' : ''} onClick={() => { stop(); setT(k.t) }}>{k.label}</button>
            ))}
          </div>
        </div>
      </section>
      <div className="status-line">
        <PlaceholderTag show={placeholder} />
        <span className="muted">Now showing: <Ar size="sm">{clip.ar}</Ar> · <WeightBadge heavy={heavyNow} /></span>
      </div>

      <section className="sound-picker" aria-label="Choose a sound">
        {clips.map((c) => (
          <button key={c.key} className={`chip sound ${clip.key === c.key ? 'on' : ''}`} onClick={() => pick(c)} aria-pressed={clip.key === c.key}>
            <Ar size="md">{c.ar}</Ar>
            <small>{c.isWord ? c.label : c.label}</small>
          </button>
        ))}
      </section>

      <div className="scroll-area">
        <DraftNote items={letter.pending} />

        <section className="card">
          <h2>Makhraj {letter.makhraj}</h2>
          <p>{letter.frameText}</p>
          <div className="sifat">
            {letter.weight === 'rule'
              ? <span className="badge rule">▲▼ Heavy or light by rule</span>
              : <WeightBadge heavy={isHeavy(letter)} label={letter.weight === 'heaviest' ? 'Heaviest' : undefined} />}
            {letter.sifat.map((s) => (
              <button key={s} className="chip sifah" onClick={() => setSifah(s)}>
                <Ar size="sm">{s}</Ar> <small>{SIFAT_INFO[s]?.tr}</small>
              </button>
            ))}
          </div>
          {letter.ipa && <p className="muted small">IPA: [{letter.ipa}]</p>}
        </section>

        <section className="card">
          <h2>Do this</h2>
          <ol className="tips">{letter.tips.map((t) => <li key={t}>{t}</li>)}</ol>
          <p className="muted small"><strong>Common mistake:</strong> {letter.error}</p>
        </section>

        {(pair || confusedLetters.length > 0) && (
          <section className="card confused" onClick={() => pair && go(`letter/${letter.id}/pairs`)} role={pair ? 'button' : undefined}>
            <h2>Often confused with {letter.confused.map((g, i) => <span key={g}>{i > 0 && ', '}{/[a-z]/i.test(g) ? g : <Ar size="md">{g}</Ar>}</span>)}</h2>
            {pair && <p>Train your ear: hear one, tap which. ›</p>}
          </section>
        )}

        <section className="card">
          <h2>Examples from the Quran</h2>
          {letter.examples.map((ex, i) => (
            <button key={ex.ar} className="example" onClick={() => pick(clips[5 + i])}>
              <Ar size="lg">{ex.ar}</Ar>
              <span className="ex-meta"><Translit>{ex.tr}</Translit> <span className="muted">{ex.ref}</span></span>
              <span className="play-mini" aria-hidden>▶</span>
            </button>
          ))}
          <p className="muted small">Check every word against the muṣḥaf before release. The animation shows this letter's movement only.</p>
        </section>
        <div style={{ height: 90 }} />
      </div>

      <div className="cta-bar">
        {pair && <button className="btn primary" onClick={() => go(`letter/${letter.id}/pairs`)}>Practise</button>}
        <button className={`btn ${pair ? 'secondary' : 'primary'}`} onClick={() => go(`letter/${letter.id}/say`)}>Say it</button>
      </div>

      <Sheet open={!!sifah} onClose={() => setSifah(null)} label="Ṣifah">
        {sifah && (
          <div className="sifah-sheet">
            <Ar size="xl">{sifah}</Ar>
            <p className="tr-big">{SIFAT_INFO[sifah]?.tr}</p>
            <p>{SIFAT_INFO[sifah]?.en}</p>
            {SIFAT_INFO[sifah]?.opposite && <p className="muted">Opposite: <Ar size="sm">{SIFAT_INFO[sifah]!.opposite!}</Ar> ({SIFAT_INFO[SIFAT_INFO[sifah]!.opposite!]?.tr})</p>}
            <p className="muted small">Plain-English wording is a draft for ijazah review.</p>
          </div>
        )}
      </Sheet>
    </div>
  )
}

function alertLite(msg: string) {
  const el = document.createElement('div')
  el.className = 'toast'
  el.textContent = msg
  document.body.appendChild(el)
  setTimeout(() => el.remove(), 1800)
}
