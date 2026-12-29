import { stageOf } from './stages.ts'

/** The stage aims, reaches and rests by itself. Only the ears and the tail are asked for. */
export type Figure = {
  pose(t: number, x: number, y: number, pitch?: number): void
  /** Which ear is under a point of the 38 × 37 mascot box. */
  earAt(x: number, y: number): 'left' | 'right' | null
  tailAt(x: number, y: number): boolean
  /** Whether the ears hang over what is next to them. */
  hangs(): boolean
  /** Where a paw goes for the toy: sideways -1…1, and how high 0…1. */
  reach(x: number, high: number): void
  /** Drops every scripted animation. */
  still(): void
}
export function figure(el: HTMLElement): Figure {
  const { earAt, tailAt, hangs } = stageOf(el)
  return { pose() {}, reach() {}, still() {}, earAt, tailAt, hangs }
}
