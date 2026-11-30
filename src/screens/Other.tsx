import { useState } from 'react'
import VocalTract from '../vocal/VocalTract'
import { REST } from '../vocal/geometry'
import { LETTERS, MAKHARIJ } from '../data/letters'
import { playClip } from '../audio'
import { resetProgress, setSetting, useStore } from '../store'
import { Ar, PlaceholderTag, Sheet, TabBar, TopBar, go } from '../ui'

export function MapScreen() {
  const drawStyle = useStore((x) => x.settings.drawStyle)
  const [zone, setZone] = useState<number | null>(null)
  const m = zone ? MAKHARIJ[zone] : null
  const pilot = zone ? LETTERS.filter((l) => l.makhraj === zone) : []
  return (
    <div className="screen">
      <TopBar title="The 17 makharij" />
      <main className="pad">
        <p className="lead">Following Ibn al-Jazari. Tap a numbered area.</p>
        <VocalTract style={drawStyle} pose={{ ...REST, velum: 0.5 }} map highlight={zone ? [zone] : []} onZone={setZone} className="tract map" title="Map of the 17 makharij" />
        <ol className="legend">
          {Object.entries(MAKHARIJ).map(([n, z]) => (
            <li key={n}><button onClick={() => setZone(+n)}><b>{n}</b> {z.ar && <Ar size="sm">{z.ar}</Ar>} <span>{z.en}</span> <span className="muted">{/[a-z]/.test(z.letters) ? z.letters : <Ar size="sm">{z.letters}</Ar>}</span></button></li>
          ))}
        </ol>
        <p className="muted small">Number 8 (side of the tongue) and the side edges for ل happen at the side of the mouth, so they are shown dashed in this middle cut.</p>
        <div style={{ height: 80 }} />
      </main>
      <Sheet open={!!zone} onClose={() => setZone(null)} label="Makhraj">
        {m && (
          <div>
            <h2>{zone}. {m.ar && <Ar size="md">{m.ar}</Ar>}</h2>
            <p>{m.en}</p>
            <p className="muted">Letters: {/[a-z]/.test(m.letters) ? m.letters : <Ar size="md">{m.letters}</Ar>}</p>
            {pilot.length > 0 ? (
              <div className="row">{pilot.map((l) => <button key={l.id} className="btn secondary" onClick={() => go(`letter/${l.id}`)}><Ar size="md">{l.glyph}</Ar> {l.name}</button>)}</div>
            ) : <p className="muted">Coming after the pilot.</p>}
          </div>
        )}
      </Sheet>
      <TabBar active="map" />
    </div>
  )
}

export function Settings() {
  const s = useStore((x) => x.settings)
  const [confirm, setConfirm] = useState(false)
  return (
    <div className="screen">
      <TopBar title="Settings" onBack={() => go('')} />
      <main className="pad">
        <div className="group">
          <label className="set-row"><span>Interface language</span><select disabled value="en"><option value="en">English</option></select></label>
          <label className="set-row"><span>Arabic text size</span>
            <input type="range" min={0.8} max={1.6} step={0.1} value={s.arabicScale} onChange={(e) => setSetting('arabicScale', +e.target.value)} /></label>
          <div className="set-preview"><Ar size="lg">بِسْمِ</Ar></div>
          <div className="set-row"><span>Drawing style</span>
            <select value={s.drawStyle} onChange={(e) => setSetting('drawStyle', e.target.value as typeof s.drawStyle)}>
              <option value="classic">A. Classic</option><option value="medical">B. Medical detail</option>
              <option value="bold">C. Bold</option><option value="soft">D. Soft</option>
            </select></div>
          <label className="set-row"><span>Transliteration</span><input type="checkbox" checked={s.translit} onChange={(e) => setSetting('translit', e.target.checked)} /></label>
          <label className="set-row"><span>Reduce motion</span><input type="checkbox" checked={s.reduceMotion} onChange={(e) => setSetting('reduceMotion', e.target.checked)} /></label>
          <label className="set-row"><span>Hold to record</span><input type="checkbox" checked={s.holdToRecord} onChange={(e) => setSetting('holdToRecord', e.target.checked)} /></label>
        </div>
        <div className="group">
          <a className="set-row link" href="#/install"><span>Add to Home Screen</span><span>›</span></a>
          <a className="set-row link" href="#/credits"><span>About and credits</span><span>›</span></a>
          <button className="set-row link danger" onClick={() => setConfirm(true)}><span>Reset progress</span></button>
        </div>
        {confirm && (
          <div className="card warn-card">
            <p>This deletes your progress on this phone (letters and trainer steps). Recordings are never saved, so nothing else is lost.</p>
            <div className="row"><button className="btn ghost" onClick={() => setConfirm(false)}>Cancel</button><button className="btn danger" onClick={() => { resetProgress(); setConfirm(false) }}>Reset</button></div>
          </div>
        )}
        <p className="muted small center">Pilot build {__BUILD__}</p>
      </main>
    </div>
  )
}

