// Slides 5-10: operating leverage, returns, cash (Reda) · liquidity, debt, share price (Fatima Ezzahra).
import { Page } from "./Page"
import type { SlideProps } from "@/deck/types"
import { Hero, ChartTitle, Prose, Tile, Table, Note } from "@/deck/ui"
import { Lines, Stacked, VBars, Waterfall, Dumbbell, Legend, P } from "@/deck/charts/kit"
import { D, R, Y3, fmt } from "@/lib/data"

const H = D.history
const X = D.extras
const RE = "Reda Salhi", FE = "Fatima Ezzahra El Mouden"
const p1 = (v: number) => fmt.pct(v, 1)

// ------------------------------------------------------------------ 5 operating leverage
export function Leverage(p: SlideProps) {
  const idxR = [1, 2, 3].map((i) => (H.revenue[i] / H.revenue[1]) * 100)
  const idxO = [1, 2, 3].map((i) => (H.roi[i] / H.roi[1]) * 100)
  const cs = D.history.costShare as Record<string, { cogs: number; staff: number; other: number; roi: number }>
  return (
    <Page p={p} n={5} chapter={2} speaker={RE} title={`Sales fell ${fmt.pct(1 - idxR[2] / 100, 0)}, but profits fell ${fmt.pct(1 - idxO[2] / 100, 0)}`}>
      <div className="flex gap-[70px]">
        <div>
          <ChartTitle>Index, 2023 = 100</ChartTitle>
          <Lines w={610} h={470} yMin={0} yMax={112} ticks={[0, 50, 100]} xs={[...Y3]} padR={240} label="Revenue and operating income, indexed"
            refs={[{ y: 100, text: "" }]}
            series={[
              { name: "Revenue", values: idxR, color: P.up, dots: true, endLabel: `Revenue ${idxR[2].toFixed(0)}`, tip: (v, i) => `Revenue ${Y3[i]}: ${v.toFixed(0)}` },
              { name: "Operating income", values: idxO, color: P.down, dots: true, endLabel: `Op. income ${idxO[2].toFixed(0)}`, tip: (v, i) => `Operating income ${Y3[i]}: ${v.toFixed(0)}` },
            ]} />
        </div>
        <div>
          <ChartTitle>Where each euro of sales goes</ChartTitle>
          <Stacked w={560} h={470} cols={[...Y3]} label="Cost structure as a share of revenue"
            parts={[
              { name: "Cost of sales", color: "#3B3732", ink: P.ink, values: Y3.map((y) => cs[y].cogs) },
              { name: "Personnel", color: "#504A43", ink: P.ink, values: Y3.map((y) => cs[y].staff) },
              { name: "Other costs", color: "#6B645B", ink: P.ink, values: Y3.map((y) => cs[y].other) },
              { name: "Operating income", color: P.accent, values: Y3.map((y) => cs[y].roi) },
            ]} />
        </div>
        <div className="flex-1 pt-10">
          <Hero value={Math.floor(R.grossMargin["2025"] * 100)} suffix="%" label="Gross margin" active={p.active}>
            still intact: customers pay full price, there are just fewer of them. Shops, staff and marketing don't shrink with sales, so profits fall much faster.
          </Hero>
        </div>
      </div>
    </Page>
  )
}

// ------------------------------------------------------------------ 6 returns
export function Returns(p: SlideProps) {
  const w = D.wacc.wacc
  return (
    <Page p={p} n={6} chapter={2} speaker={RE} title="Since 2024, Kering no longer earns its cost of capital">
      <div className="flex gap-[90px]">
        <div>
          <ChartTitle>Return on invested capital, after tax</ChartTitle>
          <VBars w={760} h={480} max={16} ticks={[0, 5, 10, 15]} fmtTick={(v) => `${v}%`} label="ROIC vs WACC"
            ref={{ y: w * 100, text: `WACC ${fmt.pct(w, 2)}`, color: P.ink }}
            data={Y3.map((y) => ({ label: y, value: R.roic[y] * 100, text: p1(R.roic[y]), color: R.roic[y] >= w ? P.up : P.down }))} />
          <Legend items={[{ color: P.up, text: "Above the cost of capital" }, { color: P.down, text: "Below it" }, { color: P.ink, text: "WACC", shape: "dash" }]} />
        </div>
        <div className="flex-1">
          <ChartTitle>What drives return on equity (DuPont)</ChartTitle>
          <Table head={["", ...Y3]} bold={[3]} rows={[
            ["Net margin", ...Y3.map((y) => p1(R.netMargin[y]))],
            ["× Asset turnover", ...Y3.map((y) => fmt.x(R.assetTurnover[y], 2))],
            ["× Equity multiplier", ...Y3.map((y) => fmt.x(R.equityMultiplier[y], 2))],
            ["= Return on equity", ...Y3.map((y) => p1(R.roe[y]))],
            ["ROCE pre-tax", ...Y3.map((y) => p1(R.roce[y]))],
          ]} />
          <Prose active={p.active} delay={0.8} className="mt-8 text-[23px]">
            Turnover and leverage barely moved: <b className="font-semibold text-ivory">the fall comes entirely from the margin</b>. Earning {p1(R.roic["2025"])} on capital that costs {fmt.pct(w, 2)} means Kering destroys value today.
          </Prose>
        </div>
      </div>
    </Page>
  )
}

