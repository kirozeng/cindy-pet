import { stageOf } from './stages.ts'

export type Reaction = 'stand'|'extend'|'rouse'|'shake'|'nest'|'nod'|'groom'|'dream'|'lean'|'peek'|'trust'|'flinch'|'cheek'|'back'|'tail'|
  'startle'|'return'|'search'|'pass'|'hesitate'|'spring'|'caught'|'miss'|'brake'|'lift'|'grip'|'brace'|'soft'|'firm'|
  'keyWake'|'keys'|'pause'|'begin'|'wait'|'noted'|'done'|'triumph'|'lick'|'farewell'|'curious'|
  'ponder'|'chase'|'belly'|'hug'|'laze'|'upright'
export type NapStage = 'dozing'|'light'|'deep'|'dream'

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
