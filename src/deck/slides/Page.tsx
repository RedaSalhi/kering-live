import { useRef, type ReactNode } from "react"
import { useEntrance } from "@/deck/anim"
import { Frame, Title } from "@/deck/ui"
import type { SlideProps } from "@/deck/types"
import { cn } from "@/lib/utils"

/** Standard content slide: chapter bar, masked headline, footer. */
export function Page({ p, n, chapter, speaker, title, children, className }: {
  p: SlideProps; n: number; chapter: number; speaker: string; title: ReactNode | ReactNode[]; children: ReactNode; className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEntrance(ref, p.active, p.replay)
  return (
    <div ref={ref}>
      <Frame n={n} chapter={chapter} speaker={speaker}>
        <div className="mt-[58px]"><Title>{title}</Title></div>
        <div className={cn("mt-[46px]", className)}>{children}</div>
      </Frame>
    </div>
  )
}

/** Bare full-bleed slide (cover, conclusion, thank you) with the same entrance system. */
export function Bare({ p, children, className }: { p: SlideProps; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEntrance(ref, p.active, p.replay)
  return <div ref={ref} className={cn("relative h-[1080px] w-[1920px]", className)}>{children}</div>
}
