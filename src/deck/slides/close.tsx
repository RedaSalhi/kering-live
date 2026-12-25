// Slides 16-20: risks, conclusion, thank you (Fatima Zohra) · appendix: methodology, ratios.
import { motion } from "motion/react"
import { Bare, Page } from "./Page"
import type { SlideProps } from "@/deck/types"
import { Hero, Kicker, ChartTitle, Prose, RatingChip, Table } from "@/deck/ui"
import { Scatter, Ranges, Legend, P } from "@/deck/charts/kit"
import { NumberTicker } from "@/components/magicui/number-ticker"
import { ShineBorder } from "@/components/magicui/shine-border"
import { D, V, R, GM, Y3, fmt } from "@/lib/data"
import { asset } from "@/lib/utils"

const FZ = "Fatima Zohra El Ayadi", AP = "Appendix"
const p1 = (v: number) => fmt.pct(v, 1)

// ------------------------------------------------------------------ 16 risks
export function Risks(p: SlideProps) {
  return (
    <Page p={p} n={16} chapter={6} speaker={FZ} title="The biggest risk for us: Gucci recovers faster">
      <div className="flex gap-[90px]">
        <div>
          <ChartTitle>What could move the value, and how likely it is</ChartTitle>
          <Scatter w={900} h={540} x={[0.6, 5]} y={[0.6, 5.2]} label="Risk map"
            xTicks={[{ v: 1, t: "Unlikely" }, { v: 3, t: "Possible" }, { v: 5, t: "Likely" }]}
            yTicks={[{ v: 1, t: "Small" }, { v: 3, t: "Medium" }, { v: 5, t: "Large" }]}
            xLab="Probability" yLab="Impact on value"
            pts={D.extras.risks.map((r) => ({ x: r.p, y: r.impact, shape: r.dir === "up" ? "up" as const : "down" as const, color: r.dir === "up" ? P.up : P.down, text: r.name, tip: `${r.name}: ${r.dir === "up" ? "would push the value up" : "would push it down"}` }))}>
            <line className="anim-fade" x1={96 + ((2.8 - 0.6) / 4.4) * (900 - 116)} x2={96 + ((2.8 - 0.6) / 4.4) * (900 - 116)} y1={10} y2={486} stroke={P.grid} />
            <line className="anim-fade" x1={96} x2={880} y1={486 - ((2.9 - 0.6) / 4.6) * 476} y2={486 - ((2.9 - 0.6) / 4.6) * 476} stroke={P.grid} />
          </Scatter>
          <Legend items={[{ color: P.up, text: "Would push the value up", shape: "up" }, { color: P.down, text: "Would push it down", shape: "down" }]} />
        </div>
        <div className="flex-1 pt-8">
          <Hero value={V.perPoint} prefix="+€" decimals={1} label="Per point of margin" active={p.active}>
            That's why a faster Gucci rebound is the main risk to our call. A buy-out by the Pinault family (~42%) is the other.
          </Hero>
          <div className="anim-fade mt-10 border-t border-line pt-6 text-[21px] leading-[1.5] text-ivory/85">
            <b className="font-semibold text-ivory">What to watch:</b> FY2026 results (February 2027), Gucci's quarterly sales, margin progress against ReconKering.
          </div>
        </div>
      </div>
    </Page>
  )
}

