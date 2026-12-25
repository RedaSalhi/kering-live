// Small SVG chart kit, drawn at slide scale (1920 x 1080 canvas) and animated by deck/anim.ts.
// Rules kept from the PDF deck's dataviz pass: one y-axis per chart (two measures -> two panels), direct labels,
// recessive grid, 2px lines, rounded data-ends, colour by role (accent / growth / decline / context), never by rank.
// Marks carry data-tip so the deck's tooltip shows exact values on hover.
import type { ReactNode } from "react"

export const P = {
  accent: "#C08A3A", gold: "#D2A55A", up: "#4C86BE", down: "#C2574C", grey: "#4A4640", greyLt: "#7A7369",
  ink: "#F4F0E8", mute: "#A9A296", faint: "#6E675E", grid: "#2B2926", surf: "#0A0908", upLt: "#9DBAD3",
}

const lin = (d0: number, d1: number, r0: number, r1: number) => (v: number) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0)

function Svg({ w, h, children, label }: { w: number; h: number; children: ReactNode; label: string }) {
  return (
    <svg className="chart block overflow-visible" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={label}>
      {children}
    </svg>
  )
}

/** Bar with a rounded data-end and a square base (vertical). */
function vbarPath(x: number, y0: number, y1: number, w: number, r = 5) {
  const top = Math.min(y0, y1), bot = Math.max(y0, y1), h = bot - top
  const rr = Math.min(r, h / 2, w / 2)
  if (y1 <= y0) // positive: rounded top
    return `M${x},${bot} V${top + rr} Q${x},${top} ${x + rr},${top} H${x + w - rr} Q${x + w},${top} ${x + w},${top + rr} V${bot} Z`
  return `M${x},${top} V${bot - rr} Q${x},${bot} ${x + rr},${bot} H${x + w - rr} Q${x + w},${bot} ${x + w},${bot - rr} V${top} Z`
}
function hbarPath(x0: number, x1: number, y: number, h: number, r = 5) {
  const l = Math.min(x0, x1), rt = Math.max(x0, x1), w = rt - l
  const rr = Math.min(r, w / 2, h / 2)
  if (x1 >= x0) return `M${l},${y} H${rt - rr} Q${rt},${y} ${rt},${y + rr} V${y + h - rr} Q${rt},${y + h} ${rt - rr},${y + h} H${l} Z`
  return `M${rt},${y} H${l + rr} Q${l},${y} ${l},${y + rr} V${y + h - rr} Q${l},${y + h} ${l + rr},${y + h} H${rt} Z`
}

// ================================================================== vertical bars
export interface Bar { label: string; value: number; color?: string; text?: string; tip?: string }
export function VBars({ data, w, h, min = 0, max, ticks = [], fmtTick = String, barW = 0.42, label = "Bar chart", ref: refLine }: {
  data: Bar[]; w: number; h: number; min?: number; max: number; ticks?: number[]; fmtTick?: (v: number) => string; barW?: number; label?: string
  ref?: { y: number; text: string; color?: string }
}) {
  const padL = ticks.length ? 56 : 0, padB = 40, padT = 34
  const y = lin(min, max, h - padB, padT), step = (w - padL) / data.length, bw = step * barW
  return (
    <Svg w={w} h={h} label={label}>
      {ticks.map((t) => (
        <g key={t} className="anim-fade">
          <line x1={padL} x2={w} y1={y(t)} y2={y(t)} stroke={P.grid} strokeWidth={1} />
          <text x={padL - 12} y={y(t) + 6} textAnchor="end" fontSize={17} fill={P.faint}>{fmtTick(t)}</text>
        </g>
      ))}
      {data.map((d, i) => {
        const x = padL + step * i + (step - bw) / 2
        const neg = d.value < 0
        return (
          <g key={d.label}>
            <path className="anim-bar" data-origin={neg ? "50% 0%" : "50% 100%"} d={vbarPath(x, y(0), y(d.value), bw)} fill={d.color ?? P.grey} data-tip={d.tip ?? `${d.label}: ${d.text ?? d.value}`} />
            <text className="anim-label" x={x + bw / 2} y={neg ? y(d.value) + 26 : y(d.value) - 12} textAnchor="middle" fontSize={21} fontWeight={600} fill={P.ink}>{d.text ?? d.value}</text>
            <text x={x + bw / 2} y={h - 8} textAnchor="middle" fontSize={18} fill={P.mute} className="anim-fade">{d.label}</text>
          </g>
        )
      })}
      <line x1={padL} x2={w} y1={y(0)} y2={y(0)} stroke={P.greyLt} strokeWidth={1.2} className="anim-fade" />
      {refLine && (
        <g className="anim-fade">
          <line x1={padL} x2={w} y1={y(refLine.y)} y2={y(refLine.y)} stroke={refLine.color ?? P.ink} strokeWidth={2} strokeDasharray="8 6" />
          <text x={w} y={y(refLine.y) - 10} textAnchor="end" fontSize={18} fontWeight={600} fill={P.ink}>{refLine.text}</text>
        </g>
      )}
    </Svg>
  )
}

