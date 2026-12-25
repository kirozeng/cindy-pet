// The build swaps a few modules of the chat page for the ones in this folder.
// They find each other through the mascot element, so pet.tsx stays untouched.
import type { Coat } from './look.ts'
import { createStage, type Stage } from './stage.ts'

const stages = new Map<HTMLElement, Stage>()
let coat: [Coat, boolean] | null = null

export function open(el: HTMLElement) {
  const stage = createStage(el)
  stages.set(el, stage)
  if (coat) stage.coat(...coat)
  return stage
}
/** The stage of a mascot. mascot.ts opens it before anything else asks. */
export const stageOf = (el: HTMLElement) => stages.get(el)!
export function dress(cat: Coat, dark: boolean) {
  coat = [cat, dark]
  for (const stage of stages.values()) stage.coat(cat, dark)
}
export function closeAll() {
  for (const stage of stages.values()) stage.dispose()
  stages.clear()
}
