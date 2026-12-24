import { reactions as flat, sleepFrame, type NapStage, type Reaction } from '../reactions.ts'
import { stageOf } from './stages.ts'
export { sleepFrame }
export type { NapStage, Reaction }

export function reactions(el: HTMLElement): ReturnType<typeof flat> {
  const svg = flat(el)
  function cancel() {
    svg.cancel()
    delete el.dataset.reaction
    stageOf(el)?.stopReaction()
  }
  return {
    cancel,
    play(name, side = 1, nap) {
      const stage = stageOf(el)
      if (!stage) { svg.play(name, side, nap); return }
      cancel()
      if (el.matches('[data-reduced],[data-paused]')) return
      el.dataset.reaction = name
      stage.react(name, side, nap?.stage, () => { if (el.dataset.reaction === name) delete el.dataset.reaction })
    },
  }
}
