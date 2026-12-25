import { lazy, Suspense } from "react"
import { createRoot } from "react-dom/client"
import "./styles.css"

// Two entry points in one app: the presenter deck (Three.js, Reveal) and the light phone remote.
const Deck = lazy(() => import("./deck/Deck").then((m) => ({ default: m.Deck })))
const Remote = lazy(() => import("./remote/Remote").then((m) => ({ default: m.Remote })))

// Routes work on a static host (GitHub Pages has no server-side routing): ?remote&room=…&key=… and ?follow=ROOM.
// /remote is kept for the local server.
const q = new URLSearchParams(location.search)
const isRemote = q.has("remote") || location.pathname.replace(/\/+$/, "").endsWith("/remote")
const follow = q.get("follow")?.toUpperCase() || null
document.documentElement.classList.toggle("is-remote", isRemote)

createRoot(document.getElementById("root")!).render(
  <Suspense fallback={<div className="h-full bg-noir" />}>{isRemote ? <Remote /> : <Deck follow={follow} />}</Suspense>,
)
