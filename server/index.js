// Kering Live — presentation server.
// Serves the built app and relays real-time messages between the presenter screen and the phone remote.
//
//   npm start        production: app + sockets on PORT (default 3000)
//   npm run dev      development: this server on 3001, Vite on 5173 proxies /socket.io and /api here
//   RELAY_ONLY=1     public relay (e.g. on Render) for the GitHub Pages build: sockets only, no app.
//                    ALLOWED_ORIGINS=https://you.github.io (comma-separated) lists who may connect.
//
// Pairing: each presenter screen opens a room with a random key. The QR code carries both; a phone that
// does not know the key cannot join or send commands.
import express from "express"
import { createServer } from "node:http"
import { networkInterfaces } from "node:os"
import { randomBytes } from "node:crypto"
import { fileURLToPath } from "node:url"
import path from "node:path"
import fs from "node:fs"
import { Server } from "socket.io"

const DEV = process.argv.includes("--dev")
const RELAY = process.env.RELAY_ONLY === "1"
const PORT = Number(process.env.PORT || (DEV ? 3001 : 3000))
const ROOT = path.dirname(fileURLToPath(import.meta.url))
const DIST = path.resolve(ROOT, "..", "dist")
const ORIGINS = (process.env.ALLOWED_ORIGINS || "").split(",").map((o) => o.trim().replace(/\/+$/, "")).filter(Boolean)
// dev: anyone (Vite proxy); relay: the listed origins (all if none listed); local production: same origin only
const cors = DEV ? { origin: true } : RELAY ? { origin: ORIGINS.length ? ORIGINS : true } : undefined

const app = express()
const http = createServer(app)
const io = new Server(http, {
  cors, pingInterval: 10000, pingTimeout: 8000, maxHttpBufferSize: 64 * 1024,
  // CORS does not cover WebSocket upgrades: check the Origin header ourselves on the public relay
  allowRequest: (req, cb) => cb(null, !RELAY || !ORIGINS.length || ORIGINS.includes(String(req.headers.origin || "").replace(/\/+$/, ""))),
})

// wake-up / health probe (Render free instances sleep; the deck pings this on load)
app.get("/health", (_req, res) => { res.set("Access-Control-Allow-Origin", "*"); res.json({ ok: true, rooms: rooms.size }) })

/** LAN IPv4 addresses, best first (Wi-Fi/Ethernet private ranges before anything else). */
function lanAddresses() {
  const out = []
  for (const [name, list] of Object.entries(networkInterfaces())) {
    for (const a of list || []) {
      if (a.family !== "IPv4" || a.internal) continue
      const score = /^192\.168\./.test(a.address) ? 0 : /^10\./.test(a.address) ? 1 : /^172\.(1[6-9]|2\d|3[01])\./.test(a.address) ? 2 : 3
      out.push({ name, address: a.address, score })
    }
  }
  return out.sort((x, y) => x.score - y.score).map((a) => a.address)
}

app.get("/api/info", (_req, res) => {
  res.json({ addresses: lanAddresses(), port: PORT, dev: DEV })
})

// ------------------------------------------------------------------ rooms
/** room id -> { key, presenter: socket id | null, state: last slide state, remotes: Set<socket id>, seen: ms } */
const rooms = new Map()
// a public relay must not keep rooms forever: drop those without a presenter for 6 hours
setInterval(() => {
  const now = Date.now()
  for (const [k, r] of rooms) if (!r.presenter && now - r.seen > 6 * 3600 * 1000) rooms.delete(k)
}, 15 * 60 * 1000).unref()
const VISUAL = new Set(["laser", "laserEnd", "orbit", "zoom", "scene"]) // mirrored to follow-mode viewers
const id = (n) => randomBytes(n).toString("base64url").replace(/[-_]/g, "").slice(0, n).toUpperCase()

function roomInfo(room) {
  const r = rooms.get(room)
  return r ? { remotes: r.remotes.size, presenter: Boolean(r.presenter) } : { remotes: 0, presenter: false }
}

