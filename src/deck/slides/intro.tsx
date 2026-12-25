// Slides 1-4 (Ophélie): cover, investment summary, business, activity.
import { motion } from "motion/react"
import { Bare, Page } from "./Page"
import type { SlideProps } from "@/deck/types"
import { Hero, Kicker, ChartTitle, Prose, RatingChip, Note } from "@/deck/ui"
import { HBars, VBars, Lines, Waterfall, P } from "@/deck/charts/kit"
import { BorderBeam } from "@/components/magicui/border-beam"
import { Marquee } from "@/components/magicui/marquee"
import { D, V, R, GM, fmt } from "@/lib/data"
import { asset } from "@/lib/utils"

const SP = "Ophélie Samou"
const H = D.history
const houses = D.houses
const gucci = houses.find((h) => h.name === "Gucci")!
export const GUCCI_SHARE = gucci.rev25 / H.revenue[3]
export const GUCCI_PROFIT_SHARE = gucci.roi25 / H.roi[3]
export const PROFIT_DROP = H.roi[3] / H.roi[1] - 1
export const SALES_DROP = H.revenue[3] / H.revenue[1] - 1
const SALES_DROP_22 = H.revenue[3] / H.revenue[0] - 1

const LOGOS: Record<string, { src: string; h: number }> = {
  Gucci: { src: asset("gucci_ivory.png"), h: 52 }, "Saint Laurent": { src: asset("saintlaurent_ivory.png"), h: 20 }, "Bottega Veneta": { src: asset("bottega_ivory.png"), h: 17 },
}

// ------------------------------------------------------------------ 1 cover
export function Cover(p: SlideProps) {
  return (
    <Bare p={p}>
      <div className="absolute left-[112px] top-[74px] flex w-[1696px] items-center justify-between">
        <Kicker>Equity research · Luxury goods · {D.meta.ticker}</Kicker>
        <div className="anim-fade text-[16px] text-mute">Market data as of {D.meta.priceDate}</div>
      </div>
      {/* the KERING wordmark itself is drawn by 10,000 particles on the stage, one per Monte Carlo run */}
      <h1 className="sr-only">Kering</h1>
      <div className="absolute inset-x-0 top-[668px] text-center">
        <div className="font-display text-[64px] leading-[1.08] tracking-[-0.012em] text-ivory">
          <span className="block overflow-hidden pb-[0.08em]"><span className="anim-rise block">Priced for a turnaround</span></span>
          <span className="block overflow-hidden pb-[0.08em]"><span className="anim-rise block italic text-ivory/80">that has not happened yet</span></span>
        </div>
        <div className="anim-fade mt-9 flex items-center justify-center gap-5">
          <RatingChip />
          <span className="text-[24px] text-ivory">Target <b className="font-semibold text-gold">{fmt.eur(V.target)}</b></span>
          <span className="text-[24px] text-mute">·</span>
          <span className="tnum text-[24px] text-ivory">{fmt.signedPct(V.upside)} vs {fmt.eur(V.price, 2)}</span>
        </div>
      </div>
      <div className="anim-fade absolute inset-x-[112px] bottom-[52px] flex items-end justify-between text-[17px]">
        <div className="font-medium text-gold">{D.meta.team.join("  ·  ")}</div>
        <div className="text-mute">Group {D.meta.group} · Corporate Finance TeamWork</div>
      </div>
    </Bare>
  )
}

