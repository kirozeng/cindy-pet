// The build swaps a few modules of the chat page for the ones in this folder.
// They find each other through the mascot element, so pet.tsx stays untouched.
import type { Profile } from '../profile.ts'
import { bodyOf } from './animals.ts'
import { createStage, type Stage } from './stage.ts'

const stages = new Map<HTMLElement, Stage>()
let worn: [Profile, boolean] | null = null

const put = (stage: Stage, [profile, dark]: [Profile, boolean]) => stage.wear(bodyOf(profile), profile, dark)
export function open(el: HTMLElement) {
  const stage = createStage(el, worn ? bodyOf(worn[0]) : undefined)
  stages.set(el, stage)
  if (worn) put(stage, worn)
  return stage
}
/** The stage of a mascot. mascot.ts opens it before anything else asks. */
export const stageOf = (el: HTMLElement) => stages.get(el)!
export function dress(profile: Profile, dark: boolean) {
  worn = [profile, dark]
  for (const stage of stages.values()) put(stage, worn)
}
export function closeAll() {
  for (const stage of stages.values()) stage.dispose()
  stages.clear()
}
