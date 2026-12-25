// Presenter overlays: laser pointer, pairing QR, controls HUD, chart tooltip, blackout.
import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import QRCode from "qrcode"
import { cn } from "@/lib/utils"

// ------------------------------------------------------------------ laser
export interface LaserState { x: number; y: number; mode: "dot" | "spotlight" }

/** x, y are 0..1 within the slide canvas (so letterboxing never shifts the dot). */
export function Laser({ laser, slideRect }: { laser: LaserState | null; slideRect: DOMRect | null }) {
  if (!laser || !slideRect) return null
  const px = slideRect.left + laser.x * slideRect.width, py = slideRect.top + laser.y * slideRect.height
  if (laser.mode === "spotlight") {
    const r = Math.max(110, slideRect.width * 0.11)
    return (
      <div className="pointer-events-none fixed inset-0 z-[40] transition-[background] duration-75"
        style={{ background: `radial-gradient(circle ${r}px at ${px}px ${py}px, transparent 0, transparent ${r * 0.82}px, rgba(4,3,2,0.82) ${r}px)` }} />
    )
  }
  return (
    <div className="pointer-events-none fixed left-0 top-0 z-[40]" style={{ transform: `translate3d(${px}px, ${py}px, 0)`, transition: "transform 45ms linear" }}>
      <div className="absolute -left-[22px] -top-[22px] h-[44px] w-[44px] rounded-full bg-[#ff4a3d]/25 blur-md" />
      <div className="absolute -left-[7px] -top-[7px] h-[14px] w-[14px] rounded-full bg-[#ff5a4a] shadow-[0_0_18px_6px_rgba(255,74,61,0.65)] ring-2 ring-white/70" />
    </div>
  )
}

// ------------------------------------------------------------------ pairing QR
function Copy({ label, text }: { label: string; text: string }) {
  const [done, setDone] = useState(false)
  return (
    <button onClick={() => { void navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1600) }) }}
      className="flex w-full items-center gap-3 rounded-lg border border-line bg-noir/70 px-3 py-2 text-left transition-colors hover:border-gold/60">
      <span className="shrink-0 text-[13px] font-semibold text-ivory">{label}</span>
      <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-faint">{text}</span>
      <span className="shrink-0 text-[12px] text-gold">{done ? "Copied" : "Copy"}</span>
    </button>
  )
}

