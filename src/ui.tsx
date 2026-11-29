import { ReactNode, useEffect, useState } from 'react'
import { useStore } from './store'

// ---- tiny hash router (works on GitHub Pages without server rules) ----
export function useRoute(): string[] {
  const get = () => (location.hash.replace(/^#\/?/, '') || '').split('/').filter(Boolean)
  const [r, setR] = useState(get)
  useEffect(() => {
    const f = () => { setR(get()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return r
}
export const go = (path: string) => { location.hash = '#/' + path.replace(/^\//, '') }
export const back = (fallback = '') => {
  if (history.length > 1 && document.referrer !== '' ) history.back()
  else go(fallback)
}

/** Arabic text, isolated right-to-left. */
export function Ar({ children, size = 'md', className = '' }: { children: ReactNode; size?: 'sm' | 'md' | 'lg' | 'xl' | 'glyph'; className?: string }) {
  const scale = useStore((s) => s.settings.arabicScale)
  return (
    <span lang="ar" dir="rtl" className={`ar ar-${size} ${className}`} style={{ ['--ars' as string]: scale }}>
      {children}
    </span>
  )
}

export function Translit({ children }: { children: ReactNode }) {
  const on = useStore((s) => s.settings.translit)
  return on ? <span className="tr">{children}</span> : null
}

export function TopBar({ title, onBack, right }: { title: ReactNode; onBack?: () => void; right?: ReactNode }) {
  return (
    <header className="topbar">
      {onBack ? <button className="icon-btn" onClick={onBack} aria-label="Back">‹</button> : <span className="brand-dot" aria-hidden>◐</span>}
      <h1>{title}</h1>
      <div className="topbar-right">
        {right}
        {!onBack && <a className="icon-btn" href="#/settings" aria-label="Settings">⚙︎</a>}
      </div>
    </header>
  )
}

export function TabBar({ active }: { active: string }) {
  const tabs = [
    { id: '', label: 'Letters', icon: 'ح' },
    { id: 'trainer', label: 'Trainer', icon: '▲▼' },
    { id: 'map', label: 'Map', icon: '◎' },
  ]
  return (
    <nav className="tabbar" aria-label="Main">
      {tabs.map((t) => (
        <a key={t.id} href={'#/' + t.id} className={active === t.id ? 'on' : ''} aria-current={active === t.id ? 'page' : undefined}>
          <span className="tab-icon" aria-hidden>{t.icon}</span>
          <span>{t.label}</span>
        </a>
      ))}
    </nav>
  )
}

export function WeightBadge({ heavy, label }: { heavy: boolean; label?: string }) {
  return (
    <span className={`badge ${heavy ? 'heavy' : 'light'}`}>
      {heavy ? '▲' : '▼'} {label ?? (heavy ? 'Heavy' : 'Light')}
    </span>
  )
}

export function DraftNote({ items }: { items?: string[] }) {
  return (
    <div className="draft" role="note">
      <strong>Draft · pending ijazah review.</strong> Content comes from the Phase 3 draft and has not been checked yet.
      {items && items.length > 0 && (
        <ul>{items.map((i) => <li key={i}>{i}</li>)}</ul>
      )}
    </div>
  )
}

export function Ring({ value, max = 3, size = 26 }: { value: number; max?: number; size?: number }) {
  const r = size / 2 - 3
  const c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} className="ring" aria-label={`${value} of ${max} steps done`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e4ddd0" strokeWidth={3} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1f7a6f" strokeWidth={3}
        strokeDasharray={`${(c * value) / max} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} strokeLinecap={value > 0 ? 'round' : 'butt'} />
    </svg>
  )
}

export function Sheet({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: ReactNode; label: string }) {
  if (!open) return null
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label={label} onClick={(e) => e.stopPropagation()}>
        <button className="sheet-close" onClick={onClose} aria-label="Close">×</button>
        {children}
      </div>
    </div>
  )
}

export function PlaceholderTag({ show }: { show: boolean }) {
  return show ? <span className="ph-tag" title="Ahmed's real recording will replace this">Placeholder audio</span> : null
}
