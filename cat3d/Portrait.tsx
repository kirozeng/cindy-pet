import { useEffect, useRef } from 'react'
import { collarOf, collars, type Profile } from '../profile.ts'
import { bodyOf } from './animals.ts'
import { moods } from './clips.ts'
import { createFish, faceOf, FISH, jets, lookOfFish, outfitOf, paceOf, shapeOf, type Outfit } from './fish.ts'
import { createRenderer, MAX_VERTS, STRIDE, TILT_Y, TILT_Z } from './gl.ts'
import { DEG } from './math.ts'
import { createRig, type Animal } from './rig.ts'

/** How high a fish swims here: far enough from the ledge not to be in its shade. */
const ABOVE = 60
// One hidden canvas draws every still picture and hands out copies. Pictures of two kinds of pet are never shown together.
function createStudio(shader: string) {
  const canvas = document.createElement('canvas'), renderer = createRenderer(canvas, shader), rigs = new Map<Animal, ReturnType<typeof createRig>>(), mesh = new Float32Array(MAX_VERTS*STRIDE)
  if (!renderer) return null
  /** Fish that only differ in colour share one. The latest few are kept, enough for every card on the page. */
  const fishes = new Map<string, ReturnType<ReturnType<typeof createFish>['build']>>()
  function shaped(outfit: Outfit) {
    const shape = shapeOf(outfit), known = fishes.get(shape)
    if (known) return known
    const built = createFish(outfit).build({ beat: .62*paceOf(outfit)*Math.PI*2, yaw: -58*DEG, pitch: 0, roll: 0, x: 0, y: ABOVE }), kept = { ...built, mesh: built.mesh.slice(0, built.verts*STRIDE) }
    if (fishes.size >= 40) fishes.delete(fishes.keys().next().value!)
    fishes.set(shape, kept)
    return kept
  }
  const FRONT = -40*DEG, root = { chest: FRONT, hip: FRONT, feet: new Float64Array(4).fill(FRONT), x: 0, y: 0, roll: 0, px: 0, py: 0, sway: 0, shake: 0, tail: 0, curl: 0, raise: 0, drift: { x: 0, y: 0 } }
  function copy(to: HTMLCanvasElement) { const pen = to.getContext('2d')!; pen.clearRect(0, 0, to.width, to.height); pen.drawImage(canvas, 0, 0) }
  return {
    shader, close() { renderer.dispose() },
    get lost() { return canvas.getContext('webgl2')!.isContextLost() },
    /** Frames the picture around x, y with room for so many cat units each way, turned to show another side if need be. */
    draw(to: HTMLCanvasElement, animal: Animal, pet: Profile, dark: boolean, [x, y, across, tall, turn]: Frame) {
      const { width: w, height: h } = to, unit = Math.min(w/across, h/tall), body = turn === undefined ? FRONT : turn*DEG
      root.chest = root.hip = body; root.feet.fill(body)
      const [wide, upper, lower, open, irisX, irisY] = animal.eye(moods.open), eye = [wide*1.12, upper*1.12, lower*1.12, open], iris = [0, 0, irisX*1.14, irisY*1.14]
      const face = { uLid: Float32Array.from([...eye, ...eye]), uIris: Float32Array.from([...iris, ...iris]), uArc: new Float32Array(2), uTongue: 0 }
      const rig = rigs.get(animal) ?? createRig(animal, mesh)
      rigs.set(animal, rig)
      const head = { yaw: -9*DEG, pitch: 0, roll: 0, ears: [0, 0, 0, 0] }, extra = { collar: collars.indexOf(collarOf(pet)), bell: 0, bow: 0, scarf: 0, pads: [0, 0, 0, 0] }
      const { verts, indices } = rig.build(animal.poses.sit, root, head, extra, 0, 0, unit > 2)
      renderer.draw(mesh, verts, indices, animal.look(pet, dark), face, w, h, 1, unit, w/2-x*unit, h/2-y*unit, [], [])
      copy(to)
    },
    /** `spouts`: with the water coming out of the top, if it has any. */
    fish(to: HTMLCanvasElement, outfit: Outfit, dark: boolean, [x, y, across, tall]: Frame, spouts: boolean) {
      const { width: w, height: h } = to, unit = Math.min(w/across, h/tall), look = lookOfFish(outfit, dark)
      const { mesh, verts, indices, hole } = shaped(outfit)
      renderer.draw(mesh, verts, indices, look, faceOf(1), w, h, 1, unit, w/2-x*unit, h/2-(y+ABOVE*TILT_Y)*unit, [],
        spouts && outfit.extra === 'spout' ? jets(640, 760, .8, hole[0], hole[1]*TILT_Y - hole[2]*TILT_Z, look.edge.uRimA as number[], dark) ?? [] : [])
      copy(to)
    },
  }
}
let studio: ReturnType<typeof createStudio> = null
/** Opens again for another animal, or after the graphics process was reset. */
function open(shader: string) {
  if (!studio || studio.lost || studio.shader !== shader) {
    studio?.close()
    try { studio = createStudio(shader) } catch { studio = null }
  }
  return studio
}

export type Frame = [x: number, y: number, across: number, tall: number, turn?: number]
export const frames = { whole: [6, 34, 104, 100], face: [1, 50, 84, 80], dog: [0, 56, 94, 84], tail: [2.5, 45.6, 104, 108], lizard: [4, 40, 104, 96], lizardFace: [2, 38, 76, 70], lizardBack: [16, 30, 78, 72], owl: [1, 39, 104, 96], owlFace: [0, 54, 82, 74], turtle: [2, 31, 104, 96], turtleFace: [-12, 36, 76, 70], turtleShell: [4, 31, 92, 86], turtleTail: [9, 26, 78, 72, -146], turtleBack: [4, 30, 80, 74, -76], fish: [19, 0, 128, 112], whale: [21, 14, 148, 124], eyes: [-5, 2, 92, 78], sheep: [1, 37, 112, 104], sheepHead: [-4, 50, 92, 78], duck: [3, 39, 100, 96], duckTop: [-1, 70, 62, 52], duckBill: [-2, 43, 48, 41], duckCoat: [1, 42, 84, 78], duckEyes: [-2, 54, 54, 46], pony: [4, 45, 116, 110], ponyHead: [0, 62, 92, 84], rabbit: [1, 48, 124, 118], rabbitHead: [-2, 66, 98, 88] } satisfies Record<string, Frame>

/** A still of any pet. */
export function Portrait({ pet, dark, frame, spouts = false }: { pet: Profile, dark: boolean, frame: Frame, spouts?: boolean }) {
  // What it is called does not show.
  const ref = useRef<HTMLCanvasElement>(null), worn = JSON.stringify(pet, (key, value) => /name$/i.test(key) ? undefined : value)
  useEffect(() => {
    const canvas = ref.current!
    const draw = () => {
      const dpr = window.devicePixelRatio || 1, w = Math.round(canvas.clientWidth*dpr), h = Math.round(canvas.clientHeight*dpr)
      if (!w || !h) return
      canvas.width = w; canvas.height = h
      if (pet.pet === 'fish') return open(FISH)?.fish(canvas, outfitOf(pet), dark, frame, spouts)
      const animal = bodyOf(pet)
      open(animal.shader)?.draw(canvas, animal, pet, dark, frame)
    }
    const observer = new ResizeObserver(draw) // also reports once at the start
    observer.observe(canvas)
    canvas.addEventListener('contextrestored', draw)
    return () => { observer.disconnect(); canvas.removeEventListener('contextrestored', draw) }
  }, [worn, dark, frame, spouts])
  return <canvas className="still" ref={ref} aria-hidden="true"/>
}
