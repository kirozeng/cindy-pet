import { winterCatCarry as flat } from '../winterCatCarry.ts'
import { stageOf } from './stages.ts'

/** Listens to the coordinates only. They are posted first, unchanged, by the original. */
export function winterCatCarry(el: HTMLElement, hooks: Parameters<typeof flat>[1]): ReturnType<typeof flat> {
  return flat(el, {
    ...hooks,
    position(x, y, falling) { hooks.position(x, y, falling); stageOf(el)?.carry(x, y) },
    onSettle(completed) { hooks.onSettle(completed); stageOf(el)?.drop() },
  })
}