// ================================================================== horizontal bars
export interface HBar { label: string; value: number; color?: string; text?: string; logo?: string; logoH?: number; tip?: string }
export function HBars({ data, w, rowH = 62, labelW = 220, min = 0, max, label = "Bar chart", zero = false, barH = 0.56 }: {
  data: HBar[]; w: number; rowH?: number; labelW?: number; min?: number; max: number; label?: string; zero?: boolean; barH?: number
}) {
  const h = rowH * data.length, x = lin(min, max, labelW, w - 90), bh = rowH * barH
  return (
    <Svg w={w} h={h} label={label}>
      {data.map((d, i) => {
        const yy = i * rowH + (rowH - bh) / 2, neg = d.value < 0
        return (
          <g key={d.label}>
            {d.logo ? (
              <image className="anim-fade" href={d.logo} x={labelW - 24 - 170} y={i * rowH + (rowH - (d.logoH ?? 26)) / 2} width={170} height={d.logoH ?? 26} preserveAspectRatio="xMaxYMid meet" />
            ) : labelW > 0 ? (
              <text className="anim-fade" x={labelW - 20} y={i * rowH + rowH / 2 + 7} textAnchor="end" fontSize={19} fill={P.ink}>{d.label}</text>
            ) : null}
            <path className="anim-hbar" data-origin={neg ? "100% 50%" : "0% 50%"} d={hbarPath(x(0), x(d.value), yy, bh)} fill={d.color ?? P.grey} data-tip={d.tip ?? `${d.label}: ${d.text ?? d.value}`} />
            <text className="anim-label" x={neg ? x(d.value) - 12 : x(d.value) + 12} y={yy + bh / 2 + 7} textAnchor={neg ? "end" : "start"} fontSize={20} fontWeight={600} fill={P.ink}>{d.text ?? d.value}</text>
          </g>
        )
      })}
      {zero && <line className="anim-fade" x1={x(0)} x2={x(0)} y1={0} y2={h} stroke={P.greyLt} strokeWidth={1.2} />}
    </Svg>
  )
}

