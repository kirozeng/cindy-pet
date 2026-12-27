// How the cat sits while a task is going on. Unlike a gesture a stance has no
// end: after its last beat nothing changes any more, so nothing is drawn.
import type { Clip } from './clips.ts'

const FOREVER = Infinity
export type Stance = 'running' | 'waiting' | 'failed' | 'done'

/** Tail up, ears up, eyes narrowed on the work. It still follows the pointer. */
const running = (): Clip => ({ ms: FOREVER, face: [[0,'focus']], ear: [[0,0],[300,-7]], otherEar: [[60,0],[360,-7]],
  back: [[0,0,0],[420,0,0,0,.96,1.06]], raise: [[0,0],[480,1]] })

// One paw over the edge and both eyes on the card below.
const LEAN = 420
/** Pats the card `pats` times, then leaves the paw there. */
function waiting(pats: number, settled: boolean): Clip {
  const from = settled ? 0 : LEAN, at = from+120, beat = 330, end = at+pats*beat
  const list = Array.from({ length: pats }, (_, i) => at+i*beat)
  return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'ask']], turn: [[0,-16]], face: [[0,'alert']],
    eyes: [[from,0,3.1]], ear: [[from,-6],...list.flatMap((t): [number, number][] => [[t+90,-13],[t+250,-6]])], otherEar: [[from,-6]],
    head: [[from,1,1,3,0,-22],...list.flatMap((t): [number, number, number, number, number, number][] => [[t+120,1,-1,6,0,-17],[t+230,1,2,3,0,-25],[t+320,1,1,3,0,-22]])],
    paw: [[from,1,7,0,0,9],...list.flatMap((t): [number, number, number, number, number, number][] => [[t+120,3,-15,0,0,13],[t+220,1,9,0,0,10],[t+310,1,7,0,0,9]])],
    pads: list.length ? [[at,0],[at+110,.5],[end,0]] : undefined }
}

const low = { ear: 78, fold: .3 }
/** Down beside the message, ears hanging, looking at it with you. */
const failed = (settled: boolean): Clip => {
  const at = settled ? 0 : 700
  return { ms: FOREVER, own: [0,FOREVER], oneWay: true, pose: [[0,'mope']], turn: [[0,-24]], face: [[0,'rest'],[260,'sorry']],
    eyes: [[at,0,1.9]], ear: [[at,low.ear,low.fold]], otherEar: [[at,low.ear,low.fold]], head: [[at,0,0,4,0,-8]] }
}
/** Gets up from it again, in no hurry. */
export const recover = (): Clip => ({ ms: 2300, own: [0,1500], oneWay: true, pose: [[0,'mope'],[500,'sit']], turn: [[0,-24],[900,null]],
  face: [[0,'sorry'],[350,'rest'],[620,'sleepy'],[1300,'soft']], eyes: [[0,0,1.9],[900,0,0]],
  ear: [[0,low.ear,low.fold],[1100,0,0]], otherEar: [[0,low.ear,low.fold],[250,low.ear,low.fold],[1400,0,0]], head: [[0,0,0,4,0,-8],[1200,0,0]] })

/** Only without motion: the end of a task as one picture. */
const done = (): Clip => ({ ms: FOREVER, own: [0,FOREVER], oneWay: true, turn: [[0,-10]], face: [[0,'smile']], raise: [[0,1]],
  paw: [[0,9,-32,0,0,6]], otherPaw: [[0,9,-32,0,0,6]], pads: [[0,.8]], otherPads: [[0,.8]], head: [[0,0,-3,4]], back: [[0,0,0,0,.95,1.08]] })

export const stance = (name: Stance, pats = 0, settled = false): Clip =>
  name === 'running' ? running() : name === 'waiting' ? waiting(pats, settled) : name === 'failed' ? failed(settled) : done()
/** Until the next single pat: rarer each time, and never on the beat. */
export const patience = (name: Stance, pats: number) => name !== 'waiting' ? Infinity : Math.min(240_000, 40_000*1.5**pats)*(.7+Math.random()*.7)
