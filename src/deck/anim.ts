// Slide entrances with GSAP. Every slide root runs one timeline over the marks it contains, by class:
//   .anim-rise   headline lines, masked, rise into place
//   .anim-fade   kickers, captions, tables
//   .anim-bar    vertical bars grow from their baseline (data-origin overrides, e.g. "50% 0%" for negatives)
//   .anim-hbar   horizontal bars grow from the left
//   .anim-line   SVG paths with pathLength="1" draw themselves
//   .anim-dot    markers pop in
//   .anim-label  data labels fade in last
// While a slide is not shown its marks rest in their start state, so nothing flashes when Reveal fades it in.
import { useLayoutEffect, type RefObject } from "react"
import gsap from "gsap"
import { prefersReducedMotion } from "@/lib/utils"

const EASE = "power3.out"

function from(el: HTMLElement | SVGElement) {
  const q = <T extends Element>(s: string) => Array.from(el.querySelectorAll<T>(s))
  return {
    rise: q(".anim-rise"), fade: q(".anim-fade"), bars: q<SVGElement>(".anim-bar"), hbars: q<SVGElement>(".anim-hbar"),
    lines: q<SVGPathElement>(".anim-line"), dots: q(".anim-dot"), labels: q(".anim-label"),
  }
}

const origin = (dflt: string) => (_: number, t: Element) => (t as HTMLElement).dataset?.origin ?? dflt

type Targets = Element[]
const set = (t: Targets, v: gsap.TweenVars) => { if (t.length) gsap.set(t, v) }

function setStart(m: ReturnType<typeof from>) {
  set(m.rise, { yPercent: 110 })
  set(m.fade, { autoAlpha: 0, y: 18 })
  set(m.bars, { scaleY: 0, transformOrigin: origin("50% 100%") })
  set(m.hbars, { scaleX: 0, transformOrigin: origin("0% 50%") })
  set(m.lines, { strokeDasharray: 1, strokeDashoffset: 1 })
  set(m.dots, { scale: 0, transformOrigin: "50% 50%" })
  set(m.labels, { autoAlpha: 0, y: 8 })
}

export function playEntrance(root: HTMLElement) {
  const m = from(root)
  setStart(m)
  const tl = gsap.timeline({ defaults: { ease: EASE } })
  const to = (t: Targets, v: gsap.TweenVars, at: number) => { if (t.length) tl.to(t, v, at) }
  to(m.rise, { yPercent: 0, duration: 1.05, stagger: 0.08, ease: "expo.out" }, 0.05)
  to(m.fade, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.06 }, 0.25)
  to(m.bars, { scaleY: 1, duration: 0.9, stagger: 0.045, ease: "expo.out" }, 0.35)
  to(m.hbars, { scaleX: 1, duration: 0.9, stagger: 0.05, ease: "expo.out" }, 0.35)
  to(m.lines, { strokeDashoffset: 0, duration: 1.4, stagger: 0.15, ease: "power2.inOut" }, 0.4)
  to(m.dots, { scale: 1, duration: 0.45, stagger: 0.03, ease: "back.out(2.2)" }, 0.85)
  to(m.labels, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.018 }, 0.8)
  return tl
}

/** Run the entrance when `active` turns on (and again when `replay` changes); rest in the start state otherwise. */
export function useEntrance(ref: RefObject<HTMLElement | null>, active: boolean, replay = 0) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || prefersReducedMotion()) return
    const ctx = gsap.context(() => {
      if (active) playEntrance(el)
      else setStart(from(el))
    }, el)
    return () => ctx.revert()
  }, [ref, active, replay])
}
