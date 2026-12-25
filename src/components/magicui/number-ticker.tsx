// Magic UI component (https://magicui.design, MIT), fetched from the official registry; trigger adapted for slides.
import { useEffect, useRef, type ComponentPropsWithoutRef } from "react"
import { useMotionValue, useSpring } from "motion/react"

import { cn } from "@/lib/utils"

interface NumberTickerProps extends ComponentPropsWithoutRef<"span"> {
  /** The value to count to. */
  value: number
  /** The value to start counting from. */
  startValue?: number
  /** The direction to count in. */
  direction?: "up" | "down"
  /** The delay before counting. */
  delay?: number
  /** The number of decimal places to show. */
  decimalPlaces?: number
  /** Kering Live: count when the slide is shown, reset when it leaves (replaces useInView). */
  active?: boolean
  /** Kering Live: prefix and suffix around the number (e.g. "€", "%"). */
  prefix?: string
  suffix?: string
}

function formatNumber(value: number, decimalPlaces: number) {
  return Intl.NumberFormat("en-GB", {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  }).format(Number(value.toFixed(decimalPlaces)))
}

export function NumberTicker({
  value,
  startValue = 0,
  direction = "up",
  delay = 0,
  className,
  decimalPlaces = 0,
  active = true,
  prefix = "",
  suffix = "",
  ...props
}: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const initialValue = direction === "down" ? value : startValue
  const motionValue = useMotionValue(initialValue)
  // Kering Live: near-critical damping so the figure lands on its exact value in ~1.3 s (60/100 crawled for 4 s+)
  const springValue = useSpring(motionValue, {
    damping: 24,
    stiffness: 120,
    restDelta: 0.0005,
  })
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const show = (v: number) => {
    const s = formatNumber(Math.abs(v), decimalPlaces)
    return (v < 0 ? "−" : "") + prefix + s + suffix
  }

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null

    const end = direction === "down" ? startValue : value
    if (reduced) {
      motionValue.jump(end); springValue.jump(end)
      if (ref.current) ref.current.textContent = show(end)
    } else if (active) {
      timer = setTimeout(() => motionValue.set(end), delay * 1000)
    } else {
      motionValue.jump(initialValue); springValue.jump(initialValue)
      if (ref.current) ref.current.textContent = show(initialValue)
    }

    return () => {
      if (timer !== null) {
        clearTimeout(timer)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [motionValue, active, delay, value, direction, startValue])

  useEffect(
    () =>
      springValue.on("change", (latest) => {
        if (ref.current) {
          ref.current.textContent = show(latest)
        }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [springValue, decimalPlaces, prefix, suffix]
  )

  return (
    <span
      ref={ref}
      className={cn(
        "inline-block tabular-nums",
        className
      )}
      {...props}
    >
      {show(reduced ? (direction === "down" ? startValue : value) : initialValue)}
    </span>
  )
}
