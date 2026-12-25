// Slide building blocks, laid out on Reveal's 1920 x 1080 canvas.
import type { ReactNode } from "react"
import { NumberTicker } from "@/components/magicui/number-ticker"
import { BlurFade } from "@/components/magicui/blur-fade"
import { cn, asset } from "@/lib/utils"
import { V, fmt } from "@/lib/data"

export const CHAPTERS = ["Business", "Profitability", "Balance sheet", "Cost of capital", "Valuation", "Risks"]

export function Frame({ n, chapter, speaker, children, className }: {
  n: number; chapter: number; speaker: string; children: ReactNode; className?: string
}) {
  return (
    <div className={cn("relative h-[1080px] w-[1920px] px-[112px] pt-[46px]", className)}>
      <nav className="anim-fade flex gap-[10px]" aria-label="Chapters">
        {CHAPTERS.map((c, i) => (
          <div key={c} className="flex-1">
            <div className={cn("h-[2px] rounded-full", i + 1 === chapter ? "bg-gold" : i + 1 < chapter ? "bg-ivory/35" : "bg-ivory/10")} />
            <div className={cn("spaced mt-[10px] text-[13px] font-medium", i + 1 === chapter ? "text-gold" : "text-ivory/35")}>{c}</div>
          </div>
        ))}
      </nav>
      {children}
      <footer className="anim-fade absolute inset-x-[112px] bottom-[34px] flex items-center gap-6 text-[16px] text-mute">
        <img src={asset("kering_ivory.png")} alt="Kering" className="h-[22px] opacity-80" />
        <span>Equity research · December 2026</span>
        <span className="text-gold">{speaker}</span>
        <span className="ml-auto flex items-center gap-3">
          <span className="rounded-[4px] bg-sell px-[10px] py-[3px] text-[13px] font-semibold tracking-[0.18em] text-white">{V.rating}</span>
          <span>Target {fmt.eur(V.target)}</span>
          <span className="tnum ml-4 font-semibold text-ivory">{n}</span>
        </span>
      </footer>
    </div>
  )
}

/** Headline with masked line reveal. Pass an array for explicit line breaks. */
export function Title({ children, className, size = 62 }: { children: ReactNode | ReactNode[]; className?: string; size?: number }) {
  const lines = Array.isArray(children) ? children : [children]
  return (
    <h2 className={cn("font-display font-normal text-ivory", className)} style={{ fontSize: size, lineHeight: 1.08, letterSpacing: "-0.012em" }}>
      {lines.map((l, i) => (
        <span key={i} className="block overflow-hidden pb-[0.08em]"><span className="anim-rise block">{l}</span></span>
      ))}
    </h2>
  )
}

export function Kicker({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("anim-fade spaced text-[15px] font-semibold text-gold", className)}>{children}</div>
}

export function ChartTitle({ children }: { children: ReactNode }) {
  return <div className="anim-fade mb-3 text-[18px] font-medium text-mute">{children}</div>
}

export function Prose({ children, className, active, delay = 0.5 }: { children: ReactNode; className?: string; active: boolean; delay?: number }) {
  return (
    <BlurFade show={active} delay={delay} duration={0.6} offset={10} direction="up" blur="8px" className={cn("text-[25px] font-light leading-[1.45] text-ivory/90", className)}>
      {children}
    </BlurFade>
  )
}

export function Hero({ value, prefix = "", suffix = "", decimals = 0, label, children, active, delay = 0.3, size = 104 }: {
  value: number; prefix?: string; suffix?: string; decimals?: number; label: string; children?: ReactNode; active: boolean; delay?: number; size?: number
}) {
  return (
    <div>
      <div className="font-semibold tracking-[-0.035em] text-ivory" style={{ fontSize: size, lineHeight: 1 }}>
        <NumberTicker value={value} prefix={prefix} suffix={suffix} decimalPlaces={decimals} active={active} delay={delay} />
      </div>
      <div className="anim-fade spaced mt-4 text-[15px] font-semibold text-gold">{label}</div>
      {children && <Prose active={active} delay={delay + 0.35} className="mt-4 text-[22px]">{children}</Prose>}
    </div>
  )
}

export function Tile({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="anim-fade flex-1 border-t border-line pt-4">
      <div className="tnum text-[48px] font-semibold tracking-[-0.03em] text-ivory">{value}</div>
      <div className="mt-1 text-[17px] text-mute">{label}</div>
    </div>
  )
}

export function Rule() {
  return <div className="anim-fade my-7 h-px bg-line" />
}

export function Note({ children }: { children: ReactNode }) {
  return <div className="anim-fade mt-3 text-[15px] text-faint">{children}</div>
}

export function RatingChip({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span className={cn("inline-flex items-center rounded-[6px] bg-sell font-semibold text-white", size === "lg" ? "px-7 py-3 text-[34px] tracking-[0.3em]" : "px-4 py-[6px] text-[20px] tracking-[0.24em]")}>
      {V.rating}
    </span>
  )
}

/** Simple data table: first column labels, then numeric columns. */
export function Table({ head, rows, className, bold = [] }: { head: string[]; rows: (string | number)[][]; className?: string; bold?: number[] }) {
  return (
    <table className={cn("anim-fade tnum w-full border-collapse text-[20px]", className)}>
      <thead>
        <tr>{head.map((h, i) => <th key={i} className={cn("pb-2 text-[15px] font-semibold text-mute", i ? "text-right" : "text-left")}>{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className={cn("border-t border-line", bold.includes(i) && "font-semibold text-ivory")}>
            {r.map((c, j) => <td key={j} className={cn("py-[9px]", j ? "text-right" : "text-left text-ivory/85")}>{c}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