// ================================================================== waterfall
export interface Step { label: string; value: number; kind: "add" | "total"; color?: string; text?: string }
export function Waterfall({ steps, w, h, min, max, fmtV, horizontal = false, labelW = 260, label = "Waterfall", ticks = [], fmtTick = String }: {
  steps: Step[]; w: number; h: number; min: number; max: number; fmtV: (v: number, kind: Step["kind"]) => string
  horizontal?: boolean; labelW?: number; label?: string; ticks?: number[]; fmtTick?: (v: number) => string
}) {
  let run = 0
  const items = steps.map((s) => {
    if (s.kind === "total") { const it = { s, a: 0, b: run }; return it }
    const it = { s, a: run, b: run + s.value }; run += s.value; return it
  })
  const color = (s: Step) => s.color ?? (s.kind === "total" ? P.greyLt : s.value >= 0 ? P.up : P.down)
  if (horizontal) {
    const rowH = h / steps.length, bh = rowH * 0.56, x = lin(min, max, labelW, w - 110)
    return (
      <Svg w={w} h={h} label={label}>
        {items.map(({ s, a, b }, i) => {
          const yy = i * rowH + (rowH - bh) / 2
          return (
            <g key={s.label}>
              <text className="anim-fade" x={labelW - 20} y={yy + bh / 2 + 7} textAnchor="end" fontSize={19} fontWeight={s.kind === "total" ? 600 : 400} fill={P.ink}>{s.label}</text>
              <path className="anim-hbar" data-origin={b >= a ? "0% 50%" : "100% 50%"} d={hbarPath(x(a), x(b), yy, bh)} fill={color(s)} data-tip={`${s.label}: ${s.text ?? fmtV(s.kind === "total" ? b : s.value, s.kind)}`} />
              <text className="anim-label" x={x(Math.max(a, b)) + 12} y={yy + bh / 2 + 7} fontSize={20} fontWeight={600} fill={P.ink}>{s.text ?? fmtV(s.kind === "total" ? b : s.value, s.kind)}</text>
            </g>
          )
        })}
        <line className="anim-fade" x1={x(0)} x2={x(0)} y1={0} y2={h} stroke={P.greyLt} strokeWidth={1.2} />
      </Svg>
    )
  }
  const padB = 64, padT = 36, padL = ticks.length ? 56 : 0
  const y = lin(min, max, h - padB, padT), step = (w - padL) / steps.length, bw = step * 0.56
  return (
    <Svg w={w} h={h} label={label}>
      {ticks.map((t) => (
        <g key={t} className="anim-fade">
          <line x1={padL} x2={w} y1={y(t)} y2={y(t)} stroke={P.grid} />
          <text x={padL - 12} y={y(t) + 6} textAnchor="end" fontSize={17} fill={P.faint}>{fmtTick(t)}</text>
        </g>
      ))}
      {items.map(({ s, a, b }, i) => {
        const x = padL + step * i + (step - bw) / 2
        const lo = Math.max(min, s.kind === "total" ? 0 : a)
        return (
          <g key={s.label}>
            <path className="anim-bar" data-origin={b >= lo ? "50% 100%" : "50% 0%"} d={vbarPath(x, y(lo), y(b), bw, s.kind === "total" ? 5 : 3)} fill={color(s)} data-tip={`${s.label.replace("\n", " ")}: ${s.text ?? fmtV(s.kind === "total" ? b : s.value, s.kind)}`} />
            <text className="anim-label" x={x + bw / 2} y={y(Math.max(lo, b)) - 12} textAnchor="middle" fontSize={18} fontWeight={600} fill={P.ink}>{s.text ?? fmtV(s.kind === "total" ? b : s.value, s.kind)}</text>
            {s.label.split("\n").map((ln, k) => (
              <text key={k} className="anim-fade" x={x + bw / 2} y={h - padB + 30 + k * 21} textAnchor="middle" fontSize={16} fill={P.mute}>{ln}</text>
            ))}
          </g>
        )
      })}
    </Svg>
  )
}

