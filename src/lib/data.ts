// Every figure on screen comes from the Python model (model/export_web.py writes kering.json).
import raw from "@/data/kering.json"

export const D = raw
export type Data = typeof raw

const nf = (d: number) => new Intl.NumberFormat("en-GB", { minimumFractionDigits: d, maximumFractionDigits: d })

/** "€109", "€14.5bn" style helpers. Negative numbers use a true minus sign. */
export const fmt = {
  num: (v: number, d = 0) => nf(d).format(v).replace("-", "−"),
  eur: (v: number, d = 0) => (v < 0 ? "−€" : "€") + nf(d).format(Math.abs(v)),
  bn: (millions: number, d = 1) => (millions < 0 ? "−€" : "€") + nf(d).format(Math.abs(millions) / 1000) + "bn",
  pct: (v: number, d = 1) => nf(d).format(v * 100).replace("-", "−") + "%",
  signedPct: (v: number, d = 0) => (v >= 0 ? "+" : "−") + nf(d).format(Math.abs(v) * 100) + "%",
  x: (v: number, d = 1) => nf(d).format(v) + "x",
}

export const V = D.valuation
export const W = D.wacc
export const R = D.ratios
export const Y3 = ["2023", "2024", "2025"] as const

/** Gross margin 2025 as quoted in the PDF deck and script ("72%": still above 72%, so floored). */
export const GM = `${Math.floor(D.ratios.grossMargin["2025"] * 100)}%`
