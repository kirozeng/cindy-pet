import { winterCatCarry as flat } from '../winterCatCarry.ts'
import { stageOf } from './stages.ts'

/** Listens to the coordinates only. They are posted first, unchanged, by the original. */
export function winterCatCarry(el: HTMLElement, hooks: Parameters<typeof flat>[1]): ReturnType<typeof flat> {
  const stage = stageOf(el)
  return flat(el, {
    ...hooks,
    climbs: stage.climbs,
    swims: stage.swims,
    position(x, y, falling) { hooks.position(x, y, falling); stage.carry(x, y) },
    onSettle(completed) { hooks.onSettle(completed); stage.drop() },
  })
}