// ------------------------------------------------------------------ 17 conclusion (particle rings behind the verdict)
export function Conclusion(p: SlideProps) {
  const sc = Object.fromEntries(V.scenarios.map((s) => [s.name, s]))
  const sens = D.sensitivity.waccG.values.slice(2, 7).map((r) => r.slice(2, 7)).flat()
  return (
    <Bare p={p}>
      <div className="absolute left-[112px] top-[70px] w-[1000px]">
        <Kicker>Conclusion</Kicker>
        <h2 className="mt-5 font-display text-[66px] leading-[1.06] tracking-[-0.012em] text-ivory">
          <span className="block overflow-hidden pb-[0.08em]"><span className="anim-rise block">A great franchise,</span></span>
          <span className="block overflow-hidden pb-[0.08em]"><span className="anim-rise block italic text-ivory/80">at the wrong price</span></span>
        </h2>
        <div className="mt-12">
          <Ranges w={1000} max={360} price={V.price} target={V.target} label="Valuation ranges vs price and target"
            rows={[
              { label: "52-week trading range", lo: V.low52, hi: V.high52 },
              { label: "Monte Carlo, 5th–95th pct.", lo: D.monteCarlo.p5, hi: D.monteCarlo.p95 },
              { label: "DCF sensitivity (WACC ±1%, g 1–3%)", lo: Math.min(...sens), hi: Math.max(...sens) },
              { label: "Our scenarios: bear → bull", lo: sc.Bear.value, hi: sc.Bull.value, accent: true },
            ]} />
        </div>
        <div className="anim-fade mt-6 max-w-[980px] text-[16px] leading-[1.5] text-faint">
          Target = weighted average of three DCF scenarios: bear 25% (no growth, the brief's rule), base 50% (−1.5% / +4% / +5%, 2025 margin), bull 25% (margin back to 14.5%).
        </div>
      </div>
      <div className="anim-fade absolute right-[112px] top-[250px] w-[520px] overflow-hidden rounded-[18px] bg-noir/55 p-10 backdrop-blur-md">
        <ShineBorder shineColor={["#D2A55A", "#6E4F22", "#F4F0E8"]} borderWidth={1} duration={16} />
        <motion.div key={p.trigger} initial={p.trigger ? { scale: 2.2, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 480, damping: 20 }}>
          <RatingChip size="lg" />
        </motion.div>
        <div className="mt-7 text-[22px] text-mute">Target price</div>
        <div className="font-semibold leading-none tracking-[-0.035em] text-gold" style={{ fontSize: 112 }}>
          <NumberTicker key={p.trigger} value={V.target} prefix="€" active={p.active} delay={0.5} />
        </div>
        <div className="tnum mt-3 text-[22px] text-ivory">{fmt.signedPct(V.upside)} vs {fmt.eur(V.price, 2)}</div>
        <div className="tnum mt-2 text-[17px] text-mute">Bear {fmt.eur(sc.Bear.value)} · Base {fmt.eur(sc.Base.value)} · Bull {fmt.eur(sc.Bull.value)}</div>
        <div className="mt-8 space-y-4 border-t border-line pt-6 text-[19px] leading-[1.45] text-mute">
          <p><b className="font-semibold text-ivory">The business: strong.</b> Brands, {GM} gross margin, cash.</p>
          <p><b className="font-semibold text-ivory">Today's results: weak.</b> Margin halved, returns below cost of capital.</p>
          <p><b className="font-semibold text-ivory">The price: too high.</b> It needs a {p1(V.implied)} margin; we'd look again above 15%.</p>
        </div>
      </div>
    </Bare>
  )
}

// ------------------------------------------------------------------ 18 thank you
export function Thanks(p: SlideProps) {
  return (
    <Bare p={p}>
      <img src={asset("bg_avenue_montaigne.jpg")} alt="" className="anim-fade absolute inset-0 h-full w-full object-cover opacity-60" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(10,9,8,0.25),rgba(10,9,8,0.88)_75%)]" />
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <img src={asset("kering_ivory.png")} alt="Kering" className="anim-fade h-[46px]" />
        <h2 className="mt-12 font-display text-[150px] leading-none text-ivory">
          <span className="block overflow-hidden pb-[0.1em]"><span className="anim-rise block">Thank you</span></span>
        </h2>
        <div className="anim-fade mt-8 h-px w-[220px] bg-gold" />
        <div className="anim-fade spaced mt-7 text-[17px] font-semibold text-gold">Questions &amp; discussion</div>
        <div className="anim-fade mt-14 text-[22px] text-ivory/80">{D.meta.team.join("  ·  ")}</div>
        <div className="anim-fade mt-8 flex items-center gap-4"><RatingChip /><span className="tnum text-[22px] text-ivory">Target {fmt.eur(V.target)} ({fmt.signedPct(V.upside)})</span></div>
      </div>
    </Bare>
  )
}

