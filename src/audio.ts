// Audio: plays Ahmed's real recordings when the file exists, otherwise a clearly
// marked placeholder tone. NEVER text-to-speech.
// To add a real clip, drop the file at the path printed by clipPath() (see AUDIO.md).

const BASE = import.meta.env.BASE_URL
const EXTS = ['m4a', 'mp3', 'wav']

export const letterClipBase = (letterId: string, clip: string) => `${BASE}audio/${letterId}/${clip}`
export const trainerClipBase = (itemId: string, leak = false) => `${BASE}audio/trainer/${itemId}${leak ? '-leak' : ''}`

const found = new Map<string, string | null>()

/** Find the real file for a clip (any of the allowed extensions), or null. */
export async function resolveClip(base: string): Promise<string | null> {
  if (found.has(base)) return found.get(base)!
  for (const ext of EXTS) {
    const url = `${base}.${ext}`
    // Offline: the service worker has the file cached
    try {
      if ('caches' in window && (await caches.match(url, { ignoreSearch: true }))) {
        found.set(base, url)
        return url
      }
    } catch { /* cache API unavailable */ }
    try {
      const r = await fetch(url, { method: 'HEAD', cache: 'no-cache' })
      const type = r.headers.get('content-type') || ''
      if (r.ok && !type.includes('text/html')) {
        found.set(base, url)
        return url
      }
    } catch {
      /* offline or missing */
    }
  }
  found.set(base, null)
  return null
}

let ctx: AudioContext | null = null
function audioCtx() {
  // iPhone: play through the silent switch where supported (Safari 17+)
  const nav = navigator as Navigator & { audioSession?: { type: string } }
  if (nav.audioSession) nav.audioSession.type = 'playback'
  if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

let current: HTMLAudioElement | null = null
let currentOsc: OscillatorNode | null = null

export function stopAll() {
  if (current) { current.pause(); current = null }
  if (currentOsc) { try { currentOsc.stop() } catch { /* already stopped */ } currentOsc = null }
}

/** A soft two-note placeholder tone so timing can be tested. Not speech. */
function playPlaceholder(seconds: number) {
  const c = audioCtx()
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(392, c.currentTime)
  osc.frequency.setValueAtTime(330, c.currentTime + seconds * 0.55)
  gain.gain.setValueAtTime(0, c.currentTime)
  gain.gain.linearRampToValueAtTime(0.12, c.currentTime + 0.04)
  gain.gain.setValueAtTime(0.12, c.currentTime + seconds - 0.08)
  gain.gain.linearRampToValueAtTime(0, c.currentTime + seconds)
  osc.connect(gain).connect(c.destination)
  osc.start()
  osc.stop(c.currentTime + seconds)
  currentOsc = osc
}

export interface PlayResult { placeholder: boolean; duration: number; done: Promise<void> }

/**
 * Play a clip. rate 1 or 0.75 (pitch kept). If no recording exists yet,
 * plays the placeholder tone for `fallbackSeconds`.
 */
export async function playClip(base: string, rate = 1, fallbackSeconds = 1.2, muted = false): Promise<PlayResult> {
  stopAll()
  const url = await resolveClip(base)
  if (!url) {
    const dur = fallbackSeconds / rate
    if (!muted) playPlaceholder(dur)
    return { placeholder: true, duration: dur, done: new Promise((r) => setTimeout(r, dur * 1000)) }
  }
  audioCtx()
  const a = new Audio(url)
  a.preservesPitch = true
  a.playbackRate = rate
  a.muted = muted
  current = a
  await new Promise<void>((res) => {
    if (a.readyState >= 1) res()
    else { a.onloadedmetadata = () => res(); a.onerror = () => res() }
  })
  const duration = (isFinite(a.duration) ? a.duration : fallbackSeconds) / rate
  const done = new Promise<void>((res) => { a.onended = () => res(); a.onerror = () => res() })
  await a.play().catch(() => undefined)
  return { placeholder: false, duration, done }
}

/** Play the user's own recording (a blob URL). */
export function playUrl(url: string): Promise<void> {
  stopAll()
  audioCtx()
  const a = new Audio(url)
  current = a
  return new Promise((res) => { a.onended = () => res(); a.onerror = () => res(); a.play().catch(() => res()) })
}

// ---------------------------------------------------------------------------
// Learner recording. Stays in memory on the phone, never uploaded.
// ---------------------------------------------------------------------------
export class Recorder {
  private rec: MediaRecorder | null = null
  private chunks: Blob[] = []
  private stream: MediaStream | null = null
  private timer: number | undefined

  static supported() { return typeof window !== 'undefined' && 'MediaRecorder' in window && !!navigator.mediaDevices }

  async start(maxSeconds = 10, onAutoStop?: () => void) {
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } })
    this.chunks = []
    this.rec = new MediaRecorder(this.stream)
    this.rec.ondataavailable = (e) => e.data.size && this.chunks.push(e.data)
    this.rec.start()
    this.timer = window.setTimeout(() => onAutoStop?.(), maxSeconds * 1000)
  }

  stop(): Promise<string> {
    window.clearTimeout(this.timer)
    return new Promise((res) => {
      if (!this.rec) return res('')
      this.rec.onstop = () => {
        const blob = new Blob(this.chunks, { type: this.rec?.mimeType || 'audio/mp4' })
        this.stream?.getTracks().forEach((t) => t.stop())
        res(URL.createObjectURL(blob))
      }
      this.rec.stop()
    })
  }
}

// ---------------------------------------------------------------------------
// Voice timing: where the sound starts and stops inside a recording, so the
// animation can put the tongue contact exactly on the sound.
// ---------------------------------------------------------------------------
export interface Timing { onset: number; offset: number; duration: number; placeholder: boolean }
const timings = new Map<string, Promise<Timing>>()

export function getTiming(base: string, fallbackSeconds = 1.0): Promise<Timing> {
  if (!timings.has(base)) timings.set(base, measure(base, fallbackSeconds))
  return timings.get(base)!
}

async function measure(base: string, fallbackSeconds: number): Promise<Timing> {
  const fallback = { onset: 0.05, offset: fallbackSeconds - 0.05, duration: fallbackSeconds, placeholder: true }
  const url = await resolveClip(base)
  if (!url) return fallback
  try {
    const buf = await (await fetch(url)).arrayBuffer()
    const OAC = window.OfflineAudioContext || (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext
    const ac = new OAC(1, 44100, 44100)
    const audio = await new Promise<AudioBuffer>((res, rej) => ac.decodeAudioData(buf, res, rej))
    const x = audio.getChannelData(0)
    const sr = audio.sampleRate
    const win = Math.round(sr * 0.01)
    const rms: number[] = []
    for (let i = 0; i + win <= x.length; i += win) {
      let s = 0
      for (let j = i; j < i + win; j++) s += x[j] * x[j]
      rms.push(Math.sqrt(s / win))
    }
    const peak = Math.max(...rms)
    const thr = Math.max(peak * 0.06, 0.003) // about 25 dB below the peak
    const first = rms.findIndex((v) => v > thr)
    let last = rms.length - 1
    while (last > 0 && rms[last] <= thr) last--
    return { onset: Math.max(0, first) * 0.01, offset: (last + 1) * 0.01, duration: audio.duration, placeholder: false }
  } catch {
    return { ...fallback, duration: fallbackSeconds, placeholder: false }
  }
}
