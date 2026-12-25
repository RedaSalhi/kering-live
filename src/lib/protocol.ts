// Messages between the presenter screen and the phone remote (relayed by server/index.js).

export type SceneMode = "wordmark" | "ambient" | "montecarlo" | "terrain" | "rings"

export interface SlideState {
  index: number
  total: number
  fragment: number
  fragments: number
  title: string
  kicker: string
  speaker: string
  notes: string
  scene: SceneMode
  interactive3d: boolean
  trigger: string | null // label of the slide's special action, if any
  startedAt: number | null // presentation clock start (ms epoch), null until first move
  blackout: boolean
  sounds: boolean
  titles: string[] // running order, for the phone's jump grid
  fx: { trigger: number; replay: number } // action counters of the current slide, mirrored by followers
  fullscreen: boolean // presenter screen is in full screen
}

export type SoundName = "chime" | "whoosh" | "impact" | "tick" | "rise" | "applause"

export type Command =
  | { type: "next" }
  | { type: "prev" }
  | { type: "goto"; index: number }
  | { type: "trigger" }
  | { type: "replay" }
  | { type: "laser"; x: number; y: number; mode: "dot" | "spotlight" }
  | { type: "laserEnd" }
  | { type: "orbit"; dx: number; dy: number }
  | { type: "zoom"; delta: number }
  | { type: "scene"; action: "autorotate" | "reset" | "burst" }
  | { type: "sound"; name: SoundName }
  | { type: "sounds"; on: boolean }
  | { type: "blackout" }
  | { type: "fullscreen" }
  | { type: "clock"; action: "start" | "reset" }
