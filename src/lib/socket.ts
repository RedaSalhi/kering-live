import { io } from "socket.io-client"

/**
 * Public relay for the GitHub Pages build (VITE_SOCKET_URL at build time): the Cloudflare Worker in relay/,
 * reached over plain WebSockets. Without it, the page talks Socket.IO to server/index.js on its own origin.
 */
export const RELAY_URL = (import.meta.env.VITE_SOCKET_URL as string | undefined)?.replace(/\/+$/, "") || ""

type Handler = (data: any) => void

/** The part of a Socket.IO client the deck and the remote use; both transports provide it. */
export interface Link {
  auth: Record<string, unknown>
  readonly connected: boolean
  on(event: string, fn: Handler): unknown
  emit(event: string, data?: unknown): unknown
  volatile: { emit(event: string, data?: unknown): unknown }
  io: { on(event: "reconnect", fn: () => void): unknown }
  connect(): unknown
  disconnect(): unknown
}

export function connect(auth: Record<string, unknown>): Link {
  if (RELAY_URL) return new WsLink(RELAY_URL, auth)
  return io({ auth, transports: ["websocket", "polling"], reconnectionDelayMax: 3000 }) as unknown as Link
}

/** Free hosting may sleep: ping the relay as soon as a page opens so it is awake by the time we connect. */
export function wakeRelay() {
  if (RELAY_URL) fetch(RELAY_URL + "/health", { mode: "cors" }).catch(() => {})
}

/**
 * Socket.IO-like client over a native WebSocket: frames are JSON [event, data], it reconnects by itself
 * (up to every 3 s) unless the relay closed with a 4xxx code (denied) or disconnect() was called.
 */
class WsLink implements Link {
  auth: Record<string, unknown>
  private ws: WebSocket | null = null
  private handlers = new Map<string, Set<Handler>>()
  private reconnectHandlers = new Set<() => void>()
  private stopped = false
  private attempts = 0
  private everOpen = false
  private timer = 0
  private ping = 0
  volatile = { emit: (event: string, data?: unknown) => { if ((this.ws?.bufferedAmount ?? 0) < 16_384) this.emit(event, data) } }
  io = { on: (_event: "reconnect", fn: () => void) => { this.reconnectHandlers.add(fn) } }

  constructor(private base: string, auth: Record<string, unknown>) {
    this.auth = auth
    this.open()
  }

  get connected() { return this.ws?.readyState === WebSocket.OPEN }

  on(event: string, fn: Handler) {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set())
    this.handlers.get(event)!.add(fn)
    return this
  }

  emit(event: string, data?: unknown) {
    if (this.connected) this.ws!.send(JSON.stringify([event, data]))
    return this
  }

  connect() {
    this.stopped = false
    if (!this.ws || this.ws.readyState === WebSocket.CLOSED) { clearTimeout(this.timer); this.open() }
    return this
  }

  disconnect() {
    this.stopped = true
    clearTimeout(this.timer)
    this.ws?.close(1000)
    return this
  }

  private fire(event: string, data?: unknown) { this.handlers.get(event)?.forEach((fn) => fn(data)) }

  private open() {
    const q = new URLSearchParams()
    for (const [k, v] of Object.entries(this.auth)) if (v != null && v !== "") q.set(k, String(v))
    const ws = new WebSocket(this.base.replace(/^http/, "ws") + "/ws?" + q)
    this.ws = ws
    ws.onopen = () => {
      if (this.everOpen) this.reconnectHandlers.forEach((fn) => fn())
      this.everOpen = true
      this.attempts = 0
      this.fire("connect")
      // keep the connection warm through proxies; the relay answers without waking up
      this.ping = window.setInterval(() => { if (this.connected) ws.send("ping") }, 25_000)
    }
    ws.onmessage = (e) => {
      if (e.data === "pong") return
      try { const [event, data] = JSON.parse(e.data); this.fire(event, data) } catch { /* ignore */ }
    }
    ws.onclose = (e) => {
      clearInterval(this.ping)
      if (this.ws !== ws) return
      const wasOpen = this.everOpen && this.attempts === 0
      if (wasOpen || e.code >= 4000) this.fire("disconnect", e.reason)
      if (this.stopped || e.code >= 4000) return
      this.attempts++
      this.timer = window.setTimeout(() => this.open(), Math.min(3000, 400 * this.attempts))
    }
  }
}