io.on("connection", (socket) => {
  const { role } = socket.handshake.auth || {}

  if (role === "presenter") {
    // A presenter may resume its room after a reload (same room + key kept in sessionStorage).
    let { room, key } = socket.handshake.auth
    const existing = room && rooms.get(room)
    if (!existing || existing.key !== key) {
      room = id(4)
      while (rooms.has(room)) room = id(4)
      key = id(10)
      rooms.set(room, { key, presenter: null, state: null, remotes: new Set(), seen: Date.now() })
    }
    const r = rooms.get(room)
    r.presenter = socket.id
    socket.data = { role, room }
    socket.join(room)
    socket.emit("session", { room, key, ...roomInfo(room) })
    io.to(room).emit("presence", roomInfo(room))

    socket.on("state", (state) => {
      r.state = state
      r.seen = Date.now()
      socket.to(room).to(room + ":view").emit("state", state)
    })
    socket.on("disconnect", () => {
      if (r.presenter === socket.id) r.presenter = null
      r.seen = Date.now()
      io.to(room).emit("presence", roomInfo(room))
    })
    return
  }

  if (role === "remote") {
    const { room, key } = socket.handshake.auth
    const r = room && rooms.get(String(room).toUpperCase())
    if (!r || r.key !== key) {
      socket.emit("denied", { reason: "This QR code is no longer valid. Scan the code on the presentation screen again." })
      socket.disconnect(true)
      return
    }
    const roomId = String(room).toUpperCase()
    r.remotes.add(socket.id)
    socket.data = { role, room: roomId }
    socket.join(roomId)
    socket.emit("joined", { room: roomId })
    if (r.state) socket.emit("state", r.state)
    io.to(roomId).emit("presence", roomInfo(roomId))

    // Commands go to the presenter only. Laser and orbit moves are high-frequency: volatile, so a slow
    // network drops stale points instead of queueing them.
    socket.on("cmd", (cmd) => {
      if (!r.presenter || !cmd || typeof cmd.type !== "string") return
      const target = io.to(r.presenter)
      const hot = cmd.type === "laser" || cmd.type === "orbit"
      if (hot) target.volatile.emit("cmd", cmd)
      else target.emit("cmd", cmd)
      // follow-mode viewers mirror the laser and the 3D camera; slides and actions reach them through `state`
      if (VISUAL.has(cmd.type)) (hot ? io.to(roomId + ":view").volatile : io.to(roomId + ":view")).emit("cmd", cmd)
    })
    socket.on("disconnect", () => {
      r.remotes.delete(socket.id)
      io.to(roomId).emit("presence", roomInfo(roomId))
    })
    return
  }

  if (role === "viewer") {
    // Follow mode: a teammate's own copy of the deck, in sync with the presenter. Read-only, so the
    // room code is enough (the key, which allows control, is never needed).
    const roomId = String(socket.handshake.auth.room || "").toUpperCase()
    const r = rooms.get(roomId)
    if (!r) {
      socket.emit("denied", { reason: "This presentation is not running. Ask the presenter for a new link." })
      socket.disconnect(true)
      return
    }
    socket.join(roomId + ":view")
    socket.emit("joined", { room: roomId })
    if (r.state) socket.emit("state", r.state)
    return
  }

  socket.disconnect(true)
})

// ------------------------------------------------------------------ static app (production)
if (RELAY) {
  app.get("/", (_req, res) => res.type("text").send("Kering Live relay is running."))
} else if (!DEV) {
  if (!fs.existsSync(DIST)) {
    console.error("No build found. Run `npm run build` first (or `npm run present`).")
    process.exit(1)
  }
  app.use(express.static(DIST, { index: false, maxAge: "1h" }))
  app.get(/^\/(?!socket\.io|api).*/, (_req, res) => res.sendFile(path.join(DIST, "index.html")))
}

http.listen(PORT, "0.0.0.0", () => {
  const lan = lanAddresses()[0]
  const ui = DEV ? 5173 : PORT
  if (RELAY) { console.log(`Kering Live relay on :${PORT}, origins: ${ORIGINS.join(", ") || "any"}`); return }
  console.log(`\n  Kering Live ${DEV ? "(dev sockets)" : ""}`)
  console.log(`  Presentation  http://localhost:${ui}`)
  if (lan) console.log(`  On your Wi-Fi http://${lan}:${ui}   (the phone must be on the same network)`)
  console.log("")
})
