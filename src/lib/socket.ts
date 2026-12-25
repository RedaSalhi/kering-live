import { io, type Socket } from "socket.io-client"

/** Public relay for the GitHub Pages build (VITE_SOCKET_URL at build time); same origin otherwise. */
export const RELAY_URL = (import.meta.env.VITE_SOCKET_URL as string | undefined)?.replace(/\/+$/, "") || ""

export function connect(auth: Record<string, unknown>): Socket {
  const opts = { auth, transports: ["websocket", "polling"], reconnectionDelayMax: 3000 }
  return RELAY_URL ? io(RELAY_URL, opts) : io(opts)
}

/** Free hosting puts the relay to sleep: ping it as soon as a page opens so it is awake by the time we connect. */
export function wakeRelay() {
  if (RELAY_URL) fetch(RELAY_URL + "/health", { mode: "cors" }).catch(() => {})
}
