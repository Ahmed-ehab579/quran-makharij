import { useEffect, useMemo, useRef, useState } from 'react'
import { PATTERNS, Pattern, Step, Syl } from '../data/trainer'
import { Recorder, playClip, playUrl, stopAll, trainerClipBase } from '../audio'
import { setStepScore, useStore } from '../store'
import { Ar, DraftNote, PlaceholderTag, TabBar, TopBar, WeightBadge, go } from '../ui'
import VocalTract from '../vocal/VocalTract'
import { trainerPose } from '../vocal/timeline'
import { REST, lerpPose } from '../vocal/geometry'

export function TrainerHub() {
  const scores = useStore((s) => s.trainer)
  return (
    <div className="screen">
      <TopBar title="Heavy / light trainer" />
      <main className="pad">
        <p className="lead">Heavy = the back of the tongue lifts. Light = it drops. The vowel after a letter takes that letter's weight.</p>
        {PATTERNS.map((p) => {
          const done = p.steps.filter((s) => (scores[p.id]?.[s.n] ?? 0) >= 4).length
          return (
            <a key={p.id} className="pattern-card" href={`#/trainer/${p.id}`}>
              <div className="pattern-top">
                <strong>{p.name}</strong>
                <span className="shape">{p.shape.map((h, i) => <span key={i} className={h ? 'h' : 'l'}>{h ? '▲' : '▼'}</span>)}</span>
              </div>
              <Chain syl={p.steps[1].items[0].syl} />
              <div className="bar"><span style={{ width: `${(done / 6) * 100}%` }} /></div>
              <small className="muted">{done} of 6 steps</small>
            </a>
          )
        })}
        <div style={{ height: 80 }} />
      </main>
      <TabBar active="trainer" />
    </div>
  )
}

export function PatternScreen({ pattern }: { pattern: Pattern }) {
  const scores = useStore((s) => s.trainer[pattern.id] ?? {})
  const [tip, setTip] = useState<number | null>(null)
  return (
    <div className="screen">
      <TopBar title={pattern.name} onBack={() => go('trainer')} />
      <main className="pad">
        <p className="lead">{pattern.cue}</p>
        <ol className="steps">
          {pattern.steps.map((s) => {
            const unlocked = s.n === 1 || (scores[s.n - 1] ?? 0) >= 4
            const best = scores[s.n] ?? 0
            return (
              <li key={s.n}>
                <button className={`step-row ${unlocked ? '' : 'locked'}`} onClick={() => (unlocked ? go(`trainer/${pattern.id}/${s.n}`) : setTip(s.n))}>
                  <span className="step-n">{best >= 4 ? '✓' : unlocked ? s.n : '🔒'}</span>
                  <span className="step-t"><strong>{s.title}</strong><small>{s.hint}</small></span>
                  {best > 0 && <span className="muted small">{best}/5</span>}
                </button>
                {tip === s.n && <p className="muted small">Finish step {s.n - 1} first (4 of 5).</p>}
              </li>
            )
          })}
        </ol>
        <DraftNote items={['Step 3 and 4 syllables are generated drafts', 'Order of tafkhīm grades (step 3)', 'Using طَيْرًا in Heavy, light, heavy', 'Recording "leaked" syllables for step 1']} />
      </main>
    </div>
  )
}

/** A syllable chain, read right to left, with ▲/▼ under each syllable. */
export function Chain({ syl, active = -1, word }: { syl: Syl[]; active?: number; word?: boolean }) {
  return (
    <div className="chain" dir="rtl">
      {syl.map((s, i) => (
        <span key={i} className={`syl ${i === active ? 'on' : ''} ${s.heavy ? 'heavy' : 'light'}`}>
          <Ar size="lg">{s.ar}</Ar>
          {!word && <span className="syl-mark" dir="ltr">{s.heavy ? '▲ Heavy' : '▼ Light'}</span>}
        </span>
      ))}
    </div>
  )
}