// ------------------------------------------------------------------ 2 summary
export function Summary(p: SlideProps) {
  return (
    <Page p={p} n={2} chapter={0} speaker={SP} title={<>We rate Kering <span className="text-[#E2796D]">SELL</span>: the price bets on a comeback</>}>
      <div className="grid grid-cols-3 gap-[72px]">
        <div className="border-l border-line pl-9">
          <Hero value={GUCCI_SHARE * 100} suffix="%" label="Gucci still shrinking" active={p.active}>
            of sales come from Gucci, and {fmt.pct(GUCCI_PROFIT_SHARE, 0)} of profits. It fell 22% in 2025 and was still down 6% in Q3 2026.
          </Hero>
        </div>
        <div className="border-l border-line pl-9">
          <Hero value={PROFIT_DROP * 100} suffix="%" label="Profits fall faster" active={p.active} delay={0.45}>
            operating profit since 2023, for sales down {fmt.pct(-SALES_DROP, 0)}. Kering earns {fmt.pct(R.roic["2025"])} on its capital and pays {fmt.pct(D.wacc.wacc)} for it.
          </Hero>
        </div>
        <div className="border-l border-line pl-9">
          <Hero value={V.implied * 100} decimals={1} suffix="%" label="Comeback priced in" active={p.active} delay={0.6}>
            margin needed forever to justify {fmt.eur(V.price)}. Kering made {fmt.pct(H.margin[3])} in 2025 and {fmt.pct(H.margin[2])} in 2024.
          </Hero>
        </div>
      </div>
      <div className="anim-fade relative mt-[70px] flex items-center gap-10 overflow-hidden rounded-[14px] border border-line bg-panel/70 px-10 py-8 backdrop-blur-sm">
        <motion.div key={p.trigger} initial={p.trigger ? { scale: 2.6, opacity: 0, rotate: -8 } : false} animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 520, damping: 22 }}>
          <RatingChip size="lg" />
        </motion.div>
        <div className="tnum text-[26px] text-ivory">
          Target <b className="font-semibold text-gold">{fmt.eur(V.target)}</b>
          <span className="mx-5 text-faint">|</span>Price {fmt.eur(V.price, 2)}
          <span className="mx-5 text-faint">|</span><b className="font-semibold">{fmt.signedPct(V.upside)}</b>
        </div>
        <div className="ml-auto max-w-[640px] border-l border-line pl-8 text-[19px] leading-[1.5] text-mute">
          <div><b className="font-semibold text-ivory">We like:</b> great brands, {GM} gross margin, {fmt.bn(D.extras.fcf["2025"])} of cash in a bad year, less debt.</div>
          <div className="mt-1"><b className="font-semibold text-ivory">We'd change our mind:</b> Gucci growing again, margin back above 15%.</div>
        </div>
        <BorderBeam size={260} duration={9} colorFrom="#D2A55A" colorTo="#6E4F22" borderWidth={1.5} />
      </div>
    </Page>
  )
}

// ------------------------------------------------------------------ 3 business
export function Business(p: SlideProps) {
  const rows = houses.map((h) => ({ ...h, m: h.roi25 / h.rev25 }))
  return (
    <Page p={p} n={3} chapter={1} speaker={SP} title="A portfolio of iconic Houses, still dominated by Gucci">
      <div className="flex gap-[90px]">
        <div className="w-[1010px]">
          <div className="flex gap-6">
            <div>
              <ChartTitle>Revenue 2025</ChartTitle>
              <HBars w={640} rowH={74} labelW={230} max={6.8} label="Revenue 2025 by House"
                data={rows.map((h) => ({
                  label: h.name, value: h.rev25 / 1000, text: fmt.bn(h.rev25), color: h.name === "Gucci" ? P.accent : P.grey,
                  logo: LOGOS[h.name]?.src, logoH: LOGOS[h.name]?.h,
                }))} />
            </div>
            <div>
              <ChartTitle>Recurring operating margin</ChartTitle>
              <HBars w={340} rowH={74} labelW={0} min={-16} max={34} zero label="Operating margin 2025 by House"
                data={rows.map((h) => ({ label: h.name, value: h.m * 100, text: fmt.pct(h.m, 0), color: h.m < 0 ? P.down : h.name === "Gucci" ? P.accent : P.grey }))} />
            </div>
          </div>
          <Note>Source: Kering 2025 Universal Registration Document. Other Houses: Balenciaga, McQueen, Boucheron, Pomellato, Brioni…</Note>
        </div>
        <div className="flex-1">
          <ChartTitle>Sales by region, 2025</ChartTitle>
          <HBars w={590} rowH={46} labelW={190} max={36} barH={0.5} label="Sales by region"
            data={D.regions.map((r) => ({ label: r.name, value: r.share, text: `${r.share}%`, color: P.up }))} />
          <div className="anim-fade mt-8 space-y-[10px] border-t border-line pt-6 text-[21px] leading-[1.45] text-ivory/85">
            <p>Run by the Pinault family (<b className="font-semibold text-ivory">Artémis</b>), <b className="font-semibold text-ivory">1,719</b> own stores.</p>
            <p>2025: new CEO <b className="font-semibold text-ivory">Luca de Meo</b>; Beauté sold to L'Oréal for <b className="font-semibold text-ivory">€4bn</b>.</p>
            <p>Plan <b className="font-semibold text-gold">ReconKering</b>: reset 2026, rebuild 2028, reclaim 2030.</p>
          </div>
        </div>
      </div>
      <div className="anim-fade absolute inset-x-[112px] bottom-[96px] [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
        <Marquee className="[--duration:38s] [--gap:5.5rem] p-0" repeat={3}>
          {["gucci", "saintlaurent", "bottega", "balenciaga", "mcqueen", "boucheron", "pomellato", "brioni"].map((b) => (
            <img key={b} src={asset(`${b}_ivory.png`)} alt={b} className="h-[22px] w-auto opacity-45" />
          ))}
        </Marquee>
      </div>
    </Page>
  )
}

