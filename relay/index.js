// Kering Live — public relay on Cloudflare Workers, the GitHub Pages counterpart of server/index.js.
//
// Same protocol as the Socket.IO server, over plain WebSockets: every frame is JSON [event, data].
//   GET /health                                  wake-up probe
//   GET /ws?role=presenter[&room=&key=]          opens (or resumes) a room, replies ["session", …]
//   GET /ws?role=remote&room=&key=               phone remote: needs the key, sends ["cmd", …]
//   GET /ws?role=viewer&room=                    follow mode: read-only, room code is enough
//
// Each room is a Durable Object holding its key and the last slide state. It uses the hibernation API,
// so an idle room costs nothing; rooms without a presenter are erased after 6 hours.
import { DurableObject } from "cloudflare:workers"

const VISUAL = new Set(["laser", "laserEnd", "orbit", "zoom", "scene"]) // mirrored to follow-mode viewers
const IDLE_MS = 6 * 3600 * 1000
const DENIED = 4001 // close code: do not reconnect
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
const code = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => ALPHABET[b % ALPHABET.length]).join("")

export default {
  async fetch(req, env) {
    const url = new URL(req.url)
    const cors = { "Access-Control-Allow-Origin": "*" }
    if (url.pathname === "/health") return Response.json({ ok: true }, { headers: cors })
    if (url.pathname !== "/ws") return new Response("Kering Live relay is running.", { headers: cors })
    if (req.headers.get("Upgrade") !== "websocket") return new Response("Expected a WebSocket", { status: 426 })

    // browsers always send Origin on a WebSocket handshake: only the deck's own site may connect
    const allowed = String(env.ALLOWED_ORIGINS || "").split(",").map((o) => o.trim().replace(/\/+$/, "")).filter(Boolean)
    const origin = (req.headers.get("Origin") || "").replace(/\/+$/, "")
    if (allowed.length && !allowed.includes(origin)) return new Response("Origin not allowed", { status: 403 })

    const role = url.searchParams.get("role")
    let room = (url.searchParams.get("room") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8)
    if (role === "presenter") {
      // resume the saved room if its key still matches, otherwise open a fresh one (retry on a clash)
      const key = url.searchParams.get("key") || ""
      if (room && key) {
        const res = await env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(req)
        if (res.status !== 409) return res
      }
      for (let i = 0; i < 5; i++) {
        room = code(4)
        const u = new URL(req.url)
        u.searchParams.set("room", room); u.searchParams.set("key", code(10)); u.searchParams.set("create", "1")
        const res = await env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(new Request(u, req))
        if (res.status !== 409) return res
      }
      return new Response("No free room", { status: 503 })
    }
    if ((role === "remote" || role === "viewer") && room) return env.ROOMS.get(env.ROOMS.idFromName(room)).fetch(req)
    return new Response("Bad request", { status: 400 })
  },
}

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    // keep-alive pings are answered without waking the object
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"))
  }

  async fetch(req) {
    const url = new URL(req.url)
    const role = url.searchParams.get("role")
    const room = url.searchParams.get("room")
    const key = url.searchParams.get("key") || ""
    const meta = await this.ctx.storage.get(["key", "room", "state"])
    const known = meta.get("key")

    const pair = new WebSocketPair()
    const [client, server] = Object.values(pair)
    const deny = (reason) => {
      this.ctx.acceptWebSocket(server, ["denied"])
      server.send(JSON.stringify(["denied", { reason }]))
      server.close(DENIED, "denied")
      return new Response(null, { status: 101, webSocket: client })
    }

    if (role === "presenter") {
      if (url.searchParams.get("create")) {
        if (known) return new Response("taken", { status: 409 })
        await this.ctx.storage.put({ key, room })
      } else if (!known || known !== key) {
        return new Response("stale", { status: 409 })
      }
      // one screen drives a room: a reloaded tab replaces the old one
      for (const ws of this.ctx.getWebSockets("presenter")) ws.close(1000, "replaced")
      await this.ctx.storage.deleteAlarm()
      this.ctx.acceptWebSocket(server, ["presenter"])
      server.send(JSON.stringify(["session", { room, key, remotes: this.count("remote"), presenter: true }]))
      this.presence()
      return new Response(null, { status: 101, webSocket: client })
    }

    if (role === "remote") {
      if (!known || known !== key) return deny("This QR code is no longer valid. Scan the code on the presentation screen again.")
      this.ctx.acceptWebSocket(server, ["remote"])
      server.send(JSON.stringify(["joined", { room: meta.get("room") }]))
      if (meta.get("state")) server.send(JSON.stringify(["state", meta.get("state")]))
      this.presence()
      return new Response(null, { status: 101, webSocket: client })
    }

    // viewer
    if (!known) return deny("This presentation is not running. Ask the presenter for a new link.")
    this.ctx.acceptWebSocket(server, ["viewer"])
    server.send(JSON.stringify(["joined", { room: meta.get("room") }]))
    if (meta.get("state")) server.send(JSON.stringify(["state", meta.get("state")]))
    return new Response(null, { status: 101, webSocket: client })
  }

  count(tag) { return this.ctx.getWebSockets(tag).filter((ws) => ws.readyState === WebSocket.OPEN).length }

  presence(closing) {
    const open = (tag) => this.ctx.getWebSockets(tag).filter((ws) => ws !== closing && ws.readyState === WebSocket.OPEN)
    const msg = JSON.stringify(["presence", { remotes: open("remote").length, presenter: open("presenter").length > 0 }])
    for (const ws of [...open("presenter"), ...open("remote")]) ws.send(msg)
  }

  broadcast(tags, msg) {
    for (const tag of tags) for (const ws of this.ctx.getWebSockets(tag)) {
      if (ws.readyState !== WebSocket.OPEN) continue
      try { ws.send(msg) } catch { /* closing */ }
    }
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string" || raw.length > 64 * 1024) return
    let ev, data
    try { [ev, data] = JSON.parse(raw) } catch { return }
    const tag = this.ctx.getTags(ws)[0]

    if (tag === "presenter" && ev === "state") {
      await this.ctx.storage.put("state", data)
      this.broadcast(["remote", "viewer"], JSON.stringify(["state", data]))
      return
    }
    if (tag === "remote" && ev === "cmd" && data && typeof data.type === "string") {
      const msg = JSON.stringify(["cmd", data])
      this.broadcast(["presenter"], msg)
      // slides and actions reach followers through `state`; they mirror only the laser and the 3D camera
      if (VISUAL.has(data.type)) this.broadcast(["viewer"], msg)
    }
  }

  async webSocketClose(ws, codeNum) {
    const tag = this.ctx.getTags(ws)[0]
    try { ws.close(codeNum === 1005 ? 1000 : codeNum, "bye") } catch { /* already closed */ }
    if (tag === "denied" || tag === "viewer") return
    this.presence(ws)
    if (tag === "presenter" && !this.ctx.getWebSockets("presenter").some((s) => s !== ws && s.readyState === WebSocket.OPEN)) {
      await this.ctx.storage.setAlarm(Date.now() + IDLE_MS)
    }
  }

  async webSocketError(ws) { await this.webSocketClose(ws, 1011) }

  async alarm() {
    // presenter gone for 6 hours: close what is left and forget the room
    if (this.ctx.getWebSockets("presenter").some((s) => s.readyState === WebSocket.OPEN)) return
    for (const ws of this.ctx.getWebSockets()) try { ws.close(DENIED, "room closed") } catch { /* closed */ }
    await this.ctx.storage.deleteAll()
  }
}
