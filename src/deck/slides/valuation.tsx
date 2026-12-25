// Slides 11-15: cost of capital (Fatima Ezzahra) · forecast, DCF, sensitivity (3D), Monte Carlo (3D) (Fatima Zohra).
import { useMemo } from "react"
import { Page } from "./Page"
import type { SlideProps } from "@/deck/types"
import { Hero, ChartTitle, Prose, Table, Note } from "@/deck/ui"
import { Waterfall, Scatter, VBars, HBars, HeatGrid, Lines, Legend, P } from "@/deck/charts/kit"
import { Anchor3D } from "@/deck/Anchor3D"
import { useStageProgress } from "@/deck/bus"
import { D, V, W, fmt } from "@/lib/data"
import { prefersReducedMotion } from "@/lib/utils"

const FE = "Fatima Ezzahra El Mouden", FZ = "Fatima Zohra El Ayadi"
const p1 = (v: number) => fmt.pct(v, 1)
const p2 = (v: number) => fmt.pct(v, 2)
const F = D.forecast

// ------------------------------------------------------------------ 11 WACC
export function Wacc(p: SlideProps) {
  const kx = W.regression.stoxx, ky = W.regression.kering
  const mx = kx.reduce((a, b) => a + b, 0) / kx.length, my = ky.reduce((a, b) => a + b, 0) / ky.length
  const b = W.betaReg3y, a = my - b * mx
  const prem = W.beta * W.mrp
  return (
    <Page p={p} n={11} chapter={4} speaker={FE} title={`A cost of capital of ${p2(W.wacc)}, built from market data`}>
      <div className="flex gap-[80px]">
        <div>
          <ChartTitle>From the risk-free rate to the WACC</ChartTitle>
          <Waterfall w={860} h={520} min={0} max={13.6} label="WACC build-up" ticks={[0, 5, 10]} fmtTick={(v) => `${v}%`}
            fmtV={(v, k) => (k === "total" ? `${v.toFixed(2)}%` : (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(2))}
            steps={[
              { label: "Risk-free", value: W.rf * 100, kind: "add", color: P.greyLt },
              { label: "Beta ×\npremium", value: prem * 100, kind: "add", color: P.up },
              { label: "Cost of\nequity", value: 0, kind: "total", color: P.greyLt },
              { label: `× ${fmt.pct(W.we, 0)} equity\nweight`, value: (W.we * W.ke - W.ke) * 100, kind: "add", color: P.down },
              { label: "Debt,\nafter tax", value: W.wd * W.kd * (1 - W.tax) * 100, kind: "add", color: P.up },
              { label: "WACC", value: 0, kind: "total", color: P.accent },
            ]} />
        </div>
        <div className="flex-1">
          <Table className="text-[19px]" head={["Input", "Value"]} rows={[
            ["Risk-free: French 10-year bond", p2(W.rf)],
            ["Market: STOXX 600, 3y of monthly returns", p2(W.rm)],
            ["Beta (Yahoo Finance)", W.beta.toFixed(2)],
            [`Cost of debt: €${W.interest}m / €${fmt.num(W.debtBook)}m`, p2(W.kd)],
            ["Tax rate, average 2023–25", p1(W.tax)],
            ["Weights: equity (market) / debt (book)", `${p1(W.we)} / ${p1(W.wd)}`],
          ]} />
          <div className="mt-6 flex items-start gap-6">
            <Scatter w={330} h={250} x={[-12, 12]} y={[-28, 28]} label="Kering vs STOXX 600 monthly returns"
              xTicks={[{ v: -10, t: "−10%" }, { v: 10, t: "+10%" }]} xLab="STOXX 600, monthly" fit={{ a, b, color: P.accent }}
              pts={kx.map((x, i) => ({ x, y: ky[i], r: 5, color: P.greyLt, tip: `STOXX ${x.toFixed(1)}%, Kering ${ky[i].toFixed(1)}%` }))} />
            <Prose active={p.active} delay={0.9} className="pt-6 text-[21px]">
              Our own 3-year regression gives a beta of <b className="font-semibold text-ivory">{b.toFixed(2)}</b>, above the published {W.beta.toFixed(2)}.
              <span className="mt-3 block font-medium text-gold">If anything, our WACC is generous to Kering.</span>
            </Prose>
          </div>
        </div>
      </div>
    </Page>
  )
}

// ------------------------------------------------------------------ 12 forecast
export function Forecast(p: SlideProps) {
  const H = D.history
  const bars = [
    ...H.years.map((y, i) => ({ label: String(y), value: H.revenue[i] / 1000, text: fmt.bn(H.revenue[i]), color: P.grey })),
    ...F.rows.map((r) => ({ label: `${r.year}E`, value: r.rev / 1000, text: fmt.bn(r.rev), color: P.accent })),
  ]
  const margins = [
    { label: "2024", value: H.margin[2] },
    { label: "H1 2025", value: F.h1Margin["2025"] },
    { label: "2025", value: H.margin[3] },
    { label: "H2 2025", value: F.h2Margin2025 },
    { label: "H1 2026", value: F.h1Margin["2026"] },
    { label: "2026 (our est.)", value: F.fy26Estimate },
  ]
  const g = F.growth as Record<string, number>
  return (
    <Page p={p} n={12} chapter={5} speaker={FZ} title="Our forecast: a slow recovery at today's margins">
      <div className="flex gap-[80px]">
        <div className="w-[860px]">
          <ChartTitle>Revenue, €bn · forecast in gold</ChartTitle>
          <VBars w={860} h={290} max={24} label="Revenue history and forecast" barW={0.5} data={bars} />
          <div className="mt-6"><ChartTitle>Recurring operating margin: the evidence</ChartTitle></div>
          <HBars w={860} rowH={40} labelW={200} max={19} barH={0.6} label="Operating margin evidence"
            data={[
              ...margins.map((m) => ({ label: m.label, value: m.value * 100, text: p1(m.value), color: P.grey })),
              { label: "Used in forecast", value: F.margin * 100, text: p1(F.margin), color: P.accent },
              { label: "Priced in by market", value: V.implied * 100, text: p1(V.implied), color: P.down },
            ]} />
        </div>
        <div className="flex-1">
          <dl className="anim-fade grid grid-cols-[190px_1fr] gap-x-6 text-[20px] leading-[1.4]">
            {[
              ["Growth", `${fmt.signedPct(g["2026"], 1)} (2026), ${fmt.signedPct(g["2027"], 0)}, ${fmt.signedPct(g["2028"], 0)}; then ${fmt.pct(F.ltg, 0)}`],
              ["Why not 0%?", `The 3-year average (${p1(F.growthRule)}) is below the floor: that's our bear case`],
              ["Margin", `2025 level kept: ${p1(F.margin)} (stable cost structure). H1 2026 ${p1(F.h1Margin["2026"])}, H2 weaker, so 2026 ≈ ${p1(F.fy26Estimate)}`],
              ["Leases", "Treated as operating costs"],
              ["Tax", `${p1(F.tax)}, average 2023–25`],
              ["Capex", `€${fmt.num(F.capex)}m a year (3-year average)`],
              ["Discounting", `WACC ${p2(W.wacc)} to 31/12/2025, rolled to 4/12/2026`],
            ].map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="border-t border-line py-[11px] font-semibold text-ivory">{k}</dt>
                <dd className="border-t border-line py-[11px] text-ivory/80">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Page>
  )
}

// ------------------------------------------------------------------ 13 DCF
export function Dcf(p: SlideProps) {
  const bn = (v: number) => v / 1000
  return (
    <Page p={p} n={13} chapter={5} speaker={FZ} title={`The business is worth ${fmt.bn(V.ev)}, or ${fmt.eur(V.vps)} per share`}>
      <div className="flex gap-[80px]">
        <div>
          <ChartTitle>From free cash flows to equity value, €bn (at 31/12/2025)</ChartTitle>
          <Waterfall w={940} h={560} min={0} max={16.5} label="Enterprise value to equity bridge" ticks={[0, 5, 10, 15]}
            fmtV={(v, k) => (k === "total" ? `€${v.toFixed(1)}bn` : (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(1))}
            steps={[
              { label: "Cash flows\n2026–28", value: bn(V.sumPv), kind: "add", color: P.up },
              { label: "After 2028\n(terminal)", value: bn(V.pvTv), kind: "add", color: P.up },
              { label: "Enterprise\nvalue", value: 0, kind: "total", color: P.greyLt },
              { label: "Net debt\n(pro forma)", value: -bn(V.ndPf), kind: "add", color: P.down },
              { label: "Associates", value: bn(V.assoc), kind: "add", color: P.up },
              { label: "Minorities", value: -bn(V.minor), kind: "add", color: P.down },
              { label: "Equity\nvalue", value: 0, kind: "total", color: P.accent },
            ]} />
        </div>
        <div className="flex-1">
          <Table head={["€m", ...F.rows.map((r) => `${r.year}E`)]} bold={[2]} rows={[
            ["Revenue", ...F.rows.map((r) => fmt.num(r.rev))],
            ["NOPAT", ...F.rows.map((r) => fmt.num(r.nopat))],
            ["Free cash flow", ...F.rows.map((r) => fmt.num(r.fcff))],
          ]} />
          <div className="mt-10">
            <Hero value={V.vps} prefix="€" label="DCF value per share" active={p.active} delay={0.6}>
              {fmt.pct(-V.upsideDcf, 0)} below today's price. {fmt.eur(V.vps0)} at end-2025, rolled to 4 Dec 2026 net of dividends. {fmt.pct(V.tvShare, 0)} of the value comes after 2028.
            </Hero>
          </div>
        </div>
      </div>
    </Page>
  )
}

// ------------------------------------------------------------------ 14 sensitivity, 3D terrain
const S = D.sensitivity
const GAP = 0.78
const tp = (i: number, j: number, y: number): [number, number, number] => [(j - (S.waccG.g.length - 1) / 2) * GAP, y, (i - (S.waccG.wacc.length - 1) / 2) * GAP]

export function Sensitivity(p: SlideProps) {
  const st = p.stage
  const n = S.waccG.wacc.length, base = (n - 1) / 2
  const priceY = 2.6, baseY = S.waccG.values[base][base] * (2.6 / V.price) + 0.15
  const mw = S.waccMargin
  const mBase = mw.margin.findIndex((m) => Math.abs(m - F.margin) < 1e-4)
  return (
    <Page p={p} n={14} chapter={5} speaker={FZ} title={`Only very optimistic assumptions justify ${fmt.eur(V.price)}`}>
      <div className="flex">
        <div className="relative h-[690px] w-[900px]">
          <div className="anim-fade text-[18px] font-medium text-mute">Value per share: WACC × long-term growth (±2%, 0.5% steps) · 81 DCFs</div>
          <div className="anim-fade absolute bottom-[8px] left-0 flex items-center gap-3 text-[16px] text-faint">
            <span className="inline-block h-2 w-2 rounded-full bg-gold" /> Drag to orbit · scroll to zoom · or use the phone
          </div>
        </div>
        <div className="flex-1">
          <ChartTitle>Value per share: WACC × operating margin</ChartTitle>
          <HeatGrid w={800} cell={58} pivot={V.price} base={[(mw.wacc.length - 1) / 2, mBase]} label="Value per share by WACC and margin"
            xTitle="Recurring operating margin" yTitle="WACC"
            rows={mw.wacc.map((w) => p2(w))} cols={mw.margin.map((m) => p1(m))} values={mw.values} />
          <Legend items={[{ color: P.down, text: "Below the price" }, { color: P.up, text: `Above ${fmt.eur(V.price)}` }, { color: P.gold, text: "Our base case", shape: "dash" }]} />
          <Prose active={p.active} delay={0.9} className="mt-6 text-[21px]">
            Sensible inputs give <b className="font-semibold text-ivory">{fmt.eur(D.extras.sensLo)} to {fmt.eur(D.extras.sensHi)}</b>. <b className="font-semibold text-ivory">The margin is what matters</b>: about {fmt.eur(V.perPoint, 1)} per share for each extra point. With a standard {p1(V.mrpStd)} risk premium (WACC {p1(V.waccStd)}), the target is {fmt.eur(V.targetStd)} ({fmt.signedPct(V.targetStd / V.price - 1)}): still SELL.
          </Prose>
        </div>
      </div>
      {/* labels pinned to the 3D terrain */}
      <Anchor3D stage={st} mode="terrain" at={tp(base, base, baseY + 0.35)} align="above"
        className="mb-2 rounded-md border border-gold/60 bg-noir/80 px-3 py-1 text-[clamp(11px,0.8vw,16px)] font-semibold text-gold backdrop-blur">
        Base case {fmt.eur(V.vps)}
      </Anchor3D>
      <Anchor3D stage={st} mode="terrain" at={[(n * GAP + 0.6) / 2, priceY, -(n * GAP + 0.6) / 2]} align="left"
        className="ml-3 text-[clamp(11px,0.8vw,16px)] font-semibold text-[#E2796D]">
        Share price {fmt.eur(V.price)}
      </Anchor3D>
      <Anchor3D stage={st} mode="terrain" at={tp(n + 0.2, base, 0)} className="text-[clamp(10px,0.72vw,14px)] text-mute">
        Long-term growth {fmt.pct(S.waccG.g[0], 0)} → {fmt.pct(S.waccG.g[n - 1], 0)}
      </Anchor3D>
      <Anchor3D stage={st} mode="terrain" at={tp(base, n + 0.4, 0)} align="left" className="text-[clamp(10px,0.72vw,14px)] text-mute">
        WACC {p2(S.waccG.wacc[0])} → {p2(S.waccG.wacc[n - 1])}
      </Anchor3D>
      <Anchor3D stage={st} mode="terrain" at={tp(0, n - 1, S.waccG.values[0][n - 1] * (2.6 / V.price) + 0.45)} align="above"
        className="text-[clamp(10px,0.72vw,14px)] font-semibold text-ivory">
        {fmt.eur(S.waccG.values[0][n - 1])}
      </Anchor3D>
    </Page>
  )
}

// ------------------------------------------------------------------ 15 Monte Carlo, 3D histogram
export function MonteCarlo(p: SlideProps) {
  const st = p.stage
  const mc = D.monteCarlo
  const t = useStageProgress("montecarlo", p.active)
  const cum = useMemo(() => {
    const out = new Uint16Array(mc.values.length + 1)
    mc.values.forEach((v, i) => { out[i + 1] = out[i] + (v >= V.price ? 1 : 0) })
    return out
  }, [mc.values])
  const done = prefersReducedMotion() || (p.active && t >= 1)
  const landed = done ? mc.n : Math.round(Math.min(1, Math.max(0, (t - 0.2) / 0.8)) * mc.n)
  const above = cum[landed]
  const curve = D.impliedCurve
  const near = (m: number) => curve.reduce((best, c, i) => (Math.abs(c.margin - m) < Math.abs(curve[best].margin - m) ? i : best), 0)
  const mcX = (v: number) => ((v - 20) / 240) * 13 - 6.5
  return (
    <Page p={p} n={15} chapter={5} speaker={FZ} title={`Only ${fmt.pct(mc.probAbove, 0)} of 10,000 stress-test runs reach the price`}>
      <div className="flex">
        <div className="relative h-[690px] w-[1010px]">
          <div className="anim-fade text-[18px] font-medium text-mute">10,000 DCFs, one particle each · gold = above the share price</div>
          <Note>A stress test, not a probability: the result follows from the ranges we chose. WACC ±0.5%, growth ±0.5%, margin 8–18%.</Note>
        </div>
        <div className="flex-1">
          <div className="anim-fade flex items-end gap-10">
            <div>
              <div className="tnum text-[88px] font-semibold leading-none tracking-[-0.035em] text-ivory">{fmt.num(landed)}</div>
              <div className="spaced mt-3 text-[14px] font-semibold text-gold">Runs completed</div>
            </div>
            <div>
              <div className="tnum text-[88px] font-semibold leading-none tracking-[-0.035em] text-gold">{fmt.pct(landed ? above / landed : 0, 1)}</div>
              <div className="spaced mt-3 text-[14px] font-semibold text-gold">Above {fmt.eur(V.price)}</div>
            </div>
          </div>
          <div className="anim-fade tnum mt-7 flex gap-10 border-t border-line pt-5 text-[19px] text-mute">
            <span>Median <b className="font-semibold text-ivory">{fmt.eur(mc.median)}</b></span>
            <span>5th–95th <b className="font-semibold text-ivory">{fmt.eur(mc.p5)}–{fmt.eur(mc.p95)}</b></span>
          </div>
          <div className="mt-8"><ChartTitle>Working backwards: value per share at each margin, forever</ChartTitle></div>
          <Lines w={640} h={290} xNumeric={[6, 24]} xs={curve.map((c) => c.margin * 100)} yMin={0} yMax={360} ticks={[0, 100, 200, 300]} fmtTick={(v) => `€${v}`}
            xLabels={[0, 8, 16, 24, 32].filter((i) => i < curve.length).map((i) => ({ i, text: `${Math.round(curve[i].margin * 100)}%` }))}
            padR={40} label="Value per share by operating margin"
            refs={[{ y: V.price, text: `Price ${fmt.eur(V.price)}`, color: P.down, dash: true }]}
            marks={[
              { i: near(D.history.margin[3]), s: 0, text: `2025\n${p1(D.history.margin[3])}`, dy: 40 },
              { i: near(V.implied), s: 0, text: `Priced in\n${p1(V.implied)}`, dy: -58, color: P.down },
            ]}
            series={[{ name: "Value per share", values: curve.map((c) => c.value), color: P.accent, width: 3 }]} />
        </div>
      </div>
      <Anchor3D stage={st} mode="montecarlo" at={[mcX(V.price), 5.75, 0]} align="above" className="mb-2 text-[clamp(11px,0.82vw,16px)] font-semibold text-[#E2796D]">
        Price {fmt.eur(V.price)}
      </Anchor3D>
      <Anchor3D stage={st} mode="montecarlo" at={[mcX(V.target), 5.75, 0]} align="above" className="mb-2 text-[clamp(11px,0.82vw,16px)] font-semibold text-ivory">
        Target {fmt.eur(V.target)}
      </Anchor3D>
      {[50, 100, 150, 200, 250].map((v) => (
        <Anchor3D key={v} stage={st} mode="montecarlo" at={[mcX(v), -0.45, 0.85]} className="text-[clamp(10px,0.7vw,14px)] text-faint">€{v}</Anchor3D>
      ))}
    </Page>
  )
}
