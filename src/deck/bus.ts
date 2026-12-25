// Tiny pub/sub for the stage's morph progress, so a slide can sync HTML to the particles (e.g. the run counter).
import { useEffect, useState } from "react"
import type { SceneMode } from "@/lib/protocol"

type L = (mode: SceneMode, t: number) => void
const listeners = new Set<L>()

export const progressBus = {
  emit: (mode: SceneMode, t: number) => listeners.forEach((l) => l(mode, t)),
  on: (l: L) => { listeners.add(l); return () => { listeners.delete(l) } },
}

/** Morph progress (0..1) of `mode`, or 1 when the stage is not morphing into it. */
export function useStageProgress(mode: SceneMode, active: boolean) {
  const [t, setT] = useState(0)
  useEffect(() => {
    if (!active) { setT(0); return }
    return progressBus.on((m, v) => { if (m === mode) setT(v) })
  }, [mode, active])
  return t
}
