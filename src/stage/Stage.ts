// One Three.js stage behind every slide. 10,000 particles, one per Monte Carlo run of the DCF, take a different
// shape per slide: the KERING wordmark on the cover, ambient dust, the 3D histogram of the 10,000 simulated
// values, a slow golden ring on the conclusion. The sensitivity slide adds a 3D relief of the WACC x growth grid
// with a plane at the share price.
import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js"
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js"
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js"
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js"
import type { SceneMode } from "@/lib/protocol"
import { D } from "@/lib/data"
import { asset } from "@/lib/utils"

export const N = D.monteCarlo.values.length // 10,000: one particle per simulation run

const C = {
  gold: new THREE.Color("#D2A55A"),
  goldDeep: new THREE.Color("#C08A3A"),
  ivory: new THREE.Color("#F4F0E8"),
  ash: new THREE.Color("#6E675E"),
  blue: new THREE.Color("#4C86BE"),
  red: new THREE.Color("#C2574C"),
  mist: new THREE.Color("#ECE8E1"),
}

// shift: horizontal screen offset of the scene, as a fraction of the width (negative = left), applied with
// camera.setViewOffset so the 3D content sits beside the slide's text without changing the perspective.
interface Preset { cam: THREE.Vector3; target: THREE.Vector3; shift: number; opacity: number; size: number; drift: number }
const PRESETS: Record<SceneMode, Preset> = {
  wordmark: { cam: new THREE.Vector3(0, 0.2, 12.5), target: new THREE.Vector3(0, 0.2, 0), shift: 0, opacity: 1, size: 1.0, drift: 0.02 },
  ambient: { cam: new THREE.Vector3(0, 0, 14), target: new THREE.Vector3(0, 0, 0), shift: 0, opacity: 0.42, size: 0.9, drift: 1 },
  montecarlo: { cam: new THREE.Vector3(0, 5.4, 20.5), target: new THREE.Vector3(0, 3.7, 0), shift: -0.235, opacity: 0.78, size: 0.74, drift: 0 },
  terrain: { cam: new THREE.Vector3(12.2, 10.6, 15.8), target: new THREE.Vector3(0, 1.3, 0), shift: -0.245, opacity: 0.16, size: 0.8, drift: 1 },
  rings: { cam: new THREE.Vector3(0, 4.6, 14.5), target: new THREE.Vector3(0, -0.3, 0), shift: 0.3, opacity: 0.85, size: 0.85, drift: 0.2 },
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const rand = (a: number, b: number) => a + Math.random() * (b - a)

export interface Anchor { el: HTMLElement; pos: THREE.Vector3; mode: SceneMode }

export class Stage {
  readonly renderer: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 200)
  private composer: EffectComposer
  bloom: UnrealBloomPass
  private points: THREE.Points
  private pGroup = new THREE.Group()
  private terrain = new THREE.Group()
  private mcGuides = new THREE.Group()
  private geo = new THREE.BufferGeometry()
  private mat: THREE.ShaderMaterial
  private pos = new Float32Array(N * 3)
  private col = new Float32Array(N * 3)
  private from = new Float32Array(N * 3)
  private to = new Float32Array(N * 3)
  private cFrom = new Float32Array(N * 3)
  private cTo = new Float32Array(N * 3)
  private delay = new Float32Array(N)
  private seed = new Float32Array(N)
  private targets: Partial<Record<SceneMode, { p: Float32Array; c: Float32Array }>> = {}
  private mode: SceneMode = "ambient"
  private t = 1 // morph progress
  private dur = 1.8
  private timer = new THREE.Timer()
  private raf = 0
  private orbit = { theta: 0, phi: 0, zoom: 1, auto: false }
  private camPos = new THREE.Vector3(0, 0, 14)
  private camTarget = new THREE.Vector3()
  private opacity = 0.42
  private size = 0.9
  private drift = 1
  private shift = 0
  private burst = 0
  private terrainShow = 0
  private mcGuideShow = 0
  private anchors: Anchor[] = []
  private reduced: boolean
  private running = true
  onProgress: ((mode: SceneMode, t: number) => void) | null = null

  constructor(private canvas: HTMLCanvasElement) {
    this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    // The composer's clear skips the sRGB->linear step the materials get, so the clear colour is given already
    // linear-small: measured on screen it lands on the page's #0A0908.
    this.renderer.setClearColor(new THREE.Color().setRGB(0.0009, 0.0008, 0.0007, THREE.LinearSRGBColorSpace))
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.scene.fog = new THREE.FogExp2("#0A0908", 0.028)

    // ---------------------------------------------------------------- particles
    for (let i = 0; i < N; i++) this.seed[i] = Math.random()
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3))
    this.geo.setAttribute("color", new THREE.BufferAttribute(this.col, 3))
    this.geo.setAttribute("aSeed", new THREE.BufferAttribute(this.seed, 1))
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uOpacity: { value: 0.4 }, uSize: { value: 0.9 }, uPixel: { value: this.renderer.getPixelRatio() }, uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute float aSeed; uniform float uSize; uniform float uPixel; uniform float uTime;
        varying vec3 vColor; varying float vTw;
        void main() {
          vColor = color;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float s = uSize * (0.65 + aSeed * 0.7);
          gl_PointSize = s * uPixel * 60.0 / -mv.z;
          vTw = 0.75 + 0.25 * sin(uTime * (0.6 + aSeed * 1.8) + aSeed * 40.0);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uOpacity; varying vec3 vColor; varying float vTw;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(vColor, a * uOpacity * vTw);
        }`,
      vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    })
    this.points = new THREE.Points(this.geo, this.mat)
    this.points.frustumCulled = false
    this.pGroup.add(this.points)
    this.scene.add(this.pGroup)

    this.buildAmbient(); this.buildMonteCarlo(); this.buildRings()
    this.targets.terrain = this.targets.ambient
    this.targets.wordmark = this.targets.ambient // replaced once the logo image has loaded
    void this.buildWordmark()
    const a = this.targets.ambient!
    this.pos.set(a.p); this.col.set(a.c); this.from.set(a.p); this.to.set(a.p); this.cFrom.set(a.c); this.cTo.set(a.c)

    this.buildTerrain(); this.buildMcGuides()

    // ---------------------------------------------------------------- post
    this.composer = new EffectComposer(this.renderer)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloom = new UnrealBloomPass(new THREE.Vector2(512, 288), 0.6, 0.5, 0.42)
    this.composer.addPass(this.bloom)
    this.composer.addPass(new OutputPass())

    this.camera.position.copy(this.camPos)
    this.resize()
    window.addEventListener("resize", this.resize)
    document.addEventListener("visibilitychange", this.onVis)
    this.loop()
  }

  // ================================================================ targets
  private buildAmbient() {
    const p = new Float32Array(N * 3), c = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      // a wide, shallow field of dust, denser towards the centre
      const r = Math.pow(Math.random(), 0.6) * 15
      const a = Math.random() * Math.PI * 2
      p[i * 3] = Math.cos(a) * r * 1.5
      p[i * 3 + 1] = (Math.random() - 0.5) * 11
      p[i * 3 + 2] = Math.sin(a) * r * 0.7 - 4
      const k = Math.random()
      const col = k < 0.12 ? C.gold : k < 0.2 ? C.goldDeep : C.ash
      c.set([col.r, col.g, col.b], i * 3)
    }
    this.targets.ambient = { p, c }
  }

  private async buildWordmark() {
    const img = new Image()
    img.src = asset("kering_ivory.png")
    await img.decode().catch(() => null)
    if (!img.width) return
    const W = 520, H = Math.round((W * img.height) / img.width)
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H
    const g = cv.getContext("2d")!; g.drawImage(img, 0, 0, W, H)
    const data = g.getImageData(0, 0, W, H).data
    const pts: number[] = []
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (data[(y * W + x) * 4 + 3] > 140) pts.push(x, y)
    const n = pts.length / 2
    if (!n) return
    const width = 9.2, scale = width / W
    const p = new Float32Array(N * 3), c = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      const k = Math.floor(Math.random() * n)
      p[i * 3] = (pts[k * 2] - W / 2) * scale + rand(-0.012, 0.012)
      p[i * 3 + 1] = -(pts[k * 2 + 1] - H / 2) * scale + 1.15 + rand(-0.012, 0.012)
      p[i * 3 + 2] = rand(-0.08, 0.08)
      const col = Math.random() < 0.82 ? C.ivory : C.gold
      c.set([col.r, col.g, col.b], i * 3)
    }
    this.targets.wordmark = { p, c }
    if (this.mode === "wordmark") this.setMode("wordmark", true)
  }

  /** x coordinate (scene units) of a value per share on the Monte Carlo axis. */
  mcX(v: number) { return ((v - 20) / 240) * 13 - 6.5 }

  private buildMonteCarlo() {
    const vals = D.monteCarlo.values, price = D.valuation.price
    const binW = 7, lo = 20, nb = Math.ceil(240 / binW)
    const counts = new Array(nb).fill(0)
    const p = new Float32Array(N * 3), c = new Float32Array(N * 3)
    const cols = 4, depth = 5, per = cols * depth
    const binUnits = (binW / 240) * 13
    let max = 0
    const bins = vals.map((v) => Math.min(nb - 1, Math.max(0, Math.floor((v - lo) / binW))))
    bins.forEach((b) => { counts[b]++; max = Math.max(max, counts[b]) })
    const layerH = 4.6 / Math.ceil(max / per)
    const fill = new Array(nb).fill(0)
    vals.forEach((v, i) => {
      const b = bins[i], k = fill[b]++
      const layer = Math.floor(k / per), cell = k % per
      const cx = cell % cols, cz = Math.floor(cell / cols)
      const x0 = this.mcX(lo + b * binW)
      p[i * 3] = x0 + ((cx + 0.5) / cols) * binUnits * 0.86 + rand(-0.01, 0.01)
      p[i * 3 + 1] = layer * layerH + rand(0, layerH * 0.6)
      p[i * 3 + 2] = ((cz + 0.5) / depth - 0.5) * 1.6
      const col = v >= price ? C.gold : C.mist.clone().lerp(C.ash, 0.45)
      c.set([col.r, col.g, col.b], i * 3)
    })
    this.targets.montecarlo = { p, c }
  }

  private buildRings() {
    const p = new Float32Array(N * 3), c = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) {
      const ring = Math.random() < 0.7 ? 0 : 1
      const R = ring === 0 ? 4.2 : 2.6
      const a = Math.random() * Math.PI * 2
      const spread = (Math.random() - 0.5) * (ring === 0 ? 0.9 : 0.5)
      p[i * 3] = Math.cos(a) * (R + spread)
      p[i * 3 + 1] = (Math.random() - 0.5) * 0.25
      p[i * 3 + 2] = Math.sin(a) * (R + spread)
      const col = Math.random() < 0.6 ? C.gold : C.ivory
      c.set([col.r, col.g, col.b], i * 3)
    }
    this.targets.rings = { p, c }
  }

  private buildTerrain() {
    const s = D.sensitivity.waccG, price = D.valuation.price
    const rows = s.values.length, cols = s.values[0].length, gap = 0.78
    const scaleH = 2.6 / price
    const geo = new RoundedBoxGeometry(0.62, 1, 0.62, 3, 0.07)
    geo.translate(0, 0.5, 0)
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.38, metalness: 0.25 })
    const mesh = new THREE.InstancedMesh(geo, mat, rows * cols)
    const m4 = new THREE.Matrix4(), col = new THREE.Color()
    const lo = Math.min(...s.values.flat()), hi = Math.max(...s.values.flat())
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const v = s.values[i][j], h = Math.max(0.05, v * scaleH)
      m4.compose(new THREE.Vector3((j - (cols - 1) / 2) * gap, 0, (i - (rows - 1) / 2) * gap), new THREE.Quaternion(), new THREE.Vector3(1, h, 1))
      mesh.setMatrixAt(i * cols + j, m4)
      // diverging around the share price: red below, neutral at the price, blue above
      if (v < price) col.copy(C.mist).lerp(C.red, Math.min(1, (price - v) / (price - lo)) * 0.95 + 0.05)
      else col.copy(C.mist).lerp(C.blue, Math.min(1, (v - price) / Math.max(1, hi - price)) * 0.95 + 0.05)
      mesh.setColorAt(i * cols + j, col)
    }
    this.terrain.add(mesh)
    // base case outline (WACC 8.45%, g 2%)
    const bi = (rows - 1) / 2, bj = (cols - 1) / 2, bh = s.values[bi][bj] * scaleH
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.72, bh + 0.02, 0.72)),
      new THREE.LineBasicMaterial({ color: C.gold }))
    edges.position.set(0, bh / 2, 0)
    this.terrain.add(edges)
    // translucent plane at the share price
    const size = cols * gap + 0.6
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ color: C.ivory, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }))
    plane.rotation.x = -Math.PI / 2; plane.position.y = price * scaleH
    const rim = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-size / 2, 0, -size / 2), new THREE.Vector3(size / 2, 0, -size / 2),
      new THREE.Vector3(size / 2, 0, size / 2), new THREE.Vector3(-size / 2, 0, size / 2)]),
      new THREE.LineBasicMaterial({ color: C.red, transparent: true, opacity: 0.9 }))
    rim.position.y = price * scaleH
    this.terrain.add(plane, rim)
    // floor grid
    const grid = new THREE.GridHelper(size, cols, 0x2b2926, 0x2b2926)
    ;(grid.material as THREE.Material).transparent = true
    ;(grid.material as THREE.Material).opacity = 0.6
    this.terrain.add(grid)
    this.scene.add(new THREE.HemisphereLight(0xfff4e0, 0x141210, 0.75))
    const key = new THREE.DirectionalLight(0xffffff, 1.35); key.position.set(6, 10, 4)
    this.scene.add(key)
    this.terrain.visible = false
    this.scene.add(this.terrain)
  }

  terrainPoint(i: number, j: number, top = true) {
    const s = D.sensitivity.waccG, rows = s.values.length, cols = s.values[0].length, gap = 0.78
    const h = top ? s.values[i][j] * (2.6 / D.valuation.price) : 0
    return new THREE.Vector3((j - (cols - 1) / 2) * gap, h + 0.15, (i - (rows - 1) / 2) * gap)
  }
  pricePlaneY() { return 2.6 }

  private buildMcGuides() {
    const mk = (v: number, color: THREE.Color, opacity: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 5.6),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }))
      m.position.set(this.mcX(v), 2.8, 0)
      return m
    }
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(this.mcX(260) - this.mcX(D.valuation.price), 5.6),
      new THREE.MeshBasicMaterial({ color: C.gold, transparent: true, opacity: 0.018, depthWrite: false }))
    wall.position.set((this.mcX(260) + this.mcX(D.valuation.price)) / 2, 2.8, -0.9)
    const base = new THREE.Mesh(new THREE.PlaneGeometry(13.4, 0.012), new THREE.MeshBasicMaterial({ color: C.ash }))
    base.position.set(0, -0.02, 0.85)
    this.mcGuides.add(mk(D.valuation.price, C.red, 0.95), mk(D.valuation.target, C.ivory, 0.4), wall, base)
    this.mcGuides.visible = false
    this.pGroup.add(this.mcGuides)
  }

  // ================================================================ control
  getMode() { return this.mode }

  /** Morph the particles to a slide's shape. `replay` restarts the entrance from a scattered state. */
  setMode(mode: SceneMode, replay = false) {
    const same = mode === this.mode
    if (same && !replay) return
    this.mode = mode
    this.from.set(this.pos); this.cFrom.set(this.col)
    const tg = this.targets[mode] ?? this.targets.ambient!
    this.to.set(tg.p); this.cTo.set(tg.c)
    if (mode === "montecarlo") {
      // runs fall in simulation order: the histogram builds up as the 10,000 DCFs "run"
      for (let i = 0; i < N; i++) {
        this.delay[i] = i / N
        if (replay || !same) {
          this.from[i * 3] = this.to[i * 3] + rand(-0.6, 0.6)
          this.from[i * 3 + 1] = rand(7, 10)
          this.from[i * 3 + 2] = rand(-1.5, 1.5)
        }
      }
      this.dur = 3.6
    } else if (mode === "wordmark") {
      for (let i = 0; i < N; i++) {
        this.delay[i] = Math.random()
        if (replay) {
          const r = rand(6, 16), a = Math.random() * Math.PI * 2
          this.from[i * 3] = Math.cos(a) * r; this.from[i * 3 + 1] = rand(-7, 7); this.from[i * 3 + 2] = Math.sin(a) * r - 4
        }
      }
      this.dur = 2.6
    } else {
      for (let i = 0; i < N; i++) this.delay[i] = Math.random()
      this.dur = 1.9
    }
    this.t = this.reduced ? 1 : 0
    if (this.reduced) { this.pos.set(this.to); this.col.set(this.cTo) }
    this.orbit.theta = 0; this.orbit.phi = 0; this.orbit.zoom = 1
    this.orbit.auto = mode === "rings"
  }

  replay() { this.setMode(this.mode, true) }
  orbitBy(dx: number, dy: number) {
    this.orbit.theta -= dx * 2.4
    this.orbit.phi = THREE.MathUtils.clamp(this.orbit.phi + dy * 1.6, -0.9, 0.9)
  }
  zoomBy(delta: number) { this.orbit.zoom = THREE.MathUtils.clamp(this.orbit.zoom * (1 - delta), 0.45, 1.8) }
  toggleAuto() { this.orbit.auto = !this.orbit.auto; return this.orbit.auto }
  resetView() { this.orbit.theta = 0; this.orbit.phi = 0; this.orbit.zoom = 1 }
  doBurst() { if (!this.reduced) this.burst = 1 }

  addAnchor(a: Anchor) { this.anchors.push(a); return () => { this.anchors = this.anchors.filter((x) => x !== a) } }

  // ================================================================ frame
  private resize = () => {
    const w = this.canvas.clientWidth || window.innerWidth, h = this.canvas.clientHeight || window.innerHeight
    this.renderer.setSize(w, h, false)
    this.composer?.setSize(w, h)
    this.bloom?.resolution.set(w / 2, h / 2)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }

  private onVis = () => {
    this.running = !document.hidden
    if (this.running) { this.timer.update(); this.loop() }
  }

  private loop = () => {
    if (!this.running) return
    this.raf = requestAnimationFrame(this.loop)
    this.timer.update()
    const dt = Math.min(this.timer.getDelta(), 0.05)
    const time = this.timer.getElapsed()
    const P = PRESETS[this.mode]

    // morph
    if (this.t < 1) {
      this.t = Math.min(1, this.t + dt / this.dur)
      const spread = this.mode === "montecarlo" ? 0.8 : 0.45
      for (let i = 0; i < N; i++) {
        const k = easeInOut(THREE.MathUtils.clamp((this.t - this.delay[i] * spread) / (1 - spread), 0, 1))
        for (let a = 0; a < 3; a++) {
          const j = i * 3 + a
          this.pos[j] = this.from[j] + (this.to[j] - this.from[j]) * k
          this.col[j] = this.cFrom[j] + (this.cTo[j] - this.cFrom[j]) * k
        }
      }
      this.geo.attributes.color.needsUpdate = true
      this.onProgress?.(this.mode, this.t)
    }
    // drift (ambient breathing) + burst impulse, applied on top of the settled shape
    const drift = this.reduced ? 0 : (this.drift += (P.drift - this.drift) * 0.05)
    if (this.burst > 0.001) this.burst *= 0.94
    if (this.t >= 1 && (drift > 0.001 || this.burst > 0.001)) {
      for (let i = 0; i < N; i++) {
        const s = this.seed[i], j = i * 3
        const bx = this.to[j], by = this.to[j + 1], bz = this.to[j + 2]
        const len = Math.hypot(bx, by - 1, bz) || 1
        const b = this.burst * (2.5 + s * 4)
        this.pos[j] = bx + Math.sin(time * 0.21 + s * 30) * 0.35 * drift + (bx / len) * b
        this.pos[j + 1] = by + Math.cos(time * 0.17 + s * 50) * 0.3 * drift + ((by - 1) / len) * b
        this.pos[j + 2] = bz + Math.sin(time * 0.13 + s * 70) * 0.3 * drift + (bz / len) * b
      }
    }
    this.geo.attributes.position.needsUpdate = true

    // per-mode look, eased
    this.opacity += (P.opacity - this.opacity) * 0.06
    this.size += (P.size - this.size) * 0.06
    this.shift += (P.shift - this.shift) * 0.06
    this.mat.uniforms.uOpacity.value = this.opacity
    this.mat.uniforms.uSize.value = this.size
    this.mat.uniforms.uTime.value = time
    if (this.mode === "rings" && !this.reduced) this.pGroup.rotation.y += dt * 0.08
    else this.pGroup.rotation.y += (0 - this.pGroup.rotation.y) * 0.05

    this.terrainShow += ((this.mode === "terrain" ? 1 : 0) - this.terrainShow) * 0.07
    this.terrain.visible = this.terrainShow > 0.01
    this.terrain.scale.setScalar(0.001 + this.terrainShow)
    this.mcGuideShow += ((this.mode === "montecarlo" && this.t > 0.15 ? 1 : 0) - this.mcGuideShow) * 0.06
    this.mcGuides.visible = this.mcGuideShow > 0.01
    this.mcGuides.children.forEach((m) => {
      const mat = (m as THREE.Mesh).material as THREE.MeshBasicMaterial
      mat.opacity = (mat.userData.o ??= mat.opacity) * this.mcGuideShow
    })

    // camera: preset + user orbit (phone) + optional auto-rotate
    if (this.orbit.auto && !this.reduced) this.orbit.theta += dt * 0.25
    const target = P.target.clone()
    const base = P.cam.clone().sub(P.target)
    const sph = new THREE.Spherical().setFromVector3(base)
    sph.theta += this.orbit.theta
    sph.phi = THREE.MathUtils.clamp(sph.phi - this.orbit.phi, 0.25, Math.PI - 0.25)
    sph.radius *= this.orbit.zoom
    const want = new THREE.Vector3().setFromSpherical(sph).add(target)
    const k = this.reduced ? 1 : 0.045
    this.camPos.lerp(want, k); this.camTarget.lerp(target, k)
    this.camera.position.copy(this.camPos)
    this.camera.lookAt(this.camTarget)
    const vw = this.canvas.clientWidth || window.innerWidth, vh = this.canvas.clientHeight || window.innerHeight
    this.camera.setViewOffset(vw, vh, -this.shift * vw, 0, vw, vh)

    this.composer.render()
    this.updateAnchors()
  }

  private v = new THREE.Vector3()
  private updateAnchors() {
    if (!this.anchors.length) return
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight
    for (const a of this.anchors) {
      const on = a.mode === this.mode
      const group = a.mode === "terrain" ? this.terrain : this.pGroup
      this.v.copy(a.pos).applyMatrix4(group.matrixWorld).project(this.camera)
      const x = (this.v.x * 0.5 + 0.5) * w, y = (-this.v.y * 0.5 + 0.5) * h
      const vis = on && this.v.z < 1 && (a.mode !== "terrain" || this.terrainShow > 0.9) && (a.mode !== "montecarlo" || this.t > 0.6)
      a.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
      a.el.style.opacity = vis ? "1" : "0"
    }
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    window.removeEventListener("resize", this.resize)
    document.removeEventListener("visibilitychange", this.onVis)
    this.renderer.dispose()
  }
}
