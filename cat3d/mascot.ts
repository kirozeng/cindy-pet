import { mascot as controller } from '../mascot.ts'
import { open } from './stages.ts'

/** Same controller and timing as the SVG cat. The stage listens in on its inputs. */
export function mascot(el: HTMLElement): ReturnType<typeof controller> {
  const stage = open(el), player = controller(el)
  return {
    ...player,
    pose(_turn, x, y) { stage.carryLook(x, y) },
    tap(action, x, y) { stage.touched(action === 'tap' && x !== undefined && y !== undefined ? { x, y } : null); player.tap(action, x, y) },
    press(point) { if (point) stage.touched(point); player.press(point) },
    move(x, y) { player.move(x, y); stage.point(x, y) },
    leave(search) { player.leave(search); stage.leave() },
    reset(fresh) { player.reset(fresh); stage.leave() },
    typing(caret) { player.typing(caret); stage.typed(caret) },
    visible(value) { player.visible(value); stage.visible(value) },
    motion(value) { player.motion(value); stage.motion(value) },
  }
}