// ------------------------------------------------------------------ 19 methodology
export function Methodology(p: SlideProps) {
  const Li = ({ children }: { children: React.ReactNode }) => <li className="border-t border-line py-[10px]">{children}</li>
  return (
    <Page p={p} n={19} chapter={0} speaker={AP} title="Methodology and sources">
      <div className="anim-fade grid grid-cols-2 gap-[90px] text-[21px] leading-[1.45] text-ivory/85">
        <div>
          <div className="spaced mb-3 text-[14px] font-semibold text-gold">Data</div>
          <ul>
            <Li>Kering <i>2025 Universal Registration Document</i>: FY2025 and FY2024 restated for the Beauté sale (IFRS 5)</Li>
            <Li>Kering <i>2024 Universal Registration Document</i>: FY2023 as reported (Beauté ≈2% of revenue)</Li>
            <Li>FY2025 results (10 Feb 2026), H1 2026 results (28 Jul 2026), Q3 2026 revenue (22 Oct 2026)</Li>
            <Li>Yahoo Finance: KER.PA and ^STOXX monthly closes, beta; Investing.com; Trading Economics (OAT 10y)</Li>
            <Li>Photos (Wikimedia Commons): Kering headquarters by Donnie28 (CC BY-SA 4.0); Avenue Montaigne by Gerda Arendt (CC0)</Li>
          </ul>
        </div>
        <div>
          <div className="spaced mb-3 text-[14px] font-semibold text-gold">Methodology</div>
          <ul>
            <Li>Net debt as defined by Kering: borrowings − cash, excluding €6.2bn of lease liabilities</Li>
            <Li>Leases: lease payments deducted as operating costs, so leases are excluded from debt in the WACC and in the bridge</Li>
            <Li>Real estate: strategic acquisitions and disposals excluded from capex (FCF excl. real estate, as disclosed)</Li>
            <Li>Valued at 31/12/2025; the €4bn Beauté price (received 31 Mar 2026) discounted to that date at the cost of debt, then rolled to 4 Dec 2026 at the cost of equity, less the €{V.divPaid.toFixed(2)} of dividends paid in 2026</Li>
            <Li>Every figure on screen is read from the Python model's export; the Excel model and one-page factsheet come with this presentation</Li>
          </ul>
        </div>
      </div>
    </Page>
  )
}

// ------------------------------------------------------------------ 20 ratios
export function Ratios(p: SlideProps) {
  const H = D.history, nd = D.netDebt
  const m = (i: number) => p1(H.margin[i])
  const sec = (t: string) => [t, "", "", ""]
  return (
    <Page p={p} n={20} chapter={0} speaker={AP} title="Ratio dashboard 2023–2025">
      <div className="grid grid-cols-2 gap-[90px]">
        <Table className="text-[18px]" head={["", ...Y3]} bold={[0, 4, 8]} rows={[
          sec("Profitability"),
          ["Gross margin", ...Y3.map((y) => p1(R.grossMargin[y]))],
          ["Recurring operating margin", m(1), m(2), m(3)],
          ["Net margin", ...Y3.map((y) => p1(R.netMargin[y]))],
          sec("Returns"),
          ["ROE", ...Y3.map((y) => p1(R.roe[y]))],
          ["ROCE pre-tax", ...Y3.map((y) => p1(R.roce[y]))],
          ["ROIC after tax", ...Y3.map((y) => p1(R.roic[y]))],
          sec("Liquidity"),
          ["Current / quick ratio", ...Y3.map((y) => `${fmt.x(R.currentRatio[y], 2)} / ${fmt.x(R.quickRatio[y], 2)}`)],
          ["Inventory days (DIO)", ...Y3.map((y) => fmt.num(R.dio[y]))],
          ["Cash conversion cycle (days)", ...Y3.map((y) => fmt.num(R.ccc[y]))],
        ]} />
        <Table className="text-[18px]" head={["", ...Y3]} bold={[0, 4]} rows={[
          sec("Solvency"),
          ["Net debt (€bn)", ...[0, 1, 2].map((i) => (nd.values[i] / 1000).toFixed(1))],
          ["Net debt / EBITDA", ...[0, 1, 2].map((i) => fmt.x(nd.leverage[i], 2))],
          ["Interest cover", ...Y3.map((y) => fmt.x(R.interestCover[y], 1))],
          sec("Market"),
          ["Market cap (€bn)", ...Y3.map((y) => (R.mcap[y] / 1000).toFixed(1))],
          ["EV / EBITDA", ...Y3.map((y) => fmt.x(R.evEbitda[y], 1))],
          ["P/E (recurring)", ...Y3.map((y) => fmt.x(R.pe[y], 1))],
          ["Price / Book", ...Y3.map((y) => fmt.x(R.pb[y], 2))],
          ["Apparent cost of debt", ...Y3.map((y) => p1(R.costOfDebt[y]))],
        ]} />
      </div>
      <Prose active={p.active} delay={0.6} className="mt-8 text-[17px] text-faint">Source: Kering URDs 2024–2025, group model. Net debt excludes leases.</Prose>
    </Page>
  )
}
