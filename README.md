# Kering Live: interactive presentation with a phone remote

The same 20 slides as `slides/kering_presentation.tex`, played in the browser. Every number is read from
`src/data/kering.json`, which `model/build.py` (via `model/export_web.py`) writes from the Python model: rebuild the model
and the web deck follows.

## Present

```bash
cd web
npm install          # once
npm run present      # builds, then serves http://localhost:3000 (and your Wi-Fi address)
```

1. Open `http://localhost:3000` on the laptop. Press **F** for full screen and click once (browsers only allow sound after a gesture).
2. Press **Q** and scan the QR code with the phone. The phone must be on the **same Wi-Fi** as the laptop.
3. Present from the phone.

For development: `npm run dev` (Vite on port 5173, socket server on 3001, hot reload).

## Present online (everyone at home, on a video call)

Live at **https://redasalhi.github.io/kering-live/**. The deck is on GitHub Pages; a small WebSocket relay runs on
Cloudflare Workers (free, `relay/`). Nobody needs to be on the same network.

1. One person opens the deck, shares the screen on Zoom or Teams, presses **Q**.
2. The pairing panel gives two links to paste in the call's chat:
   - **Control** (`?remote&room=…&key=…`): the phone or laptop remote. Each speaker drives their own slides.
   - **Watch** (`?follow=ROOM`): the deck itself, kept in sync (slide, actions, laser, 3D camera), in full quality at home.
3. Reloading the presenter tab keeps the same room, so the links already shared keep working.

### Setup (done once)

1. This folder is the repository root (`RedaSalhi/kering-live`). **Settings > Pages > Source: GitHub Actions.**
2. Relay: `cd relay && npx wrangler deploy` (Cloudflare account, `npx wrangler login` first). `ALLOWED_ORIGINS` in
   `relay/wrangler.jsonc` lists the sites allowed to connect. It prints the URL, e.g. `https://kering-live-relay.<you>.workers.dev`.
3. Repository variable `SOCKET_URL` = that URL (**Settings > Secrets and variables > Actions > Variables**). Every push to
   `main` rebuilds and redeploys the deck.

Test the public setup locally: `cd relay && npx wrangler dev --port 8787 --var ALLOWED_ORIGINS:http://localhost:4180`, then
`VITE_BASE=/kering-live/ VITE_SOCKET_URL=http://localhost:8787 npm run build` and `VITE_BASE=/kering-live/ npx vite preview --port 4180`.

The relay speaks the same protocol as `server/index.js` (JSON `[event, data]` frames over plain WebSockets; one Durable
Object per room, which hibernates when idle and is erased six hours after the presenter leaves). Locally, `npm start` still
uses Socket.IO on the laptop.

## Laptop keys

| Key | Action |
|---|---|
| → / Space, ← | Next, previous |
| T | The slide's action (assemble the logo, stamp the verdict, isolate Gucci, run the 10,000 simulations…) |
| R | Replay the slide's animation |
| Q | Pairing QR code |
| S | Sound effects on / off |
| B | Blackout |
| F, or double-click | Full screen (also from the phone: FX > Laptop full screen) |
| Mouse drag, wheel | Orbit and zoom the 3D scenes (slides 14, 15, 17) |

## Phone remote

- **Prev / Next**, and a grid to jump to any slide (tap the slide card).
- **Notes**: the video script for the slide, with the live numbers; the text size is adjustable. A 10-minute clock (tap to start or reset).
- **Laser**: the dashed frame is the screen (the margin around it reaches the edges). Red dot or spotlight; it glides between points and disappears within about a second if the phone locks or loses the connection.
- **3D**: drag to orbit, pinch to zoom, auto-rotate, reset, burst. It opens by itself on 3D slides.
- **FX**: sound effects, auto sounds on/off, blackout, replay.
- **Slide action** button (gold) when the slide has one.

## How it is built

| Piece | Tool | Where |
|---|---|---|
| Slides, navigation, scaling 1920×1080 | Reveal.js inside React | `src/deck/Deck.tsx`, `src/deck/slides/` |
| One 3D stage behind every slide: 10,000 particles (one per Monte Carlo run) forming the KERING logo, the Monte Carlo histogram, the conclusion rings; the 81 DCFs of the WACC × growth table as a 3D terrain | Three.js (bloom post-processing) | `src/stage/Stage.ts` |
| Slide entrances (masked headlines, bars growing, lines drawing) | GSAP | `src/deck/anim.ts` |
| Interface transitions (phone tabs, QR panel, verdict stamp) | Motion | `src/remote/Remote.tsx`, `src/deck/overlays.tsx` |
| Number tickers, border beam, shine border, logo marquee, blur fade | Magic UI (official registry, adapted to slides) | `src/components/magicui/` |
| Phone ↔ laptop | Socket.IO rooms: each presenter tab gets a room and a secret key, carried by the QR code | `server/index.js` |
| Sounds | Synthesised with Web Audio (no audio files) | `src/lib/sound.ts` |

Reduced-motion is respected: entrances, morphs and counters jump to their final state.

## Limits

- Local mode (`npm run present`): the phone and the laptop must be on the same network. Online mode removes this limit.
- Online mode: anyone with the **Control** link can drive the slides, so share it only in the call.
- Browsers do not let a page go full screen or play sound by itself. From the phone, leaving full screen is immediate; entering it shows a prompt on the laptop and the next click there does it. Followers get the same invitation when they join.
- The laser uses a touch pad on the phone, not the phone's gyroscope (that would need HTTPS on the local network).
- Built for a laptop or projector in landscape. On a 16:10 screen the 16:9 slides get thin black bands.