export function QrPanel({ open, links, room, remotes, online, onClose }: {
  open: boolean; links: { remote: string; follow: string } | null; room: string | null; remotes: number; online: boolean; onClose: () => void
}) {
  const url = links?.remote ?? null
  const [src, setSrc] = useState<string | null>(null)
  useEffect(() => {
    if (!url) return
    QRCode.toDataURL(url, { margin: 1, width: 520, color: { dark: "#0A0908", light: "#F4F0E8" }, errorCorrectionLevel: "M" }).then(setSrc).catch(() => setSrc(null))
  }, [url])
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] flex items-center justify-center bg-noir/75 backdrop-blur-xl" onClick={onClose}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <motion.div onClick={(e) => e.stopPropagation()} className="flex items-center gap-14 rounded-[28px] border border-line bg-panel/90 p-12 shadow-2xl"
            initial={{ y: 24, scale: 0.97, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 12, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}>
            <div className="rounded-[18px] bg-ivory p-4">
              {src ? <img src={src} alt="QR code to open the phone remote" className="h-[300px] w-[300px]" /> : <div className="h-[300px] w-[300px] animate-pulse rounded bg-[#ddd6c9]" />}
            </div>
            <div className="max-w-[440px]">
              <div className="spaced text-[13px] font-semibold text-gold">Phone remote</div>
              <h3 className="mt-3 font-display text-[44px] leading-[1.05] text-ivory">Scan to take control</h3>
              <p className="mt-5 text-[18px] leading-[1.5] text-mute">Point a phone camera at the code, or paste the control link in the video-call chat: anyone who opens it can drive the slides.</p>
              <div className="mt-6 flex items-center gap-3 text-[16px]">
                <span className={cn("inline-block h-2.5 w-2.5 rounded-full", remotes ? "bg-[#5BC28A] shadow-[0_0_10px_#5BC28A]" : "bg-faint")} />
                <span className="text-ivory">{remotes ? `${remotes} phone${remotes > 1 ? "s" : ""} connected` : "Waiting for a phone…"}</span>
                {room && <span className="ml-auto font-mono text-mute">Room {room}</span>}
              </div>
              {!online && <div className="mt-4 rounded-lg border border-[#D9A441]/40 bg-[#D9A441]/10 px-3 py-2 text-[14px] text-[#E8C27A]">Connecting to the relay… a sleeping free server can take up to a minute to wake.</div>}
              {links && (
                <div className="mt-4 space-y-2">
                  <Copy label="Control" text={links.remote} />
                  <Copy label="Watch" text={links.follow} />
                  <div className="text-[13px] text-faint">Control: remote for each speaker. Watch: the slides in sync, full quality, for teammates at home.</div>
                </div>
              )}
              <div className="mt-6 text-[14px] text-faint">Press Q or click outside to close</div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ------------------------------------------------------------------ HUD (appears on mouse move)
export function Hud({ visible, remotes, sounds, audioOk, onQr, onSound, onFull, hint, index, total, follow, online, followErr }: {
  visible: boolean; remotes: number; sounds: boolean; audioOk: boolean; onQr: () => void; onSound: () => void; onFull: () => void; hint: boolean; index: number; total: number
  follow: string | null; online: boolean; followErr: string | null
}) {
  const btn = "flex h-10 items-center gap-2 rounded-full border border-line bg-panel/80 px-4 text-[13px] text-ivory backdrop-blur-md transition-colors hover:border-gold/60 hover:text-gold"
  return (
    <>
      <div className={cn("fixed right-5 top-5 z-[50] flex items-center gap-2 transition-all duration-300", visible ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-2 opacity-0")}>
        <span className="mr-2 font-mono text-[12px] text-faint">{index + 1} / {total}</span>
        {follow ? (
          <span className={btn}><span className={cn("h-2 w-2 rounded-full", online && !followErr ? "bg-[#5BC28A]" : "animate-pulse bg-[#D9A441]")} />Following room {follow}</span>
        ) : (
          <button className={btn} onClick={onQr} title="Pair a phone (Q)">
            <span className={cn("h-2 w-2 rounded-full", !online ? "animate-pulse bg-[#D9A441]" : remotes ? "bg-[#5BC28A]" : "bg-faint")} />
            {!online ? "Connecting to relay…" : remotes ? `${remotes} remote${remotes > 1 ? "s" : ""} connected` : "Pair phone"}<kbd className="text-faint">Q</kbd>
          </button>
        )}
        <button className={btn} onClick={onSound} title="Sound effects (S)">{sounds ? (audioOk ? "Sound on" : "Click to enable sound") : "Sound off"}<kbd className="text-faint">S</kbd></button>
        <button className={btn} onClick={onFull} title="Full screen (F)">Full screen<kbd className="text-faint">F</kbd></button>
      </div>
      {follow && (followErr || !online) && (
        <div className="fixed left-1/2 top-6 z-[50] -translate-x-1/2 rounded-full border border-[#D9A441]/40 bg-panel/90 px-5 py-2.5 text-[14px] text-[#E8C27A] backdrop-blur-md">
          {followErr ? `${followErr} Retrying…` : "Connecting to the presentation…"}
        </div>
      )}
      {/* persistent, discreet phone indicator while presenting */}
      {remotes > 0 && !visible && <div className="fixed right-5 top-5 z-[50] h-2 w-2 rounded-full bg-[#5BC28A]/70" title="Phone connected" />}
      <AnimatePresence>
        {hint && (
          <motion.div className="fixed bottom-6 left-1/2 z-[50] -translate-x-1/2 rounded-full border border-line bg-panel/85 px-5 py-2.5 text-[14px] text-mute backdrop-blur-md"
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
            <b className="text-ivory">→</b> next · <b className="text-ivory">Q</b> pair your phone · <b className="text-ivory">F</b> full screen · <b className="text-ivory">T</b> slide action · <b className="text-ivory">B</b> blackout
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

// ------------------------------------------------------------------ chart tooltip (any element with data-tip)
export function Tooltip() {
  const [tip, setTip] = useState<{ text: string; x: number; y: number } | null>(null)
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const el = (e.target as Element | null)?.closest?.("[data-tip]")
      const text = el?.getAttribute("data-tip")
      setTip(text ? { text, x: e.clientX, y: e.clientY } : null)
    }
    const leave = () => setTip(null)
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerdown", leave)
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerdown", leave) }
  }, [])
  if (!tip) return null
  const left = Math.min(tip.x + 16, window.innerWidth - 320)
  return (
    <div className="pointer-events-none fixed z-[55] max-w-[300px] rounded-lg border border-line bg-noir/95 px-3 py-2 text-[13px] text-ivory shadow-xl" style={{ left, top: tip.y + 18 }}>
      {tip.text}
    </div>
  )
}

export function Blackout({ on }: { on: boolean }) {
  return <div className={cn("fixed inset-0 z-[45] bg-black transition-opacity duration-500", on ? "opacity-100" : "pointer-events-none opacity-0")} />
}