export function Credits() {
  return (
    <div className="screen">
      <TopBar title="About and credits" onBack={() => go('settings')} />
      <main className="pad prose">
        <h2>About</h2>
        <p>Quran Makharij shows and plays where each Arabic letter is made, for beginners whose first language is English. This is a pilot test build.</p>
        <h2>Reciter and review</h2>
        <p>Recitation: Ahmed (ḥāfiẓ, holds an ijazah). Recordings are not added yet; you hear placeholder tones. No text-to-speech is ever used.</p>
        <p>Content follows Ibn al-Jazari's 17 makharij and is <b>pending ijazah review</b>. Ijazah chain: to be added.</p>
        <h2>Artwork</h2>
        <p>The side view of the head, the tongue animation and the makhraj map were drawn in code for this app. No third-party images are used.</p>
        <h2>Fonts and software</h2>
        <ul>
          <li>Amiri Quran, by Khaled Hosny. SIL Open Font License 1.1.</li>
          <li>Noto Naskh Arabic, by Google. SIL Open Font License 1.1.</li>
          <li>Inter, by Rasmus Andersson. SIL Open Font License 1.1.</li>
          <li>React (MIT), Vite (MIT), vite-plugin-pwa and Workbox (MIT).</li>
        </ul>
        <p className="muted small">Quranic words are typed from the Phase 3 draft and must be checked against a printed muṣḥaf (Ḥafṣ ʿan ʿĀṣim).</p>
      </main>
    </div>
  )
}

export function Welcome({ onDone }: { onDone: () => void }) {
  const [card, setCard] = useState(0)
  const [ph, setPh] = useState(false)
  const cards = [
    <>
      <div className="welcome-glyph"><Ar size="glyph">ح</Ar></div>
      <h1>See where each letter is made</h1>
      <p>A side view of the head shows your tongue, throat and lips moving for each Arabic letter, with the reciter's voice.</p>
    </>,
    <>
      <h1>Sound on</h1>
      <p>Use headphones if you can. Tap to test:</p>
      <button className="btn secondary" onClick={async () => { const r = await playClip(`${import.meta.env.BASE_URL}audio/welcome/alhamdu`, 1, 1.2); setPh(r.placeholder) }}>▶ <Ar size="md">الْحَمْدُ</Ar></button>
      <PlaceholderTag show={ph} />
      <p className="muted small">No sound on iPhone? Check the silent switch on the side of your phone.</p>
    </>,
    <>
      <h1>Add it to your Home Screen</h1>
      <p>It then opens like an app, works offline, and keeps your progress.</p>
      <a className="btn secondary" href="#/install" onClick={onDone}>Show me how</a>
    </>,
  ]
  return (
    <div className="screen welcome">
      <main className="pad center">
        {cards[card]}
        <div className="dots">{cards.map((_, k) => <span key={k} className={k === card ? 'now' : k < card ? 'done' : ''} />)}</div>
        <button className="btn primary full" onClick={() => (card < cards.length - 1 ? setCard(card + 1) : onDone())}>{card < cards.length - 1 ? 'Next' : 'Start'}</button>
        {card < cards.length - 1 && <button className="btn ghost" onClick={onDone}>Skip</button>}
      </main>
    </div>
  )
}

export function Install() {
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  return (
    <div className="screen">
      <TopBar title="Add to Home Screen" onBack={() => go('')} />
      <main className="pad prose">
        {ios ? (
          <ol className="install-steps">
            <li>Open this page in <b>Safari</b>.</li>
            <li>Tap the <b>Share</b> button <span className="kbd">⬆︎</span> at the bottom of the screen.</li>
            <li>Scroll down and tap <b>Add to Home Screen</b>.</li>
            <li>Tap <b>Add</b>. Open the app from its new icon.</li>
          </ol>
        ) : (
          <ol className="install-steps">
            <li>Open this page in <b>Chrome</b>.</li>
            <li>Tap the menu <span className="kbd">⋮</span> at the top right.</li>
            <li>Tap <b>Add to Home screen</b> or <b>Install app</b>.</li>
            <li>Open the app from its new icon.</li>
          </ol>
        )}
        <p className="muted">Why: iPhone Safari can clear a website's saved progress after about 7 days without a visit. Installed apps keep it, and work offline.</p>
      </main>
    </div>
  )
}
