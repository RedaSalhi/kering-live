// Phone remote: opened from the QR code on the presenter screen. Big thumb targets, haptics, safe areas.
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { AnimatePresence, motion } from "motion/react"
import { connect, wakeRelay, RELAY_URL, type Link } from "@/lib/socket"
import { enterFullscreen, exitFullscreen, fullscreenSupported, useFullscreen } from "@/lib/fullscreen"
import type { Command, SlideState, SoundName } from "@/lib/protocol"
import { cn, asset } from "@/lib/utils"

type Tab = "notes" | "laser" | "3d" | "fx"
type Conn = "connecting" | "live" | "lost" | "denied"

const buzz = (ms = 8) => { try { navigator.vibrate?.(ms) } catch { /* iOS has no vibrate */ } }

export function Remote() {
  const params = new URLSearchParams(location.search)
  const room = params.get("room"), key = params.get("key")
  const sockRef = useRef<Link | null>(null)
  const [conn, setConn] = useState<Conn>(room && key ? "connecting" : "denied")
  const [reason, setReason] = useState(room && key ? "" : "Scan the QR code on the presentation screen (press Q on the laptop).")
  const [s, setS] = useState<SlideState | null>(null)
  const [presenter, setPresenter] = useState(true)
  const [tab, setTab] = useState<Tab>("notes")
  const [grid, setGrid] = useState(false)

  useEffect(() => {
    if (!room || !key) return
    wakeRelay()
    const sock = connect({ role: "remote", room, key })
    sockRef.current = sock
    sock.on("joined", () => setConn("live"))
    sock.on("state", (st: SlideState) => setS(st))
    sock.on("presence", (p: { presenter: boolean }) => setPresenter(p.presenter))
    sock.on("denied", (d: { reason: string }) => { setConn("denied"); setReason(d.reason) })
    sock.on("disconnect", () => setConn((c) => (c === "denied" ? c : "lost")))
    sock.io.on("reconnect", () => setConn("connecting"))
    return () => { sock.disconnect() }
  }, [room, key])

  const send = useCallback((c: Command, haptic = true) => {
    if (haptic) buzz()
    const sock = sockRef.current
    if (!sock) return
    if (c.type === "laser" || c.type === "orbit") sock.volatile.emit("cmd", c)
    else sock.emit("cmd", c)
  }, [])

  // auto-select the 3D pad on 3D slides, back to notes elsewhere (only if the user is on one of those two)
  const prev3d = useRef(false)
  useEffect(() => {
    if (!s) return
    if (s.interactive3d && !prev3d.current && tab === "notes") setTab("3d")
    if (!s.interactive3d && prev3d.current && tab === "3d") setTab("notes")
    prev3d.current = s.interactive3d
  }, [s, tab])

  if (conn === "denied") return <Center title="Can't connect" body={reason} />
  if (!s) return <Center title={conn === "lost" ? "Reconnecting…" : "Connecting…"} body={RELAY_URL ? "Waking up the relay: the first connection can take up to a minute." : "Keep the phone on the same Wi-Fi as the laptop."} spinner />

  return (
    <div className="flex h-[100dvh] flex-col bg-noir text-ivory" style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}>
      {/* header */}
      <header className="flex items-center gap-3 px-5 pb-2 pt-4">
        <span className={cn("h-2 w-2 rounded-full", conn === "live" && presenter ? "bg-[#5BC28A] shadow-[0_0_8px_#5BC28A]" : "animate-pulse bg-[#D9A441]")} />
        <img src={asset("kering_ivory.png")} alt="Kering" className="h-[11px] opacity-90" />
        <span className="text-[12px] text-faint">{conn !== "live" ? "Reconnecting…" : presenter ? "Live" : "Laptop offline"}</span>
        <Clock startedAt={s.startedAt} onStart={() => send({ type: "clock", action: "start" })} onReset={() => send({ type: "clock", action: "reset" })} />
      </header>

      {/* current slide */}
      <button className="mx-5 mt-1 flex items-end gap-4 rounded-2xl border border-line bg-panel/70 px-4 py-3 text-left active:bg-raise" onClick={() => { buzz(); setGrid(true) }}>
        <div className="tnum font-display text-[40px] leading-none text-gold">{String(s.index + 1).padStart(2, "0")}<span className="text-[18px] text-faint">/{s.total}</span></div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[17px] font-semibold">{s.title}</div>
          <div className="truncate text-[13px] text-mute">{s.speaker}{s.index + 1 < s.total ? ` · next: ${s.titles[s.index + 1]}` : ""}</div>
        </div>
        <span className="text-[12px] text-faint">All ▾</span>
      </button>

      {/* panel */}
      <main className="relative mt-3 min-h-0 flex-1 overflow-hidden px-5">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} className="absolute inset-x-5 inset-y-0 flex flex-col" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
            {tab === "notes" && <Notes text={s.notes} index={s.index} />}
            {tab === "laser" && <LaserPad send={send} />}
            {tab === "3d" && <OrbitPad send={send} enabled={s.interactive3d} />}
            {tab === "fx" && <Fx send={send} s={s} />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* slide action */}
      {s.trigger && (
        <motion.button whileTap={{ scale: 0.97 }} onClick={() => send({ type: "trigger" }, true)}
          className="mx-5 mt-3 flex h-12 items-center justify-center gap-2 rounded-xl border border-gold/50 bg-gold/10 text-[15px] font-semibold text-gold">
          <span className="text-[18px]">✦</span>{s.trigger}
        </motion.button>
      )}

      {/* tabs */}
      <nav className="mx-5 mt-3 grid grid-cols-4 gap-1 rounded-xl bg-panel p-1">
        {([["notes", "Notes"], ["laser", "Laser"], ["3d", "3D"], ["fx", "FX"]] as [Tab, string][]).map(([t, l]) => (
          <button key={t} onClick={() => { buzz(4); setTab(t) }} className={cn("relative h-10 rounded-lg text-[14px] font-medium transition-colors", tab === t ? "text-noir" : "text-mute")}>
            {tab === t && <motion.span layoutId="tab" className="absolute inset-0 rounded-lg bg-ivory" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
            <span className="relative">{l}{t === "3d" && s.interactive3d && tab !== t ? " •" : ""}</span>
          </button>
        ))}
      </nav>

      {/* prev / next */}
      <div className="grid grid-cols-[1fr_1.7fr] gap-3 px-5 pb-4 pt-3">
        <motion.button whileTap={{ scale: 0.96 }} disabled={s.index === 0} onClick={() => send({ type: "prev" })}
          className="h-[84px] rounded-2xl border border-line bg-panel text-[17px] font-semibold text-ivory disabled:opacity-30">← Prev</motion.button>
        <motion.button whileTap={{ scale: 0.96 }} disabled={s.index === s.total - 1} onClick={() => send({ type: "next" }, true)}
          className="h-[84px] rounded-2xl bg-gold text-[19px] font-semibold text-noir shadow-[0_8px_30px_-10px_rgba(210,165,90,0.7)] disabled:opacity-30">Next →</motion.button>
      </div>

      <AnimatePresence>
        {grid && (
          <motion.div className="fixed inset-0 z-20 flex flex-col bg-noir/96 backdrop-blur" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}>
            <div className="flex items-center px-5 pb-3 pt-5">
              <div className="spaced text-[12px] font-semibold text-gold">Jump to slide</div>
              <button className="ml-auto h-10 rounded-full border border-line px-4 text-[14px]" onClick={() => setGrid(false)}>Close</button>
            </div>
            <div className="grid flex-1 grid-cols-2 content-start gap-2 overflow-y-auto px-5 pb-5">
              {s.titles.map((t, i) => (
                <motion.button key={t + i} whileTap={{ scale: 0.97 }} onClick={() => { send({ type: "goto", index: i }); setGrid(false) }}
                  initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.015 }}
                  className={cn("flex h-[62px] items-center gap-3 rounded-xl border px-3 text-left", i === s.index ? "border-gold bg-gold/10" : "border-line bg-panel")}>
                  <span className="tnum font-display text-[22px] text-gold">{i + 1}</span>
                  <span className="text-[13px] leading-tight text-ivory/90">{t}</span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Center({ title, body, spinner }: { title: string; body: string; spinner?: boolean }) {
  return (
    <div className="flex h-[100dvh] flex-col items-center justify-center gap-4 bg-noir px-10 text-center text-ivory">
      <img src={asset("kering_ivory.png")} alt="Kering" className="h-[16px] opacity-90" />
      {spinner && <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-gold" />}
      <h1 className="font-display text-[34px]">{title}</h1>
      <p className="text-[15px] leading-relaxed text-mute">{body}</p>
    </div>
  )
}

function Clock({ startedAt, onStart, onReset }: { startedAt: number | null; onStart: () => void; onReset: () => void }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(t) }, [])
  const sec = startedAt ? Math.max(0, Math.floor((now - startedAt) / 1000)) : 0
  const over = sec > 600
  return (
    <button onClick={startedAt ? onReset : onStart} className={cn("tnum ml-auto rounded-full border px-3 py-1 font-mono text-[14px]", over ? "border-[#C2574C] text-[#E2796D]" : "border-line text-ivory")}
      title={startedAt ? "Tap to reset" : "Tap to start"}>
      {startedAt ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}` : "Start 0:00"}<span className="text-faint"> / 10:00</span>
    </button>
  )
}

function Notes({ text, index }: { text: string; index: number }) {
  const [size, setSize] = useState(() => Number(localStorage.getItem("kl-notes") ?? 21))
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { ref.current?.scrollTo({ top: 0 }) }, [index])
  useEffect(() => { localStorage.setItem("kl-notes", String(size)) }, [size])
  return (
    <>
      <div className="mb-2 flex items-center gap-2">
        <span className="spaced text-[11px] font-semibold text-gold">Script</span>
        <span className="ml-auto text-[12px] text-faint">{text.split(/\s+/).length} words · ~{Math.max(1, Math.round(text.split(/\s+/).length / 2.2))}s</span>
        <button className="h-8 w-8 rounded-full border border-line text-[13px]" onClick={() => setSize((v) => Math.max(15, v - 2))}>A−</button>
        <button className="h-8 w-8 rounded-full border border-line text-[15px]" onClick={() => setSize((v) => Math.min(34, v + 2))}>A+</button>
      </div>
      <div ref={ref} className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-2xl bg-panel/60 p-4 [mask-image:linear-gradient(#000_88%,transparent)]">
        <p className="font-light leading-[1.5] text-ivory/95" style={{ fontSize: size }}>{text}</p>
        <div className="h-10" />
      </div>
    </>
  )
}

function Pad({ children, className, ...rest }: { children?: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return <div {...rest} className={cn("relative touch-none select-none overflow-hidden rounded-2xl border border-line bg-[radial-gradient(circle_at_50%_40%,#1d1b18,#0f0e0c)]", className)}>{children}</div>
}

function LaserPad({ send }: { send: (c: Command, h?: boolean) => void }) {
  const [mode, setMode] = useState<"dot" | "spotlight">("dot")
  const [pt, setPt] = useState<{ x: number; y: number } | null>(null)
  const raf = useRef(0), last = useRef<{ x: number; y: number } | null>(null), finger = useRef<number | null>(null)
  const modeRef = useRef(mode)
  modeRef.current = mode
  /** The dashed frame inside the pad is the screen; the margin around it clamps to the edge, so corners are easy to reach. */
  const at = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), m = 12
    return {
      x: Math.round(Math.min(1, Math.max(0, (e.clientX - r.left - m) / (r.width - 2 * m))) * 1000) / 1000,
      y: Math.round(Math.min(1, Math.max(0, (e.clientY - r.top - m) / (r.height - 2 * m))) * 1000) / 1000,
    }
  }
  const flush = () => { raf.current = 0; if (last.current) send({ type: "laser", ...last.current, mode: modeRef.current }, false) }
  const push = (p: { x: number; y: number }) => {
    setPt(p); last.current = p
    if (!raf.current) raf.current = requestAnimationFrame(flush)
  }
  const end = useCallback(() => {
    if (finger.current === null) return
    finger.current = null; last.current = null; setPt(null)
    cancelAnimationFrame(raf.current); raf.current = 0
    send({ type: "laserEnd" }, false)
  }, [send])
  // while the finger rests, repeat the point: the screen drops a dot it has not heard from for a second
  useEffect(() => {
    if (!pt) return
    const t = window.setInterval(() => { if (last.current) send({ type: "laser", ...last.current, mode: modeRef.current }, false) }, 400)
    return () => clearInterval(t)
  }, [pt !== null, send])
  // phone locked, app switched, tab left: release the laser
  useEffect(() => {
    const hide = () => { if (document.hidden) end() }
    document.addEventListener("visibilitychange", hide)
    return () => { document.removeEventListener("visibilitychange", hide); end() }
  }, [end])

  return (
    <>
      <div className="mb-2 flex items-center gap-2">
        <span className="spaced text-[11px] font-semibold text-gold">Laser pointer</span>
        <div className="ml-auto flex rounded-full bg-panel p-1 text-[13px]">
          {(["dot", "spotlight"] as const).map((m) => (
            <button key={m} onClick={() => { buzz(4); setMode(m) }} className={cn("rounded-full px-3 py-1 capitalize", mode === m ? "bg-ivory text-noir" : "text-mute")}>{m}</button>
          ))}
        </div>
      </div>
      <div className="flex min-h-0 flex-1 items-center">
        <Pad className="aspect-video w-full"
          onPointerDown={(e) => {
            if (finger.current !== null) return // one finger drives the laser; a second one is ignored
            finger.current = e.pointerId
            e.currentTarget.setPointerCapture(e.pointerId); buzz(6); push(at(e))
          }}
          onPointerMove={(e) => { if (e.pointerId === finger.current) push(at(e)) }}
          onPointerUp={(e) => { if (e.pointerId === finger.current) end() }}
          onPointerCancel={(e) => { if (e.pointerId === finger.current) end() }}
          onLostPointerCapture={(e) => { if (e.pointerId === finger.current) end() }}
          onContextMenu={(e) => e.preventDefault()}>
          <div className="pointer-events-none absolute inset-3 rounded-lg border border-dashed border-line" />
          {!pt && <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[14px] text-faint">Touch and drag: this pad is the screen</div>}
          {pt && <div className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff5a4a] shadow-[0_0_14px_4px_rgba(255,74,61,0.6)]"
            style={{ left: `calc(12px + ${pt.x} * (100% - 24px))`, top: `calc(12px + ${pt.y} * (100% - 24px))` }} />}
        </Pad>
      </div>
    </>
  )
}

function OrbitPad({ send, enabled }: { send: (c: Command, h?: boolean) => void; enabled: boolean }) {
  const pts = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef<number | null>(null)
  const [auto, setAuto] = useState(false)
  const dist = () => { const [a, b] = [...pts.current.values()]; return Math.hypot(a.x - b.x, a.y - b.y) }
  return (
    <>
      <div className="mb-2 flex items-center gap-2">
        <span className="spaced text-[11px] font-semibold text-gold">3D scene</span>
        <span className="ml-auto text-[12px] text-faint">{enabled ? "Drag to orbit · pinch to zoom" : "No 3D scene on this slide"}</span>
      </div>
      <Pad className={cn("min-h-0 flex-1", !enabled && "opacity-40")}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.current.size === 2) pinch.current = dist() }}
        onPointerMove={(e) => {
          const p = pts.current.get(e.pointerId); if (!p) return
          const r = e.currentTarget.getBoundingClientRect()
          if (pts.current.size === 1) send({ type: "orbit", dx: (e.clientX - p.x) / r.width, dy: (e.clientY - p.y) / r.height }, false)
          pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
          if (pts.current.size === 2 && pinch.current) {
            const d = dist(); send({ type: "zoom", delta: (d - pinch.current) / r.width }, false); pinch.current = d
          }
        }}
        onPointerUp={(e) => { pts.current.delete(e.pointerId); pinch.current = null }}
        onPointerCancel={(e) => { pts.current.delete(e.pointerId); pinch.current = null }}>
        <svg className="pointer-events-none absolute inset-0 m-auto h-24 w-24 opacity-30" viewBox="0 0 100 100" fill="none" stroke="#D2A55A" strokeWidth="1.5">
          <ellipse cx="50" cy="50" rx="44" ry="16" /><ellipse cx="50" cy="50" rx="16" ry="44" /><circle cx="50" cy="50" r="4" fill="#D2A55A" />
        </svg>
      </Pad>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Btn onClick={() => { setAuto((a) => !a); send({ type: "scene", action: "autorotate" }) }} on={auto}>Auto-rotate</Btn>
        <Btn onClick={() => send({ type: "scene", action: "reset" })}>Reset view</Btn>
        <Btn onClick={() => send({ type: "scene", action: "burst" })}>Burst ✦</Btn>
      </div>
    </>
  )
}

const SOUNDS: [SoundName, string][] = [["chime", "Chime"], ["whoosh", "Whoosh"], ["impact", "Impact"], ["rise", "Rise"], ["tick", "Tick"], ["applause", "Applause"]]

function Fx({ send, s }: { send: (c: Command, h?: boolean) => void; s: SlideState }) {
  const full = useFullscreen()
  const phoneFull = { supported: fullscreenSupported(), full, toggle: () => void (full ? exitFullscreen() : enterFullscreen()) }
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <span className="spaced text-[11px] font-semibold text-gold">Sound effects</span>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {SOUNDS.map(([n, l]) => <Btn key={n} onClick={() => send({ type: "sound", name: n })}>{l}</Btn>)}
      </div>
      <div className="mt-5 spaced text-[11px] font-semibold text-gold">Screen</div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Btn on={s.sounds} onClick={() => send({ type: "sounds", on: !s.sounds })}>{s.sounds ? "Auto sounds on" : "Auto sounds off"}</Btn>
        <Btn on={s.blackout} onClick={() => send({ type: "blackout" })}>{s.blackout ? "Show screen" : "Blackout"}</Btn>
        <Btn onClick={() => send({ type: "replay" })}>Replay animation</Btn>
        <Btn onClick={() => send({ type: "goto", index: 0 })}>Back to cover</Btn>
        <Btn on={s.fullscreen} onClick={() => send({ type: "fullscreen" })}>{s.fullscreen ? "Laptop: exit full" : "Laptop full screen"}</Btn>
        {phoneFull.supported && <Btn on={phoneFull.full} onClick={phoneFull.toggle}>{phoneFull.full ? "Phone: exit full" : "Phone full screen"}</Btn>}
      </div>
      <p className="mt-4 text-[12px] leading-relaxed text-faint">Sounds play on the laptop. Browsers only allow audio, and entering full screen, after a click or key press on the laptop: if it does not switch at once, the laptop shows a prompt and the next click there does it.</p>
    </div>
  )
}

function Btn({ children, onClick, on }: { children: ReactNode; onClick: () => void; on?: boolean }) {
  return (
    <motion.button whileTap={{ scale: 0.95 }} onClick={onClick}
      className={cn("h-[52px] rounded-xl border text-[14px] font-medium", on ? "border-gold bg-gold/15 text-gold" : "border-line bg-panel text-ivory active:bg-raise")}>
      {children}
    </motion.button>
  )
}
