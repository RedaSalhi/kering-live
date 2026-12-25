import type { FC } from "react"
import type { SceneMode, SoundName } from "@/lib/protocol"
import type { Stage } from "@/stage/Stage"

export interface SlideProps {
  active: boolean
  /** bumps when the presenter asks to replay the slide's entrance */
  replay: number
  /** bumps each time the slide's special action is triggered (phone or T key) */
  trigger: number
  stage: Stage | null
}

export interface SlideDef {
  id: string
  title: string
  speaker: string
  /** 1-6 lights a chapter in the top bar, 0 hides the bar */
  chapter: number
  scene: SceneMode
  interactive3d?: boolean
  /** label of the slide's special action on the phone; omitted = "Replay animation" */
  trigger?: string
  /** what the stage and the sound do when the action fires (the slide itself reacts to props.trigger) */
  onTrigger?: (ctx: { stage: Stage | null; play: (s: SoundName) => void }) => void
  /** sound played when the slide is entered */
  enterSound?: SoundName
  notes: string
  Comp: FC<SlideProps>
}