// ------------------------------------------------------------------ 7 cash
export function Cash(p: SlideProps) {
  const c = D.cash
  return (
    <Page p={p} n={7} chapter={2} speaker={RE} title="Plenty of cash, but it went into buildings and deals">
      <div className="flex gap-[90px]">
        <div>
          <ChartTitle>Cash in and out, 2023–2025 cumulative, €bn</ChartTitle>
          <Waterfall horizontal w={1000} h={470} min={-2.6} max={10.2} labelW={330} label="Uses of cash 2023-2025"
            fmtV={(v) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(1)}
            steps={[
              { label: "Cash generated (excl. real estate)", value: c.generated / 1000, kind: "add" },
              { label: "Prestige real estate (net)", value: -c.realEstate / 1000, kind: "add" },
              { label: "Acquisitions (Valentino, Creed…)", value: -c.acquisitions / 1000, kind: "add" },
              { label: "Dividends", value: -c.dividends / 1000, kind: "add" },
              { label: c.rest < 0 ? "Paid with new debt" : "Left over", value: 0, kind: "total", color: P.greyLt },
            ]} />
        </div>
        <div className="flex-1 pt-8">
          <Hero value={X.fcf["2025"] / 1000} prefix="€" suffix="bn" decimals={1} label="Cash generated in 2025" active={p.active}>
            even in a bad year (excl. real estate). But over 2023–25 Kering spent more than it generated. In 2025 it changed course: €2.1bn of property sold, dividend cut from €14 to €4.
          </Hero>
        </div>
      </div>
    </Page>
  )
}

// ------------------------------------------------------------------ 8 liquidity
export function Liquidity(p: SlideProps) {
  return (
    <Page p={p} n={8} chapter={3} speaker={FE} title="No cash problem, and stocks are finally coming down">
      <div className="flex gap-[90px]">
        <div>
          <ChartTitle>Working capital, in days</ChartTitle>
          <Dumbbell w={900} max={380} legend={["2023", "2025"]} label="Working capital days 2023 vs 2025"
            rows={[
              { label: "Inventory (DIO)", a: R.dio["2023"], b: R.dio["2025"] },
              { label: "Receivables (DSO)", a: R.dso["2023"], b: R.dso["2025"] },
              { label: "Payables (DPO)", a: R.dpo["2023"], b: R.dpo["2025"] },
              { label: "Cash cycle", a: R.ccc["2023"], b: R.ccc["2025"] },
            ]} rowH={96} />
        </div>
        <div className="flex-1 pt-6">
          <div className="flex gap-8">
            <Tile value={fmt.x(R.currentRatio["2025"], 2)} label="Current ratio" />
            <Tile value={fmt.x(R.quickRatio["2025"], 2)} label="Quick ratio" />
            <Tile value={fmt.bn(X.cash["2025"])} label="Cash, end 2025" />
          </div>
          <Prose active={p.active} delay={0.7} className="mt-10 text-[23px]">
            Short-term assets cover short-term debts <b className="font-semibold text-ivory">{fmt.x(R.currentRatio["2025"], 1)}</b>, and <b className="font-semibold text-ivory">€4bn</b> arrived from L'Oréal in March 2026. The quick ratio is below 1 because luxury brands hold almost <b className="font-semibold text-ivory">a year of stock</b>, but that stock is down {fmt.bn(X.inventory["2023"] - X.inventory["2025"])} since 2023.
          </Prose>
        </div>
      </div>
    </Page>
  )
}

