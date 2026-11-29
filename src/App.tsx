import { useState } from 'react'
import { byId } from './data/letters'
import { patternById } from './data/trainer'
import { getState, setSetting } from './store'
import { go, useRoute } from './ui'
import Home from './screens/Home'
import LetterScreen from './screens/LetterScreen'
import PairDrill from './screens/PairDrill'
import SayIt from './screens/SayIt'
import { PatternScreen, StepScreen, TrainerHub } from './screens/Trainer'
import { Credits, Install, MapScreen, Settings, Welcome } from './screens/Other'
import { letterClipBase } from './audio'

export default function App() {
  const r = useRoute()
  // Teacher share links (anything other than the home page) skip onboarding.
  const [welcome, setWelcome] = useState(() => !getState().settings.welcomed && r.length === 0)
  if (welcome) return <Welcome onDone={() => { setSetting('welcomed', true); setWelcome(false) }} />

  const [a, b, c] = r
  if (a === 'letter' && b) {
    const l = byId(b)
    if (!l) return <NotFound />
    if (c === 'pairs' && l.pair) return <PairDrill key={l.id} letter={l} />
    if (c === 'say') return (
      <SayIt key={l.id} title={`Say ${l.name}`} modelBase={letterClipBase(l.id, 'alif')} modelText={`${l.glyph}َا`}
        checks={l.selfCheck} backTo={`letter/${l.id}`} letterId={l.id} />
    )
    return <LetterScreen key={l.id} letter={l} />
  }
  if (a === 'trainer') {
    if (!b) return <TrainerHub />
    const p = patternById(b)
    if (!p) return <NotFound />
    const step = c ? p.steps.find((s) => s.n === +c) : undefined
    if (step) return <StepScreen key={p.id + step.n} pattern={p} step={step} />
    return <PatternScreen pattern={p} />
  }
  if (a === 'map') return <MapScreen />
  if (a === 'settings') return <Settings />
  if (a === 'credits') return <Credits />
  if (a === 'install') return <Install />
  if (!a) return <Home />
  return <NotFound />
}

function NotFound() {
  return (
    <div className="screen pad center">
      <p>Page not found.</p>
      <button className="btn primary" onClick={() => go('')}>Go to letters</button>
    </div>
  )
}
