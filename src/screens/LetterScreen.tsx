import { useEffect, useMemo, useRef, useState } from 'react'
import VocalTract from '../vocal/VocalTract'
import { KEYFRAMES, buildTrack, sample } from '../vocal/timeline'
import { Clip, Letter, SIFAT_INFO, byGlyph, clipsFor, isHeavy } from '../data/letters'
import { letterClipBase, playClip, stopAll } from '../audio'
import { markLetter, useStore } from '../store'
import { Ar, DraftNote, PlaceholderTag, Sheet, TopBar, Translit, WeightBadge, go } from '../ui'

type Speed = 1 | 0.75 | 0.5

export default function LetterScreen({ letter }: { letter: Letter }) {
  const clips = useMemo(() => clipsFor(letter), [letter])
  const [clip, setClip] = useState<Clip>(clips[1])
  const [p, setP] = useState<number>(KEYFRAMES[2].at)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState<Speed>(1)
  const [placeholder, setPlaceholder] = useState(false)
  const [layers, setLayers] = useState({ labels: false, airflow: true, voice: true, heavy: true })
  const [sifah, setSifah] = useState<string | null>(null)
  const [now, setNow] = useState(0)
  const reduce = useStore((s) => s.settings.reduceMotion)
  const raf = useRef(0)
  const run = useRef(0)

  useEffect(() => { setClip(clips[1]); setP(KEYFRAMES[2].at) }, [clips])
  useEffect(() => () => { cancelAnimationFrame(raf.current); stopAll() }, [])

  // Idle loop for vibration / airflow shimmer
  useEffect(() => {
    if (reduce) return
    let id = 0
    const tick = (t: number) => { setNow(t); id = requestAnimationFrame(tick) }
    id = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(id)
  }, [reduce])

  const track = useMemo(() => buildTrack(letter, clip), [letter, clip])
  const { pose, flowing } = sample(track, p)

  async function play(c = clip) {
    const myRun = ++run.current
    cancelAnimationFrame(raf.current)
    setPlaying(true)
    const muted = speed === 0.5
    const res = await playClip(letterClipBase(letter.id, c.key), speed === 0.5 ? 1 : speed, 1.6, muted)
    if (myRun !== run.current) return
    setPlaceholder(res.placeholder)
    const dur = (speed === 0.5 ? res.duration * 2 : res.duration) * 1000
    if (reduce) {
      setP(KEYFRAMES[2].at)
      await res.done
      if (myRun === run.current) setPlaying(false)
    } else {
      const start = performance.now()
      const step = (t: number) => {
        if (myRun !== run.current) return
        const q = Math.min(1, (t - start) / dur)
        setP(q)
        if (q < 1) raf.current = requestAnimationFrame(step)
        else { setPlaying(false); setP(KEYFRAMES[2].at) }
      }
      raf.current = requestAnimationFrame(step)
    }
    markLetter(letter.id, { watched: true })
  }

  function stop() { run.current++; cancelAnimationFrame(raf.current); stopAll(); setPlaying(false) }

  function pick(c: Clip) { stop(); setClip(c); setP(KEYFRAMES[2].at); play(c) }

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
        <VocalTract pose={pose} highlight={[letter.makhraj]} layers={layers} heavy={heavyNow} flowing={flowing} t={now}
          title={`${letter.name}: ${letter.frameText}`} className="tract" />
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
          <input type="range" min={0} max={1000} value={Math.round(p * 1000)} aria-label="Scrub the animation"
            onChange={(e) => { stop(); setP(+e.target.value / 1000) }} />
          <div className="keyframes">
            {KEYFRAMES.map((k) => (
              <button key={k.label} className={Math.abs(p - k.at) < 0.04 ? 'on' : ''} onClick={() => { stop(); setP(k.at) }}>{k.label}</button>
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
