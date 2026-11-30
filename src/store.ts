import { useSyncExternalStore } from 'react'

// Everything is saved on the learner's own phone (localStorage). No accounts, no server.

export interface LetterProgress { watched?: boolean; drill?: boolean; said?: boolean }
export interface State {
  letters: Record<string, LetterProgress>
  trainer: Record<string, Record<number, number>> // pattern -> step -> best score (0-5)
  settings: { drawStyle: 'classic' | 'medical' | 'bold' | 'soft'; translit: boolean; reduceMotion: boolean; holdToRecord: boolean; arabicScale: number; welcomed: boolean; lastLetter?: string }
}

const KEY = 'qm-state-v1'
const prefersReduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const initial: State = {
  letters: {},
  trainer: {},
  settings: { drawStyle: 'classic', translit: true, reduceMotion: !!prefersReduced, holdToRecord: false, arabicScale: 1, welcomed: false },
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return initial
    const s = JSON.parse(raw)
    return { ...initial, ...s, settings: { ...initial.settings, ...s.settings } }
  } catch {
    return initial
  }
}

let state = load()
const subs = new Set<() => void>()

export function update(fn: (s: State) => State) {
  state = fn(state)
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage full or blocked */ }
  subs.forEach((f) => f())
}

export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb) }, () => sel(state))
}

export const getState = () => state

export function markLetter(id: string, patch: LetterProgress) {
  update((s) => ({ ...s, letters: { ...s.letters, [id]: { ...s.letters[id], ...patch } }, settings: { ...s.settings, lastLetter: id } }))
}

export function setSetting<K extends keyof State['settings']>(k: K, v: State['settings'][K]) {
  update((s) => ({ ...s, settings: { ...s.settings, [k]: v } }))
}

export function setStepScore(pattern: string, step: number, score: number) {
  update((s) => {
    const prev = s.trainer[pattern]?.[step] ?? 0
    return { ...s, trainer: { ...s.trainer, [pattern]: { ...s.trainer[pattern], [step]: Math.max(prev, score) } } }
  })
}

export function resetProgress() {
  update((s) => ({ ...s, letters: {}, trainer: {} }))
}

export const letterDone = (p?: LetterProgress) => [p?.watched, p?.drill, p?.said].filter(Boolean).length
