// Presenter screen: one Three.js stage behind a Reveal.js deck, driven by keyboard, mouse or the phone (Socket.IO locally, WebSockets via the public relay).
// Follow mode (?follow=ROOM): a teammate's own copy of the deck, kept in sync with the presenter over the relay,
// so everyone on a video call sees the slides in full quality at home.
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Reveal from "reveal.js"
import { Stage } from "@/stage/Stage"
import { SLIDES } from "@/deck/slides"
import { progressBus } from "@/deck/bus"
import { Laser, QrPanel, Hud, Tooltip, Blackout, FullscreenPrompt, type LaserState } from "@/deck/overlays"
import { enterFullscreen, exitFullscreen, isFullscreen, useFullscreen } from "@/lib/fullscreen"
import { connect, wakeRelay, RELAY_URL, type Link } from "@/lib/socket"
import { play, unlockAudio, audioReady } from "@/lib/sound"
import type { Command, SlideState, SoundName } from "@/lib/protocol"
import { prefersReducedMotion } from "@/lib/utils"

type RevealApi = InstanceType<typeof Reveal>
const SESSION_KEY = "kering-live-session"

export function Deck({ follow = null }: { follow?: string | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const revealRef = useRef<HTMLDivElement>(null)
  const deckRef = useRef<RevealApi | null>(null)
  const socketRef = useRef<Link | null>(null)
  const [stage, setStage] = useState<Stage | null>(null)
  const [index, setIndex] = useState(0)
  const [replays, setReplays] = useState<number[]>(() => SLIDES.map(() => 0))
  const [triggers, setTriggers] = useState<number[]>(() => SLIDES.map(() => 0))
  const [blackout, setBlackout] = useState(false)
  const [sounds, setSounds] = useState(!follow) // followers hear nothing unless they turn it on
  const [audioOk, setAudioOk] = useState(false)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [session, setSession] = useState<{ room: string; key: string } | null>(null)
  const [remotes, setRemotes] = useState(0)
  const [qr, setQr] = useState(false)
  const [links, setLinks] = useState<{ remote: string; follow: string } | null>(null)
  const [online, setOnline] = useState(false)
  const [followErr, setFollowErr] = useState<string | null>(null)
  const pending = useRef<SlideState | null>(null)
  const fxSeen = useRef<Record<number, { trigger: number; replay: number }>>({})
  const [laser, setLaser] = useState<LaserState | null>(null)
  const [slideRect, setSlideRect] = useState<DOMRect | null>(null)
  const [hud, setHud] = useState(true)
  const [hint, setHint] = useState(true)

  // live values for handlers registered once (Reveal keyboard, socket)
  const live = useRef({ index, sounds, stage })
  live.current = { index, sounds, stage }

  const snd = useCallback((name: SoundName, force = false) => {
    if (force || live.current.sounds) play(name)
  }, [])

  // ---------------------------------------------------------------- actions
  const bump = (set: typeof setReplays, i: number) => set((a) => a.map((v, k) => (k === i ? v + 1 : v)))
  const replay = useCallback(() => {
    const i = live.current.index
    bump(setReplays, i)
    if (SLIDES[i].scene !== "ambient") live.current.stage?.replay()
  }, [])
  const trigger = useCallback(() => {
    const i = live.current.index, def = SLIDES[i]
    if (!def.trigger) return replay()
    bump(setTriggers, i)
    def.onTrigger?.({ stage: live.current.stage, play: (s) => snd(s, true) })
  }, [replay, snd])
  const full = useFullscreen()
  const [fsPrompt, setFsPrompt] = useState<string | null>(null)
  const toggleFull = useCallback(() => {
    setFsPrompt(null)
    if (isFullscreen()) void exitFullscreen()
    else void enterFullscreen()
  }, [])
  // asked from the phone: leaving works remotely, entering needs a click or key on this machine
  const requestFull = useCallback(() => {
    if (isFullscreen()) { void exitFullscreen(); return }
    void enterFullscreen().then((ok) => { if (!ok) setFsPrompt("Full screen requested from the phone · click anywhere") })
  }, [])
  useEffect(() => { if (full) setFsPrompt(null) }, [full])
  useEffect(() => {
    if (!fsPrompt) return
    const go = (e: Event) => {
      if (e instanceof KeyboardEvent && (e.key === "f" || e.key === "F")) return // F already toggles
      if (e instanceof KeyboardEvent && e.key === "Escape") { setFsPrompt(null); return }
      void enterFullscreen(); setFsPrompt(null)
    }
    const t = window.setTimeout(() => setFsPrompt(null), 15000)
    window.addEventListener("pointerdown", go, true)
    window.addEventListener("keydown", go, true)
    return () => { clearTimeout(t); window.removeEventListener("pointerdown", go, true); window.removeEventListener("keydown", go, true) }
  }, [fsPrompt])

  useEffect(() => {
    const dbl = (e: MouseEvent) => { if (!(e.target as Element).closest("button, a, input, [data-tip]")) toggleFull() }
    window.addEventListener("dblclick", dbl)
    return () => window.removeEventListener("dblclick", dbl)
  }, [toggleFull])

  // laser watchdog: the phone repeats its point while a finger is down; silence means it was lost (locked
  // phone, dropped connection), so the dot never stays frozen on screen
  const laserAt = useRef(0)
  useEffect(() => {
    const t = window.setInterval(() => { if (laserAt.current && Date.now() - laserAt.current > 1200) { laserAt.current = 0; setLaser(null) } }, 250)
    return () => clearInterval(t)
  }, [])

  const handle = useCallback((c: Command) => {
    const d = deckRef.current, st = live.current.stage
    switch (c.type) {
      case "next": d?.next(); break
      case "prev": d?.prev(); break
      case "goto": d?.slide(Math.max(0, Math.min(SLIDES.length - 1, c.index))); break
      case "trigger": trigger(); break
      case "replay": replay(); break
      case "laser":
        laserAt.current = Date.now()
        setLaser((l) => (l && l.x === c.x && l.y === c.y && l.mode === c.mode ? l : { x: c.x, y: c.y, mode: c.mode }))
        break
      case "laserEnd": laserAt.current = 0; setLaser(null); break
      case "orbit": st?.orbitBy(c.dx, c.dy); break
      case "zoom": st?.zoomBy(c.delta); break
      case "scene":
        if (c.action === "autorotate") st?.toggleAuto()
        else if (c.action === "reset") st?.resetView()
        else { st?.doBurst(); snd("impact") }
        break
      case "sound": snd(c.name, true); break
      case "sounds": setSounds(c.on); break
      case "blackout": setBlackout((b) => !b); break
      case "fullscreen": requestFull(); break
      case "clock": setStartedAt(c.action === "start" ? Date.now() : null); break
    }
  }, [trigger, replay, snd, requestFull])

  // ---------------------------------------------------------------- stage
  useEffect(() => {
    const st = new Stage(canvasRef.current!)
    st.onProgress = progressBus.emit
    if (import.meta.env.DEV) (window as unknown as { __stage: Stage }).__stage = st
    setStage(st)
    return () => { st.dispose(); setStage(null) }
  }, [])

  // ---------------------------------------------------------------- reveal
  useEffect(() => {
    const reduced = prefersReducedMotion()
    const deck = new Reveal(revealRef.current!, {
      width: 1920, height: 1080, margin: 0, minScale: 0.1, maxScale: 3,
      controls: false, progress: false, slideNumber: false, hash: true, respondToHashChanges: true,
      center: false, overview: false, pause: false, help: true, embedded: false,
      transition: reduced ? "none" : "fade", transitionSpeed: "default", backgroundTransition: "none",
      keyboard: follow ? false : {
        66: () => setBlackout((b) => !b), 190: () => setBlackout((b) => !b),
        81: () => setQr((q) => !q), 83: () => setSounds((s) => !s), 84: () => trigger(), 82: () => replay(),
        70: () => toggleFull(), // Reveal's own F would put only the slides in full screen, without the 3D stage
      },
    })
    let alive = true
    const sync = () => {
      const i = deck.getIndices().h
      setIndex(i)
      const s = revealRef.current?.querySelector(".slides")
      if (s) setSlideRect(s.getBoundingClientRect())
    }
    deck.initialize().then(() => {
      if (!alive) return
      deckRef.current = deck
      sync()
      if (pending.current) { applyRef.current(pending.current); pending.current = null }
      deck.on("slidechanged", sync)
      deck.on("resize", sync)
    })
    const onResize = () => { const s = revealRef.current?.querySelector(".slides"); if (s) setSlideRect(s.getBoundingClientRect()) }
    window.addEventListener("resize", onResize)
    return () => {
      alive = false
      window.removeEventListener("resize", onResize)
      try { deck.destroy() } catch { /* not initialised yet */ }
      deckRef.current = null
    }
  }, [trigger, replay, follow, toggleFull])

  // slide change: stage scene, sound, clock
  const first = useRef(true)
  useEffect(() => {
    const def = SLIDES[index]
    stage?.setMode(def.scene)
    if (first.current) { first.current = false; return }
    snd(def.enterSound ?? "whoosh")
    if (index > 0) setStartedAt((t) => t ?? Date.now())
    setHint(false)
  }, [index, stage, snd])

  // ---------------------------------------------------------------- follow mode: mirror the presenter
  const applyState = useCallback((st: SlideState) => {
    const d = deckRef.current
    if (!d) { pending.current = st; return }
    if (d.getIndices().h !== st.index) d.slide(st.index)
    setBlackout(st.blackout)
    const seen = fxSeen.current[st.index], def = SLIDES[st.index]
    if (seen) {
      // an action fired on the presenter screen (phone button or T / R key): play it here too
      if (st.fx.trigger > seen.trigger) {
        setTriggers((a) => a.map((v, k) => (k === st.index ? st.fx.trigger : v)))
        def.onTrigger?.({ stage: live.current.stage, play: (x) => snd(x) })
      }
      if (st.fx.replay > seen.replay) {
        setReplays((a) => a.map((v, k) => (k === st.index ? st.fx.replay : v)))
        if (def.scene !== "ambient") live.current.stage?.replay()
      }
    }
    fxSeen.current[st.index] = { ...st.fx }
  }, [snd])
  const applyRef = useRef(applyState)
  applyRef.current = applyState

  useEffect(() => {
    wakeRelay()
    if (!follow) return
    const sock = connect({ role: "viewer", room: follow })
    socketRef.current = sock
    sock.on("connect", () => setOnline(true))
    sock.on("disconnect", () => setOnline(false))
    let offered = false
    sock.on("joined", () => {
      setFollowErr(null)
      // invite the teammate into full screen once (needs their click: browsers refuse it otherwise)
      if (!offered && !isFullscreen()) { offered = true; setFsPrompt("Watch in full screen · click anywhere") }
    })
    sock.on("denied", (d: { reason: string }) => setFollowErr(d.reason))
    sock.on("state", (st: SlideState) => applyRef.current(st))
    sock.on("cmd", (c: Command) => {
      if (c.type === "laser" || c.type === "laserEnd" || c.type === "orbit" || c.type === "zoom" || c.type === "scene") handle(c)
    })
    // the follower may be denied before the presenter opens the room: retry every few seconds
    const retry = window.setInterval(() => { if (!sock.connected) sock.connect() }, 4000)
    const f = (e: KeyboardEvent) => { if (e.key === "f" || e.key === "F") toggleFull() }
    window.addEventListener("keydown", f)
    return () => { clearInterval(retry); window.removeEventListener("keydown", f); sock.disconnect(); socketRef.current = null }
  }, [follow, handle, toggleFull])

  // ---------------------------------------------------------------- socket (phone remote)
  useEffect(() => {
    if (follow) return
    let saved: { room: string; key: string } | null = null
    try { saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "null") } catch { saved = null }
    const sock = connect({ role: "presenter", ...(saved ?? {}) })
    socketRef.current = sock
    sock.on("connect", () => setOnline(true))
    sock.on("disconnect", () => setOnline(false))
    sock.on("session", (s: { room: string; key: string; remotes: number }) => {
      setSession({ room: s.room, key: s.key }); setRemotes(s.remotes)
      Object.assign(sock.auth, { room: s.room, key: s.key }) // a dropped connection resumes the same room
      sessionStorage.setItem(SESSION_KEY, JSON.stringify({ room: s.room, key: s.key }))
    })
    sock.on("presence", (p: { remotes: number }) => setRemotes(p.remotes))
    sock.on("cmd", (c: Command) => handle(c))
    return () => { sock.disconnect(); socketRef.current = null }
  }, [handle, follow])

  // phone joins -> auto-close the pairing panel, with a soft chime
  const prevRemotes = useRef(0)
  useEffect(() => {
    if (remotes > prevRemotes.current) { setQr(false); snd("chime") }
    prevRemotes.current = remotes
  }, [remotes, snd])

  // links for the QR code and the video-call chat. On the public build they are the page's own address;
  // when served from this laptop, localhost is swapped for the Wi-Fi address so a phone can reach it.
  useEffect(() => {
    if (!session) return
    const build = (host: string) => {
      const base = `${location.protocol}//${host}${location.port ? ":" + location.port : ""}${import.meta.env.BASE_URL}`
      return { remote: `${base}?remote&room=${session.room}&key=${session.key}`, follow: `${base}?follow=${session.room}` }
    }
    const local = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(location.hostname)
    if (!local || RELAY_URL) { setLinks(build(location.hostname)); return }
    fetch("/api/info").then((r) => r.json()).then((info: { addresses: string[] }) => setLinks(build(info.addresses[0] ?? location.hostname)))
      .catch(() => setLinks(build(location.hostname)))
  }, [session])

  // broadcast state to the phone
  const state: SlideState = useMemo(() => {
    const def = SLIDES[index]
    return {
      index, total: SLIDES.length, fragment: 0, fragments: 0, title: def.title, kicker: `Slide ${index + 1}`,
      speaker: def.speaker, notes: def.notes, scene: def.scene, interactive3d: Boolean(def.interactive3d),
      trigger: def.trigger ?? null, startedAt, blackout, sounds, titles: SLIDES.map((x) => x.title),
      fx: { trigger: triggers[index], replay: replays[index] }, fullscreen: full,
    }
  }, [index, startedAt, blackout, sounds, triggers, replays, full])
  useEffect(() => { if (!follow) socketRef.current?.emit("state", state) }, [state, session, follow])

  // ---------------------------------------------------------------- mouse: HUD, audio unlock, orbit on 3D slides
  useEffect(() => {
    let timer = 0
    const show = () => { setHud(true); clearTimeout(timer); timer = window.setTimeout(() => setHud(false), 2600) }
    const unlock = () => { unlockAudio(); setTimeout(() => setAudioOk(audioReady()), 50) }
    let drag: { x: number; y: number } | null = null
    const down = (e: PointerEvent) => {
      unlock()
      if (!SLIDES[live.current.index].interactive3d) return
      if ((e.target as Element).closest("button, a, [data-tip]")) return
      drag = { x: e.clientX, y: e.clientY }
    }
    const move = (e: PointerEvent) => {
      show()
      if (!drag) return
      live.current.stage?.orbitBy((e.clientX - drag.x) / window.innerWidth, (e.clientY - drag.y) / window.innerHeight)
      drag = { x: e.clientX, y: e.clientY }
    }
    const up = () => { drag = null }
    const wheel = (e: WheelEvent) => { if (SLIDES[live.current.index].interactive3d) live.current.stage?.zoomBy(-e.deltaY * 0.0012) }
    const key = () => unlock()
    show()
    const hintT = window.setTimeout(() => setHint(false), 9000)
    window.addEventListener("pointerdown", down)
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
    window.addEventListener("wheel", wheel, { passive: true })
    window.addEventListener("keydown", key)
    return () => {
      clearTimeout(timer); clearTimeout(hintT)
      window.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up); window.removeEventListener("wheel", wheel); window.removeEventListener("keydown", key)
    }
  }, [])

  return (
    <>
      <canvas ref={canvasRef} className="stage-canvas" aria-hidden />
      <div className="deck-layer">
        <div className="reveal" ref={revealRef}>
          <div className="slides">
            {SLIDES.map((s, i) => (
              <section key={s.id} data-slide={s.id} aria-label={s.title}>
                <s.Comp active={i === index} replay={replays[i]} trigger={triggers[i]} stage={stage} />
              </section>
            ))}
          </div>
        </div>
      </div>
      <Laser laser={laser} slideRect={slideRect} />
      <Tooltip />
      <Blackout on={blackout} />
      <Hud visible={hud} remotes={remotes} sounds={sounds} audioOk={audioOk} hint={hint && !follow} index={index} total={SLIDES.length}
        follow={follow} online={online} followErr={followErr}
        onQr={() => setQr((q) => !q)} onSound={() => { unlockAudio(); setAudioOk(true); setSounds((s) => !s) }} onFull={toggleFull} full={full} />
      <FullscreenPrompt text={fsPrompt} onDismiss={toggleFull} />
      {!follow && <QrPanel open={qr} links={links} room={session?.room ?? null} remotes={remotes} online={online} onClose={() => setQr(false)} />}
    </>
  )
}
