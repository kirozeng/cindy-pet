import type { figure as flat } from '../figure.ts'
import { stageOf } from './stages.ts'

/** The stage aims, reaches and rests by itself. Only the ears and the tail are asked for. */
export function figure(el: HTMLElement): ReturnType<typeof flat> {
  const { earAt, tailAt, hangs } = stageOf(el)
  return { pose() {}, reach() {}, still() {}, earAt, tailAt, hangs }
}
