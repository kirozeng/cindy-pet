import type { NapStage, Reaction } from '../reactions.ts'
import { stageOf } from './stages.ts'
export type { NapStage, Reaction }

/** The skeleton wakes from wherever it is. Only the depth of the nap matters. */
export const sleepFrame = (_el: HTMLElement, stage: NapStage) => ({ stage })

export function reactions(el: HTMLElement) {
  const stage = stageOf(el)
  function cancel() { delete el.dataset.reaction; stage.stopReaction() }
  return {
    cancel,
    play(name: Reaction, side = 1, nap?: ReturnType<typeof sleepFrame>) {
      cancel()
      if (el.matches('[data-reduced],[data-paused]')) return
      el.dataset.reaction = name
      stage.react(name, side, nap?.stage, () => { if (el.dataset.reaction === name) delete el.dataset.reaction })
    },
  }
}
