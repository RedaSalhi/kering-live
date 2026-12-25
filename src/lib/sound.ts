// Sound effects synthesised with the Web Audio API: no audio files to load or license.
// Browsers only allow audio after a user gesture on the page; unlock() is called on the first click/key.
import type { SoundName } from "./protocol"

let ctx: AudioContext | null = null
let master: GainNode | null = null

export function unlockAudio() {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.gain.value = 0.55
    const comp = ctx.createDynamicsCompressor()
    master.connect(comp).connect(ctx.destination)
  }
  if (ctx.state === "suspended") void ctx.resume()
  return ctx
}

export const audioReady = () => Boolean(ctx && ctx.state === "running")

function tone(freq: number, start: number, dur: number, type: OscillatorType, peak: number, glideTo?: number) {
  const c = ctx!, o = c.createOscillator(), g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, start)
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, start + dur)
  g.gain.setValueAtTime(0.0001, start)
  g.gain.exponentialRampToValueAtTime(peak, start + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  o.connect(g).connect(master!)
  o.start(start)
  o.stop(start + dur + 0.05)
}

function noise(start: number, dur: number, filterFrom: number, filterTo: number, peak: number, q = 0.8) {
  const c = ctx!
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
  src.buffer = buf
  f.type = "bandpass"; f.Q.value = q
  f.frequency.setValueAtTime(filterFrom, start)
  f.frequency.exponentialRampToValueAtTime(filterTo, start + dur)
  g.gain.setValueAtTime(0.0001, start)
  g.gain.exponentialRampToValueAtTime(peak, start + dur * 0.35)
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  src.connect(f).connect(g).connect(master!)
  src.start(start)
}

export function play(name: SoundName) {
  if (!ctx || ctx.state !== "running") return
  const t = ctx.currentTime
  switch (name) {
    case "chime": // two soft bell partials, a fifth apart
      ;[880, 1318.5, 1760].forEach((f, i) => tone(f, t + i * 0.09, 1.6, "sine", 0.16 / (i + 1)))
      break
    case "whoosh":
      noise(t, 0.7, 300, 4200, 0.5, 0.7)
      break
    case "impact": // low hit with a short body
      tone(110, t, 0.9, "sine", 0.7, 38)
      noise(t, 0.25, 900, 200, 0.35, 0.5)
      break
    case "tick":
      tone(2200, t, 0.05, "square", 0.08)
      break
    case "rise": // tension riser into a bright note
      noise(t, 1.4, 200, 6000, 0.35, 1.2)
      tone(220, t, 1.4, "sawtooth", 0.05, 880)
      tone(1760, t + 1.35, 1.0, "sine", 0.18)
      break
    case "applause": // many short filtered noise bursts
      for (let i = 0; i < 90; i++) noise(t + Math.random() * 2.4, 0.06 + Math.random() * 0.05, 1500 + Math.random() * 2500, 1200, 0.18, 1.5)
      break
  }
}
