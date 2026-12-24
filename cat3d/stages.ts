// The build swaps a few modules of the chat page for the ones in this folder.
// They find each other through the mascot element, so pet.tsx stays untouched.
import { createStage, type Coat, type Stage } from './stage.ts'

const stages = new Map<HTMLElement, Stage>()
let coat: [Coat, boolean] | null = null

export function open(el: HTMLElement) {
  const stage = createStage(el)
  stages.set(el, stage)
  // The test bench plays single gestures.
  if ('lab' in document.documentElement.dataset) Object.assign(el, { stage })
  if (coat) stage.coat(...coat)
  return stage
}
/** The stage of this mascot while it can draw. Otherwise the SVG cat plays. */
export function stageOf(el: HTMLElement) {
  const stage = stages.get(el)
  return stage?.live ? stage : null
}
export function dress(cat: Coat, dark: boolean) {
  coat = [cat, dark]
  for (const stage of stages.values()) stage.coat(cat, dark)
}
export function closeAll() {
  for (const stage of stages.values()) stage.dispose()
  stages.clear()
}