// ------------------------------------------------------------------ 9 debt
export function Debt(p: SlideProps) {
  const nd = D.netDebt
  return (
    <Page p={p} n={9} chapter={3} speaker={FE} title="Debt peaked in 2024; the Beauté sale cut it in half">
      <div className="flex gap-[90px]">
        <div>
          <ChartTitle>Net debt, €bn (excluding leases) · and net debt / EBITDA</ChartTitle>
          <VBars w={820} h={470} max={12.5} ticks={[0, 5, 10]} label="Net debt 2023-2025 and pro forma"
            data={nd.labels.map((l, i) => ({ label: l === "2025 PF" ? "2025 pro forma" : l, value: nd.values[i] / 1000, text: `${fmt.bn(nd.values[i])} · ${fmt.x(nd.leverage[i], 1)}`, color: i === 3 ? P.up : P.grey }))} />
          <Note>Pro forma: the €4bn Beauté price, received on 31 March 2026, deducted from end-2025 net debt (discounted to that date).</Note>
        </div>
        <div className="flex-1 pt-6">
          <div className="flex gap-8">
            <Tile value={fmt.x(nd.leverage[3], 1)} label="Net debt / EBITDA, pro forma" />
            <Tile value={fmt.x(R.interestCover["2025"], 1)} label={`Interest cover (${fmt.x(R.interestCover["2023"], 0)} in 2023)`} />
            <Tile value={p1(R.costOfDebt["2025"])} label={`Cost of debt (${p1(R.costOfDebt["2023"])} in 2023)`} />
          </div>
          <Prose active={p.active} delay={0.7} className="mt-10 text-[23px]">
            After the sale, net debt is about <b className="font-semibold text-ivory">{fmt.bn(nd.values[3], 0)}</b>. That's comfortable. But profits now cover interest {fmt.x(R.interestCover["2025"], 0)} instead of {fmt.x(R.interestCover["2023"], 0)}, and borrowing costs almost twice as much: <b className="font-semibold text-ivory">safe, but no longer a big cushion</b>.
          </Prose>
        </div>
      </div>
    </Page>
  )
}

// ------------------------------------------------------------------ 10 share price
export function Market(p: SlideProps) {
  const sp = D.sharePrice
  const last = sp.kering.length - 1
  const fall = sp.kering[last] / 100 - 1, stoxx = sp.stoxx[last] / 100 - 1
  const xl = sp.months.map((m, i) => ({ i, text: m.slice(0, 4) })).filter((_, i) => i % 12 === 0)
  return (
    <Page p={p} n={10} chapter={3} speaker={FE} title={`The share price has fallen ${fmt.pct(-fall, 0)} since January 2022`}>
      <div className="flex gap-[80px]">
        <div>
          <ChartTitle>Total price index, January 2022 = 100, monthly</ChartTitle>
          <Lines w={960} h={480} yMin={0} yMax={160} ticks={[0, 50, 100, 150]} xs={sp.months} xLabels={xl} padR={200} label="Kering vs STOXX 600"
            refs={[{ y: 100, text: "" }]}
            series={[
              { name: "STOXX Europe 600", values: sp.stoxx, color: P.greyLt, width: 2.5, endLabel: `STOXX 600 ${fmt.signedPct(stoxx)}` },
              { name: "Kering", values: sp.kering, color: P.accent, width: 3.5, endLabel: `Kering ${fmt.signedPct(fall)}` },
            ]} />
        </div>
        <div className="flex-1">
          <Table head={["31 Dec", ...Y3]} rows={[
            ["Share price (€)", ...Y3.map((y) => fmt.num(X.spYearEnd[y], 1))],
            ["Market cap (€bn)", ...Y3.map((y) => (R.mcap[y] / 1000).toFixed(1))],
            ["EV / EBITDA", ...Y3.map((y) => fmt.x(R.evEbitda[y], 1))],
            ["P/E (recurring)", ...Y3.map((y) => fmt.x(R.pe[y], 1))],
            ["Price / Book", ...Y3.map((y) => fmt.x(R.pb[y], 2))],
          ]} />
          <Prose active={p.active} delay={0.8} className="mt-8 text-[23px]">
            Multiples <b className="font-semibold text-ivory">went up</b> in 2025: profits fell faster than the price. Investors are paying for a recovery, not for today's profits.
          </Prose>
        </div>
      </div>
    </Page>
  )
}
