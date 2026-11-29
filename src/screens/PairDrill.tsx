import { useMemo, useState } from 'react'
import { Letter, byId } from '../data/letters'
import { letterClipBase, playClip } from '../audio'
import { markLetter } from '../store'
import { Ar, PlaceholderTag, TopBar, go } from '../ui'

const ROUNDS = 5

/** S4: hear one sound, tap which letter it was. */
export default function PairDrill({ letter }: { letter: Letter }) {
  const other = byId(letter.pair!)!
  const answers = useMemo(() => Array.from({ length: ROUNDS }, () => (Math.random() < 0.5 ? letter : other)), [letter, other])
  const sides = useMemo(() => Array.from({ length: ROUNDS }, () => Math.random() < 0.5), [])
  const [i, setI] = useState(0)
  const [score, setScore] = useState(0)
  const [picked, setPicked] = useState<string | null>(null)
  const [placeholder, setPlaceholder] = useState(false)
  const [played, setPlayed] = useState(false)

  const target = answers[i]
  const tiles = sides[i] ? [letter, other] : [other, letter]

  async function play() {
    const r = await playClip(letterClipBase(target.id, 'alif'), 1, 1.0)
    setPlaceholder(r.placeholder)
    setPlayed(true)
  }

  function choose(l: Letter) {
    if (picked) return
    setPicked(l.id)
    const ok = l.id === target.id
    if (ok) { setScore((s) => s + 1); navigator.vibrate?.(30) }
  }

  function next() {
    if (i + 1 >= ROUNDS) {
      const final = score
      if (final >= 4) markLetter(letter.id, { drill: true })
      setI(ROUNDS)
      return
    }
    setI(i + 1); setPicked(null); setPlayed(false)
  }

  if (i >= ROUNDS) {
    const pass = score >= 4
    return (
      <div className="screen">
        <TopBar title="Result" onBack={() => go(`letter/${letter.id}`)} />
        <main className="pad center">
          <div className="result-score">{score} / {ROUNDS}</div>
          <p>{pass ? 'Well done. Your ear can tell them apart.' : 'Not yet. Listen to both sounds side by side, then try again.'}</p>
          {placeholder && <p className="muted small">These were placeholder tones, so this score means nothing yet. Real clips come with Ahmed's recordings.</p>}
          <div className="stack">
            {!pass && <button className="btn secondary" onClick={() => { setI(0); setScore(0); setPicked(null) }}>Try again</button>}
            <button className="btn primary" onClick={() => go(`letter/${letter.id}/say`)}>Say it yourself</button>
            <button className="btn ghost" onClick={() => go(`letter/${letter.id}`)}>Back to {letter.name}</button>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="screen">
      <TopBar title={<>Which one? <Ar size="sm">{letter.glyph}</Ar> or <Ar size="sm">{other.glyph}</Ar></>} onBack={() => go(`letter/${letter.id}`)} />
      <main className="pad center">
        <div className="dots" aria-label={`Item ${i + 1} of ${ROUNDS}`}>
          {Array.from({ length: ROUNDS }, (_, k) => <span key={k} className={k < i ? 'done' : k === i ? 'now' : ''} />)}
        </div>
        <button className="play-btn big" onClick={play} aria-label="Play the sound">▶</button>
        <PlaceholderTag show={placeholder} />
        <p className="muted">{played ? 'Tap the letter you heard.' : 'Tap play to hear one sound.'}</p>
        <div className="answer-row">
          {tiles.map((l) => {
            const state = picked ? (l.id === target.id ? 'right' : picked === l.id ? 'wrong' : '') : ''
            return (
              <button key={l.id} className={`answer ${state}`} onClick={() => choose(l)} disabled={!played}>
                <Ar size="glyph">{l.glyph}{'َ'}ا</Ar>
                <span>{l.name}</span>
                {state === 'right' && <span className="mark">✓</span>}
              </button>
            )
          })}
        </div>
        {picked && (
          <div className="stack">
            <p>{picked === target.id ? 'Correct.' : <>It was <Ar size="sm">{target.glyph}</Ar> ({target.name}).</>}</p>
            {picked !== target.id && (
              <div className="row">
                <button className="btn ghost" onClick={() => playClip(letterClipBase(letter.id, 'alif'))}>Hear <Ar size="sm">{letter.glyph}</Ar></button>
                <button className="btn ghost" onClick={() => playClip(letterClipBase(other.id, 'alif'))}>Hear <Ar size="sm">{other.glyph}</Ar></button>
              </div>
            )}
            <button className="btn primary" onClick={next}>Next</button>
          </div>
        )}
      </main>
    </div>
  )
}
