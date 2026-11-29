import { AREA_ORDER, LETTERS, areaOf, byId, isHeavy } from '../data/letters'
import { letterDone, useStore } from '../store'
import { Ar, Ring, TabBar, TopBar } from '../ui'

export default function Home() {
  const progress = useStore((s) => s.letters)
  const last = useStore((s) => s.settings.lastLetter)
  const cont = last ? byId(last) : byId('hha')
  return (
    <div className="screen">
      <TopBar title="Quran Makharij" />
      <main className="pad">
        <div className="pilot-banner">Pilot build · test version. Audio and drawings are placeholders until reviewed.</div>
        {cont && (
          <a className="continue" href={`#/letter/${cont.id}`}>
            <Ar size="xl">{cont.glyph}</Ar>
            <div><strong>{last ? 'Continue' : 'Start here'}</strong><span>{cont.name}</span></div>
            <span aria-hidden>›</span>
          </a>
        )}
        {AREA_ORDER.map((area) => (
          <section key={area}>
            <h2 className="section-h">{area}</h2>
            <div className="grid">
              {LETTERS.filter((l) => areaOf(l) === area).map((l) => (
                <a key={l.id} href={`#/letter/${l.id}`} className="tile" aria-label={`${l.name}, ${l.weight === 'rule' ? 'heavy or light by rule' : isHeavy(l) ? 'heavy' : 'light'}, ${letterDone(progress[l.id])} of 3 steps done`}>
                  <Ar size="xl">{l.glyph}</Ar>
                  <span className="tile-name">{l.name}</span>
                  <span className="tile-foot">
                    <span className={`mini-badge ${l.weight === 'rule' ? 'rule' : isHeavy(l) ? 'heavy' : 'light'}`}>{l.weight === 'rule' ? '▲▼' : isHeavy(l) ? '▲' : '▼'}</span>
                    <Ring value={letterDone(progress[l.id])} size={22} />
                  </span>
                </a>
              ))}
            </div>
          </section>
        ))}
        <div style={{ height: 80 }} />
      </main>
      <TabBar active="" />
    </div>
  )
}
