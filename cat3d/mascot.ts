import { mascot as flat } from '../mascot.ts'
import { open } from './stages.ts'

/** Same controller and timing as the SVG cat. The stage listens in on its inputs. */
export function mascot(el: HTMLElement): ReturnType<typeof flat> {
  const stage = open(el), player = flat(el)
  return {
    ...player,
    pose(turn, x, y, pitch) { stage.carryLook(x, y); player.pose(turn, x, y, pitch) },
    tap(action, x, y) { stage.touched(action === 'tap' && x !== undefined && y !== undefined ? { x, y } : null); player.tap(action, x, y) },
    move(x, y) { player.move(x, y); stage.point(x, y) },
    leave(search) { player.leave(search); stage.leave() },
    reset(fresh) { player.reset(fresh); stage.leave() },
    typing(caret) { player.typing(caret); stage.typed(caret) },
    visible(value) { player.visible(value); stage.visible(value) },
    motion(value) { player.motion(value); stage.motion(value) },
  }
}