// ------------------------------------------------------------------ 4 activity
export function Activity(p: SlideProps) {
  const focus = p.trigger % 2 === 1
  const yrs = H.years.map(String)
  const deltas = houses.map((h) => ({ label: h.name.replace(" & ", " &\n").replace("Saint Laurent", "Saint\nLaurent").replace("Bottega Veneta", "Bottega\nVeneta").replace("Other Houses", "Other\nHouses"), value: (h.rev25 - h.rev24) / 1000, name: h.name }))
  const elim = (D.elim[1] - D.elim[0]) / 1000
  const dim = (name: string, c: string) => (focus && name !== "Gucci" ? "#2E2B27" : c)
  return (
    <Page p={p} n={4} chapter={1} speaker={SP} title={`Sales down ${fmt.pct(-SALES_DROP_22, 0)} since 2022, margin more than halved`}>
      <div className="flex gap-[80px]">
        <div className="w-[760px]">
          <ChartTitle>Revenue, €bn</ChartTitle>
          <VBars w={760} h={300} max={24} ticks={[0, 10, 20]} label="Revenue 2022-2025"
            data={H.revenue.map((v, i) => ({ label: yrs[i], value: v / 1000, text: fmt.bn(v), color: i === 3 ? P.accent : P.grey }))} />
          <div className="mt-5"><ChartTitle>Recurring operating margin</ChartTitle></div>
          <Lines w={760} h={170} padL={56 + 704 / 8} padR={704 / 8} yMin={0} yMax={34} ticks={[]} xs={yrs} xLabels={[]} label="Operating margin 2022-2025"
            series={[{ name: "Operating margin", values: H.margin.map((m) => m * 100), color: P.accent, dots: true, labels: (v) => `${v.toFixed(1)}%`, tip: (v, i) => `${yrs[i]}: ${v.toFixed(1)}%` }]} />
        </div>
        <div className="flex-1">
          <ChartTitle>Revenue bridge 2024 → 2025, €bn</ChartTitle>
          <Waterfall w={850} h={540} min={13.2} max={17.6} label="Revenue bridge by House" ticks={[]}
            fmtV={(v, k) => (k === "total" ? `€${v.toFixed(1)}bn` : (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(2))}
            steps={[
              { label: "2024", value: H.revenue[2] / 1000, kind: "add", color: dim("", P.greyLt), text: fmt.bn(H.revenue[2]) },
              ...deltas.map((d) => ({ label: d.label, value: d.value, kind: "add" as const, color: dim(d.name, d.name === "Gucci" ? P.down : d.value < 0 ? "#8E4A42" : P.up) })),
              { label: "Elimin.", value: elim, kind: "add" as const, color: dim("", "#8E4A42") },
              { label: "2025", value: 0, kind: "total" as const, color: dim("", P.accent) },
            ]} />
          <Note>Axis starts at €13.2bn so the House-by-House changes are visible.</Note>
          <Prose active={p.active} delay={0.9} className="mt-3 text-[22px]">
            <b className="font-semibold text-ivory">Gucci alone explains {fmt.pct(D.extras.gucciShareDecline, 0)} of the drop</b> (−€{((gucci.rev24 - gucci.rev25) / 1000).toFixed(2)}bn of −€{((H.revenue[2] - H.revenue[3]) / 1000).toFixed(1)}bn). In 2026 the fall has stopped for the group, but Gucci was still down 6% in Q3.
          </Prose>
        </div>
      </div>
    </Page>
  )
}
