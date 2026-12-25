// HTML label pinned to a 3D point of the stage. Rendered into a fixed, viewport-sized layer (outside Reveal's
// scaled slide), positioned every frame by Stage.updateAnchors.
import { useEffect, useRef, type ReactNode } from "react"
import { createPortal } from "react-dom"
import * as THREE from "three"
import type { Stage } from "@/stage/Stage"
import type { SceneMode } from "@/lib/protocol"
import { cn } from "@/lib/utils"

export function Anchor3D({ stage, at, mode, children, className, align = "center" }: {
  stage: Stage | null; at: [number, number, number]; mode: SceneMode; children: ReactNode; className?: string
  align?: "center" | "left" | "right" | "above"
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [x, y, z] = at
  useEffect(() => {
    if (!stage || !ref.current) return
    ref.current.style.opacity = "0"
    return stage.addAnchor({ el: ref.current, pos: new THREE.Vector3(x, y, z), mode })
  }, [stage, x, y, z, mode])
  const layer = typeof document !== "undefined" ? document.getElementById("anchors") : null
  if (!layer) return null
  const shift = align === "left" ? "translate(0,-50%)" : align === "right" ? "translate(-100%,-50%)" : align === "above" ? "translate(-50%,-100%)" : "translate(-50%,-50%)"
  return createPortal(
    <div ref={ref} className="anchor" style={{ opacity: 0 }}>
      <div className={cn("whitespace-nowrap", className)} style={{ transform: shift }}>{children}</div>
    </div>,
    layer,
  )
}
