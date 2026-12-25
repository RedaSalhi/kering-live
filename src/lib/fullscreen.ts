// Full screen with the Safari (webkit) fallback, plus a hook that follows the real state (Esc, F11, the phone…).
import { useEffect, useState } from "react"

type WebkitDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> | void; webkitFullscreenEnabled?: boolean }
type WebkitEl = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }

const doc = () => document as WebkitDoc

export const fullscreenSupported = () => Boolean(document.fullscreenEnabled || doc().webkitFullscreenEnabled)
export const isFullscreen = () => Boolean(document.fullscreenElement || doc().webkitFullscreenElement)

/** Must run inside a click or key press: browsers refuse full screen otherwise (the promise rejects). */
export async function enterFullscreen(): Promise<boolean> {
  const el = document.documentElement as WebkitEl
  try {
    if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: "hide" })
    else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen()
    else return false
    return true
  } catch { return false }
}

export async function exitFullscreen() {
  try {
    if (document.exitFullscreen) await document.exitFullscreen()
    else await doc().webkitExitFullscreen?.()
  } catch { /* already out */ }
}

export function useFullscreen() {
  const [full, setFull] = useState(isFullscreen)
  useEffect(() => {
    const on = () => setFull(isFullscreen())
    document.addEventListener("fullscreenchange", on)
    document.addEventListener("webkitfullscreenchange", on)
    return () => { document.removeEventListener("fullscreenchange", on); document.removeEventListener("webkitfullscreenchange", on) }
  }, [])
  return full
}
