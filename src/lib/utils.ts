import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

/** Magic UI's class helper. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** URL of a file in public/, under the deploy base (e.g. /kering-live/ on GitHub Pages). */
export const asset = (p: string) => import.meta.env.BASE_URL + p.replace(/^\//, "")
