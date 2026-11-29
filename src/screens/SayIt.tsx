import { useEffect, useRef, useState } from 'react'
import { Recorder, playClip, playUrl } from '../audio'
import { markLetter, useStore } from '../store'
import { Ar, PlaceholderTag, TopBar, go } from '../ui'

interface Props {
  title: string
  /** Base path of the model clip (Ahmed) */
  modelBase: string
  modelText: string
  checks: string[]
  backTo: string
  onDone?: () => void
  letterId?: string
}

/** S5: record yourself, play yours vs Ahmed's, 3-item self-check. Nothing is uploaded. */
export default function SayIt({ title, modelBase, modelText, checks, backTo, onDone, letterId }: Props) {
  const hold = useStore((s) => s.settings.holdToRecord)
  const [stage, setStage] = useState<'intro' | 'rec' | 'have'>('intro')
  const [url, setUrl] = useState('')
  const [err, setErr] = useState('')
  const [answers, setAnswers] = useState<(boolean | null)[]>(checks.map(() => null))
  const [placeholder, setPlaceholder] = useState(false)
  const rec = useRef(new Recorder())

  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  async function start() {
    setErr('')
    try {
      await rec.current.start(10, () => stop())
      setStage('rec')
    } catch {
      setErr('The microphone is blocked. On iPhone: Settings › Safari › Microphone › Allow. On Android: tap the lock icon by the address and allow the microphone. You can still finish the self-check below.')
    }
  }
  async function stop() {
    const u = await rec.current.stop()
    if (u) { setUrl(u); setStage('have') }
  }
  async function model() {
    const r = await playClip(modelBase)
    setPlaceholder(r.placeholder)
    return r.done
  }
  async function both() {
    await model()
    await new Promise((r) => setTimeout(r, 300))
    if (url) await playUrl(url)
  }

  const allAnswered = answers.every((a) => a !== null)
  const finish = () => {
    if (letterId) markLetter(letterId, { said: true })
    onDone?.()
    go(backTo)
  }

  return (
    <div className="screen">
      <TopBar title={title} onBack={() => go(backTo)} />
      <main className="pad">
        <div className="model-row card">
          <Ar size="xl">{modelText}</Ar>
          <button className="btn ghost" onClick={model}>▶ Ahmed</button>
          <PlaceholderTag show={placeholder} />
        </div>

        <div className="rec-zone">
          {!Recorder.supported() && <p className="muted">Recording isn't supported in this browser. Try Safari on iPhone or Chrome on Android.</p>}
          {Recorder.supported() && (
            hold ? (
              <button className={`rec-btn ${stage === 'rec' ? 'on' : ''}`} onPointerDown={start} onPointerUp={stop} onPointerLeave={() => stage === 'rec' && stop()}>
                {stage === 'rec' ? 'Recording…' : 'Hold to record'}
              </button>
            ) : (
              <button className={`rec-btn ${stage === 'rec' ? 'on' : ''}`} onClick={() => (stage === 'rec' ? stop() : start())}>
                {stage === 'rec' ? '■ Stop' : '● Record'}
              </button>
            )
          )}
          <p className="muted small">Your recording stays on this phone and is never uploaded. Max 10 seconds.</p>
          {err && <p className="warn">{err}</p>}
        </div>

        {stage === 'have' && (
          <div className="row center-row">
            <button className="btn ghost" onClick={() => playUrl(url)}>▶ You</button>
            <button className="btn secondary" onClick={both}>▶ Play both (Ahmed, then you)</button>
          </div>
        )}

        <section className="card">
          <h2>Check yourself</h2>
          {checks.map((q, k) => (
            <div className="check" key={q}>
              <span>{q}</span>
              <div className="yn">
                <button className={answers[k] === true ? 'on' : ''} onClick={() => setAnswers(answers.map((a, j) => (j === k ? true : a)))}>Yes</button>
                <button className={answers[k] === false ? 'on' : ''} onClick={() => setAnswers(answers.map((a, j) => (j === k ? false : a)))}>Not yet</button>
              </div>
            </div>
          ))}
          <p className="muted small">Self-check questions are drafts for ijazah review.</p>
        </section>
        <button className="btn primary full" disabled={!allAnswered} onClick={finish}>Done</button>
      </main>
    </div>
  )
}