export function StepScreen({ pattern, step }: { pattern: Pattern; step: Step }) {
  const drawStyle = useStore((s) => s.settings.drawStyle)
  const [i, setI] = useState(0)
  const [score, setScore] = useState(0)
  const [answered, setAnswered] = useState<null | boolean>(null)
  const [active, setActive] = useState(-1)
  const [placeholder, setPlaceholder] = useState(false)
  const [recUrl, setRecUrl] = useState('')
  const [recOn, setRecOn] = useState(false)
  const rec = useRef(new Recorder())
  const total = step.items.length
  const item = step.items[i]
  const isWord = !!item?.ref
  // listen step: is option A the correct one?
  const order = useMemo(() => step.items.map(() => Math.random() < 0.5), [step])
  useEffect(() => { setI(0); setScore(0); setAnswered(null) }, [step])
  useEffect(() => () => stopAll(), [])

  // drive the mini diagram: the active syllable's weight
  const heavyNow = active >= 0 && item ? item.syl[active]?.heavy : null
  const pose = heavyNow === null ? REST : lerpPose(REST, trainerPose(!!heavyNow), 1)

  async function playModel(leak = false) {
    const r = await playClip(trainerClipBase(item.id, leak), 1, 0.5 * item.syl.length + 0.4)
    setPlaceholder(r.placeholder)
    if (!isWord) {
      // highlight syllables right to left in time with the clip
      const per = r.duration / item.syl.length
      item.syl.forEach((_, k) => setTimeout(() => setActive(k), per * k * 1000))
      setTimeout(() => setActive(-1), r.duration * 1000 + 150)
    }
    await r.done
  }

  function mark(ok: boolean) {
    setAnswered(ok)
    if (ok) setScore((s) => s + 1)
  }

  function next() {
    setAnswered(null); setRecUrl(''); setActive(-1)
    if (i + 1 >= total) {
      const finalScore = Math.round((score / total) * 5)
      setStepScore(pattern.id, step.n, finalScore)
      setI(total)
    } else setI(i + 1)
  }

  if (i >= total) {
    const s5 = Math.round((score / total) * 5)
    const pass = s5 >= 4
    const nextStep = pattern.steps.find((s) => s.n === step.n + 1)
    return (
      <div className="screen">
        <TopBar title="Result" onBack={() => go(`trainer/${pattern.id}`)} />
        <main className="pad center">
          <div className="result-score">{score} / {total}</div>
          <p>{pass ? 'Step passed.' : 'You need 4 of 5 to unlock the next step. Try once more.'}</p>
          {placeholder && <p className="muted small">Audio is still placeholder tones until Ahmed's clips are added.</p>}
          <div className="stack">
            {pass && nextStep && <button className="btn primary" onClick={() => { setI(0); setScore(0); go(`trainer/${pattern.id}/${nextStep.n}`) }}>Next: {nextStep.title}</button>}
            {!pass && <button className="btn primary" onClick={() => { setI(0); setScore(0) }}>Try again</button>}
            <button className="btn ghost" onClick={() => go(`trainer/${pattern.id}`)}>Back to steps</button>
          </div>
        </main>
      </div>
    )
  }

  const aCorrect = order[i]
  return (
    <div className="screen">
      <TopBar title={`${step.n}. ${step.title}`} onBack={() => go(`trainer/${pattern.id}`)} />
      <main className="pad center">
        <div className="dots">{step.items.map((_, k) => <span key={k} className={k < i ? 'done' : k === i ? 'now' : ''} />)}</div>
        <p className="muted">{step.hint}</p>
        <Chain syl={item.syl} active={active} word={isWord} />
        {item.ref && <p className="muted small">{item.ref} · check against the muṣḥaf</p>}
        <div className="mini-tract">
          <VocalTract style={drawStyle} pose={pose} heavy={!!heavyNow} layers={{ heavy: false }} className="mini" title="Back of the tongue rising and falling" />
          <div className="mini-label">{heavyNow === null ? 'Tongue at rest' : <WeightBadge heavy={!!heavyNow} label={heavyNow ? 'Heavy: back lifts' : 'Light: back drops'} />}</div>
        </div>

        {step.type === 'listen' && (
          <>
            <div className="row center-row">
              <button className="btn secondary" onClick={() => playModel(!aCorrect)}>▶ Sound A</button>
              <button className="btn secondary" onClick={() => playModel(aCorrect)}>▶ Sound B</button>
            </div>
            <PlaceholderTag show={placeholder} />
            {answered === null ? (
              <div className="row center-row">
                <button className="btn ghost" onClick={() => mark(aCorrect)}>A is correct</button>
                <button className="btn ghost" onClick={() => mark(!aCorrect)}>B is correct</button>
              </div>
            ) : (
              <div className="stack"><p>{answered ? 'Correct.' : `Not quite: ${aCorrect ? 'A' : 'B'} was correct.`}</p><button className="btn primary" onClick={next}>Next</button></div>
            )}
          </>
        )}

        {step.type === 'repeat' && (
          <>
            <button className="play-btn big" onClick={() => playModel()} aria-label="Play Ahmed">▶</button>
            <PlaceholderTag show={placeholder} />
            <p className="muted">Listen, then say it out loud. Did it match?</p>
            {answered === null ? (
              <div className="row center-row">
                <button className="btn ghost" onClick={() => mark(false)}>Not yet</button>
                <button className="btn primary" onClick={() => mark(true)}>Got it</button>
              </div>
            ) : <button className="btn primary" onClick={next}>Next</button>}
          </>
        )}

        {step.type === 'record' && (
          <>
            <div className="row center-row">
              <button className="btn ghost" onClick={() => playModel()}>▶ Ahmed</button>
              {Recorder.supported() && (
                <button className={`rec-btn small ${recOn ? 'on' : ''}`} onClick={async () => {
                  if (recOn) { setRecUrl(await rec.current.stop()); setRecOn(false) }
                  else { try { await rec.current.start(10, async () => { setRecUrl(await rec.current.stop()); setRecOn(false) }); setRecOn(true) } catch { /* mic denied */ } }
                }}>{recOn ? '■ Stop' : '● Record'}</button>
              )}
              {recUrl && <button className="btn ghost" onClick={async () => { await playModel(); await playUrl(recUrl) }}>▶ Both</button>}
            </div>
            <PlaceholderTag show={placeholder} />
            <p>Did the vowel after the light letter stay thin?</p>
            {answered === null ? (
              <div className="row center-row">
                <button className="btn ghost" onClick={() => mark(false)}>Not yet</button>
                <button className="btn primary" onClick={() => mark(true)}>Yes</button>
              </div>
            ) : <button className="btn primary" onClick={next}>Next</button>}
          </>
        )}
      </main>
    </div>
  )
}