// ================================================================== lines (category or numeric x)
export interface Series { name: string; values: number[]; color: string; width?: number; dash?: string; endLabel?: string; dots?: boolean; tip?: (v: number, i: number) => string; labels?: (v: number, i: number) => string }
export function Lines({ series, xs, w, h, yMin, yMax, ticks, fmtTick = String, xLabels, refs = [], marks = [], area, label = "Line chart", padR = 190, padL = 60, xNumeric }: {
  series: Series[]; xs: (string | number)[]; w: number; h: number; yMin: number; yMax: number; ticks: number[]; fmtTick?: (v: number) => string
  xLabels?: { i: number; text: string }[]; refs?: { y: number; text: string; color?: string; dash?: boolean }[]
  marks?: { i: number; s: number; text: string; dy: number; color?: string }[]; area?: { a: number; b: number; color: string }
  label?: string; padR?: number; padL?: number; xNumeric?: [number, number]
}) {
  const padB = 44, padT = 34
  const n = xs.length
  const x = xNumeric ? lin(xNumeric[0], xNumeric[1], padL, w - padR) : (i: number) => padL + (i / Math.max(1, n - 1)) * (w - padL - padR)
  const xi = (i: number) => (xNumeric ? x(xs[i] as number) : x(i))
  const y = lin(yMin, yMax, h - padB, padT)
  const path = (vals: number[]) => vals.map((v, i) => `${i ? "L" : "M"}${xi(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")
  return (
    <Svg w={w} h={h} label={label}>
      {ticks.map((t) => (
        <g key={t} className="anim-fade">
          <line x1={padL} x2={w - padR + 20} y1={y(t)} y2={y(t)} stroke={P.grid} />
          <text x={padL - 12} y={y(t) + 6} textAnchor="end" fontSize={17} fill={P.faint}>{fmtTick(t)}</text>
        </g>
      ))}
      {area && (() => {
        const A = series[area.a].values, B = series[area.b].values
        const d = path(A) + " " + B.map((_, k) => { const i = B.length - 1 - k; return `L${xi(i).toFixed(1)},${y(B[i]).toFixed(1)}` }).join(" ") + " Z"
        return <path className="anim-fade" d={d} fill={area.color} />
      })()}
      {refs.map((r) => (
        <g key={r.text} className="anim-fade">
          <line x1={padL} x2={w - padR + 20} y1={y(r.y)} y2={y(r.y)} stroke={r.color ?? P.greyLt} strokeWidth={r.dash ? 2 : 1.2} strokeDasharray={r.dash ? "8 6" : undefined} />
          {r.text && <text x={w - padR + 20} y={y(r.y) - 10} textAnchor="end" fontSize={17} fontWeight={600} fill={P.ink}>{r.text}</text>}
        </g>
      ))}
      {series.map((s) => (
        <g key={s.name}>
          <path className="anim-line" pathLength={1} d={path(s.values)} fill="none" stroke={s.color} strokeWidth={s.width ?? 3} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dash} />
          {s.dots && s.values.map((v, i) => (
            <circle key={i} className="anim-dot" cx={xi(i)} cy={y(v)} r={7} fill={s.color} stroke={P.surf} strokeWidth={3} data-tip={s.tip ? s.tip(v, i) : `${s.name}, ${xs[i]}: ${v}`} />
          ))}
          {s.labels && s.values.map((v, i) => (
            <text key={"l" + i} className="anim-label" x={xi(i)} y={y(v) - 18} textAnchor="middle" fontSize={20} fontWeight={600} fill={P.ink}>{s.labels!(v, i)}</text>
          ))}
          {!s.dots && (
            // invisible hit targets bigger than the line, so hover works along it
            <path d={path(s.values)} fill="none" stroke="transparent" strokeWidth={18} data-tip={s.name} />
          )}
          {s.endLabel && (
            <text className="anim-label" x={xi(s.values.length - 1) + 16} y={y(s.values[s.values.length - 1]) + 7} fontSize={19} fontWeight={600} fill={P.ink}>{s.endLabel}</text>
          )}
        </g>
      ))}
      {marks.map((m) => (
        <g key={m.text} className="anim-label">
          <line x1={xi(m.i)} x2={xi(m.i)} y1={y(series[m.s].values[m.i]) + (m.dy > 0 ? 8 : -8)} y2={y(series[m.s].values[m.i]) + m.dy * 0.62} stroke={P.greyLt} strokeWidth={1} />
          <circle cx={xi(m.i)} cy={y(series[m.s].values[m.i])} r={4.5} fill={m.color ?? P.ink} />
          {m.text.split("\n").map((ln, k, arr) => (
            <text key={k} x={xi(m.i)} y={y(series[m.s].values[m.i]) + m.dy + (k - (arr.length - 1) / 2) * 19 + 6} textAnchor="middle" fontSize={16} fill={P.mute}>{ln}</text>
          ))}
        </g>
      ))}
      {(xLabels ?? xs.map((t, i) => ({ i, text: String(t) }))).map((l) => (
        <text key={l.i} className="anim-fade" x={xi(l.i)} y={h - 10} textAnchor="middle" fontSize={17} fill={P.mute}>{l.text}</text>
      ))}
    </Svg>
  )
}

// ================================================================== dumbbell
export function Dumbbell({ rows, w, max, label = "Dumbbell", rowH = 66, labelW = 250, legend }: {
  rows: { label: string; a: number; b: number }[]; w: number; max: number; label?: string; rowH?: number; labelW?: number; legend: [string, string]
}) {
  const h = rowH * rows.length + 40, x = lin(0, max, labelW, w - 160)
  return (
    <Svg w={w} h={h} label={label}>
      {rows.map((r, i) => {
        const yy = i * rowH + rowH / 2
        return (
          <g key={r.label}>
            <text className="anim-fade" x={labelW - 22} y={yy + 7} textAnchor="end" fontSize={19} fill={P.ink}>{r.label}</text>
            <line x1={x(0)} x2={w - 160} y1={yy} y2={yy} stroke={P.grid} />
            <line className="anim-hbar" data-origin={r.b >= r.a ? "0% 50%" : "100% 50%"} x1={x(r.a)} x2={x(r.b)} y1={yy} y2={yy} stroke={P.grey} strokeWidth={6} strokeLinecap="round" />
            <circle className="anim-dot" cx={x(r.a)} cy={yy} r={9} fill={P.upLt} stroke={P.surf} strokeWidth={3} data-tip={`${r.label}, ${legend[0]}: ${r.a.toFixed(0)} days`} />
            <circle className="anim-dot" cx={x(r.b)} cy={yy} r={9} fill={P.up} stroke={P.surf} strokeWidth={3} data-tip={`${r.label}, ${legend[1]}: ${r.b.toFixed(0)} days`} />
            <text className="anim-label" x={x(Math.max(r.a, r.b)) + 22} y={yy + 7} fontSize={19} fontWeight={600} fill={P.ink}>{r.a.toFixed(0)} → {r.b.toFixed(0)}</text>
          </g>
        )
      })}
      <g className="anim-fade"><g transform={`translate(${labelW}, ${h - 14})`}>
        <circle cx={0} cy={-6} r={8} fill={P.upLt} /><text x={16} y={0} fontSize={17} fill={P.mute}>{legend[0]}</text>
        <circle cx={90} cy={-6} r={8} fill={P.up} /><text x={106} y={0} fontSize={17} fill={P.mute}>{legend[1]}</text>
      </g></g>
    </Svg>
  )
}

// ================================================================== stacked 100% columns
export function Stacked({ cols, parts, w, h, label = "Stacked columns" }: {
  cols: string[]; parts: { name: string; color: string; values: number[]; ink?: string }[]; w: number; h: number; label?: string
}) {
  const padB = 40, legendW = 230, step = (w - legendW) / cols.length, bw = step * 0.62, y = lin(0, 1, h - padB, 0)
  return (
    <Svg w={w} h={h} label={label}>
      {cols.map((c, i) => {
        let acc = 0
        const x = step * i + (step - bw) / 2
        return (
          <g key={c}>
            {parts.map((p) => {
              const v = p.values[i], y0 = y(acc), y1 = y(acc + v)
              acc += v
              return (
                <g key={p.name}>
                  <rect className="anim-bar" x={x} y={y1 + 2} width={bw} height={Math.max(0, y0 - y1 - 4)} rx={5} fill={p.color} data-tip={`${c}, ${p.name}: ${(v * 100).toFixed(0)}% of sales`} />
                  {v > 0.07 && <text className="anim-label" x={x + bw / 2} y={(y0 + y1) / 2 + 7} textAnchor="middle" fontSize={18} fontWeight={600} fill={p.ink ?? P.surf}>{(v * 100).toFixed(0)}%</text>}
                </g>
              )
            })}
            <text className="anim-fade" x={x + bw / 2} y={h - 10} textAnchor="middle" fontSize={17} fill={P.mute}>{c}</text>
          </g>
        )
      })}
      <g className="anim-fade">
        {[...parts].reverse().map((p, k) => (
          <g key={p.name} transform={`translate(${w - legendW + 26}, ${24 + k * 34})`}>
            <rect width={16} height={16} rx={3} y={-13} fill={p.color} />
            <text x={26} y={0} fontSize={17} fill={P.mute}>{p.name}</text>
          </g>
        ))}
      </g>
    </Svg>
  )
}

// ================================================================== scatter
export function Scatter({ pts, w, h, x: [x0, x1], y: [y0, y1], xTicks, yTicks, xLab, yLab, fit, label = "Scatter", children }: {
  pts: { x: number; y: number; color?: string; r?: number; shape?: "up" | "down"; text?: string; tip?: string }[]
  w: number; h: number; x: [number, number]; y: [number, number]; xTicks?: { v: number; t: string }[]; yTicks?: { v: number; t: string }[]
  xLab?: string; yLab?: string; fit?: { a: number; b: number; color: string; text?: string }; label?: string; children?: ReactNode
}) {
  const padL = yTicks ? 96 : 40, padB = 54
  const X = lin(x0, x1, padL, w - 20), Y = lin(y0, y1, h - padB, 10)
  return (
    <Svg w={w} h={h} label={label}>
      {xTicks?.map((t) => <text key={t.v} className="anim-fade" x={X(t.v)} y={h - padB + 30} textAnchor="middle" fontSize={17} fill={P.mute}>{t.t}</text>)}
      {yTicks?.map((t) => <text key={t.v} className="anim-fade" x={padL - 14} y={Y(t.v) + 6} textAnchor="end" fontSize={17} fill={P.mute}>{t.t}</text>)}
      {children}
      {x0 < 0 && <line className="anim-fade" x1={X(0)} x2={X(0)} y1={Y(y0)} y2={Y(y1)} stroke={P.grid} />}
      {y0 < 0 && <line className="anim-fade" x1={X(x0)} x2={X(x1)} y1={Y(0)} y2={Y(0)} stroke={P.grid} />}
      {fit && <path className="anim-line" pathLength={1} d={`M${X(x0)},${Y(fit.a + fit.b * x0)} L${X(x1)},${Y(fit.a + fit.b * x1)}`} stroke={fit.color} strokeWidth={3} />}
      {pts.map((p, i) => (
        <g key={i}>
          {p.shape ? (
            <g transform={`translate(${X(p.x)},${Y(p.y)})`}><path className="anim-dot" d={p.shape === "up" ? "M0,-13 L12,9 L-12,9 Z" : "M0,13 L12,-9 L-12,-9 Z"} fill={p.color} stroke={P.surf} strokeWidth={2.5} data-tip={p.tip ?? p.text} /></g>
          ) : (
            <circle className="anim-dot" cx={X(p.x)} cy={Y(p.y)} r={p.r ?? 6} fill={p.color ?? P.greyLt} stroke={P.surf} strokeWidth={1.5} data-tip={p.tip} />
          )}
          {p.text && <text className="anim-label" x={X(p.x) + 20} y={Y(p.y) + 7} fontSize={18} fill={P.ink}>{p.text}</text>}
        </g>
      ))}
      {xLab && <text className="anim-fade" x={(padL + w) / 2} y={h - 4} textAnchor="middle" fontSize={17} fill={P.mute}>{xLab}</text>}
      {yLab && <g className="anim-fade"><text transform={`translate(18, ${(h - padB) / 2}) rotate(-90)`} textAnchor="middle" fontSize={17} fill={P.mute}>{yLab}</text></g>}
    </Svg>
  )
}

// ================================================================== heat grid, diverging around a pivot (the share price)
export function HeatGrid({ values, rows, cols, pivot, base, w, cell = 54, label = "Heat grid", xTitle, yTitle }: {
  values: number[][]; rows: string[]; cols: string[]; pivot: number; base: [number, number]; w: number; cell?: number; label?: string; xTitle: string; yTitle: string
}) {
  const flat = values.flat(), lo = Math.min(...flat), hi = Math.max(...flat)
  const mix = (a: string, b: string, t: number) => {
    const pa = [1, 3, 5].map((k) => parseInt(a.slice(k, k + 2), 16)), pb = [1, 3, 5].map((k) => parseInt(b.slice(k, k + 2), 16))
    return `rgb(${pa.map((v, k) => Math.round(v + (pb[k] - v) * t)).join(",")})`
  }
  const color = (v: number) => (v < pivot ? mix("#3A3631", P.down, Math.min(1, (pivot - v) / Math.max(1, pivot - lo))) : mix("#3A3631", P.up, Math.min(1, (v - pivot) / Math.max(1, hi - pivot))))
  const padL = 110, padT = 64, cw = (w - padL) / cols.length
  const h = padT + rows.length * cell
  return (
    <Svg w={w} h={h + 8} label={label}>
      <text className="anim-fade" x={padL + (w - padL) / 2} y={18} textAnchor="middle" fontSize={16} fill={P.mute}>{xTitle}</text>
      {cols.map((c, j) => <text key={c} className="anim-fade" x={padL + cw * j + cw / 2} y={padT - 14} textAnchor="middle" fontSize={16} fill={P.mute}>{c}</text>)}
      <g className="anim-fade"><text transform={`translate(16, ${padT + (rows.length * cell) / 2}) rotate(-90)`} textAnchor="middle" fontSize={16} fill={P.mute}>{yTitle}</text></g>
      {rows.map((r, i) => (
        <g key={r}>
          <text className="anim-fade" x={padL - 14} y={padT + i * cell + cell / 2 + 6} textAnchor="end" fontSize={16} fill={P.mute}>{r}</text>
          {cols.map((c, j) => {
            const v = values[i][j], isBase = i === base[0] && j === base[1]
            return (
              <g key={c}>
                <rect className="anim-dot" x={padL + cw * j + 2} y={padT + i * cell + 2} width={cw - 4} height={cell - 4} rx={6} fill={color(v)} data-tip={`WACC ${r}, ${c}: €${v.toFixed(0)}`} />
                <text className="anim-label" x={padL + cw * j + cw / 2} y={padT + i * cell + cell / 2 + 7} textAnchor="middle" fontSize={18} fontWeight={isBase ? 700 : 500} fill={P.ink}>{v.toFixed(0)}</text>
                {isBase && <rect className="anim-fade" x={padL + cw * j + 1} y={padT + i * cell + 1} width={cw - 2} height={cell - 2} rx={7} fill="none" stroke={P.gold} strokeWidth={2.5} />}
              </g>
            )
          })}
        </g>
      ))}
    </Svg>
  )
}

// ================================================================== range bars (football field)
export function Ranges({ rows, w, max, price, target, label = "Valuation ranges", rowH = 70, labelW = 380 }: {
  rows: { label: string; lo: number; hi: number; accent?: boolean }[]; w: number; max: number; price: number; target: number; label?: string; rowH?: number; labelW?: number
}) {
  const padT = 44, h = padT + rows.length * rowH + 40, x = lin(0, max, labelW, w - 60), bh = 26
  return (
    <Svg w={w} h={h} label={label}>
      {[0, 100, 200, 300].filter((t) => t <= max).map((t) => (
        <g key={t} className="anim-fade">
          <line x1={x(t)} x2={x(t)} y1={padT - 10} y2={h - 34} stroke={P.grid} />
          <text x={x(t)} y={h - 8} textAnchor="middle" fontSize={16} fill={P.faint}>€{t}</text>
        </g>
      ))}
      {rows.map((r, i) => {
        const yy = padT + i * rowH + (rowH - bh) / 2
        return (
          <g key={r.label}>
            <text className="anim-fade" x={labelW - 22} y={yy + bh / 2 + 7} textAnchor="end" fontSize={19} fill={P.ink}>{r.label}</text>
            <rect className="anim-hbar" x={x(r.lo)} y={yy} width={x(r.hi) - x(r.lo)} height={bh} rx={bh / 2} fill={r.accent ? P.accent : P.grey} data-tip={`${r.label}: €${r.lo.toFixed(0)} – €${r.hi.toFixed(0)}`} />
            <text className="anim-label" x={x(r.lo) - 10} y={yy + bh / 2 + 6} textAnchor="end" fontSize={17} fill={P.mute}>€{r.lo.toFixed(0)}</text>
            <text className="anim-label" x={x(r.hi) + 10} y={yy + bh / 2 + 6} fontSize={17} fill={P.mute}>€{r.hi.toFixed(0)}</text>
          </g>
        )
      })}
      <g className="anim-fade">
        <line x1={x(price)} x2={x(price)} y1={padT - 16} y2={h - 34} stroke={P.down} strokeWidth={2.5} strokeDasharray="8 6" />
        <text x={x(price) + 8} y={padT - 22} fontSize={18} fontWeight={600} fill={P.ink}>Price €{price.toFixed(0)}</text>
        <line x1={x(target)} x2={x(target)} y1={padT - 16} y2={h - 34} stroke={P.ink} strokeWidth={2.5} />
        <text x={x(target) - 8} y={padT - 22} textAnchor="end" fontSize={18} fontWeight={600} fill={P.ink}>Target €{target.toFixed(0)}</text>
      </g>
    </Svg>
  )
}

export function Legend({ items }: { items: { color: string; text: string; shape?: "dot" | "line" | "dash" | "up" | "down" }[] }) {
  return (
    <div className="anim-fade mt-3 flex flex-wrap gap-x-7 gap-y-2 text-[17px] text-mute">
      {items.map((it) => (
        <span key={it.text} className="inline-flex items-center gap-2">
          {it.shape === "line" ? <span className="inline-block h-[3px] w-6 rounded" style={{ background: it.color }} />
            : it.shape === "dash" ? <span className="inline-block w-6 border-t-2 border-dashed" style={{ borderColor: it.color }} />
            : it.shape === "up" ? <span style={{ color: it.color }}>▲</span>
            : it.shape === "down" ? <span style={{ color: it.color }}>▼</span>
            : <span className="inline-block h-[14px] w-[14px] rounded-[3px]" style={{ background: it.color }} />}
          {it.text}
        </span>
      ))}
    </div>
  )
}
