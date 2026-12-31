import { useEffect, useRef } from 'react'
import { collarOf, collars, type Profile } from '../profile.ts'
import { bodyOf } from './animals.ts'
import { moods } from './clips.ts'
import { MAX_VERTS, STRIDE, createRenderer } from './gl.ts'
import { DEG } from './math.ts'
import { createRig, type Animal } from './rig.ts'

// One hidden canvas draws every still picture and hands out copies. Pictures of two kinds of pet are never shown together.
function createStudio(shader: string) {
  const canvas = document.createElement('canvas'), renderer = createRenderer(canvas, shader), rigs = new Map<Animal, ReturnType<typeof createRig>>(), mesh = new Float32Array(MAX_VERTS*STRIDE)
  if (!renderer) return null
  const body = -40*DEG, root = { chest: body, hip: body, feet: new Float64Array(4).fill(body), x: 0, y: 0, roll: 0, px: 0, py: 0, sway: 0, shake: 0, tail: 0, curl: 0, raise: 0, drift: { x: 0, y: 0 } }
  return {
    shader, close() { renderer.dispose() },
    get lost() { return canvas.getContext('webgl2')!.isContextLost() },
    /** Frames the picture around x, y with room for so many cat units each way. */
    draw(to: HTMLCanvasElement, animal: Animal, pet: Profile, dark: boolean, [x, y, across, tall]: Frame) {
      const { width: w, height: h } = to, unit = Math.min(w/across, h/tall)
      const [wide, upper, lower, open, irisX, irisY] = animal.eye(moods.open), eye = [wide*1.12, upper*1.12, lower*1.12, open], iris = [0, 0, irisX*1.14, irisY*1.14]
      const face = { uLid: Float32Array.from([...eye, ...eye]), uIris: Float32Array.from([...iris, ...iris]), uArc: new Float32Array(2), uTongue: 0 }
      const rig = rigs.get(animal) ?? createRig(animal, mesh)
      rigs.set(animal, rig)
      const head = { yaw: -9*DEG, pitch: 0, roll: 0, ears: [0, 0, 0, 0] }, extra = { collar: collars.indexOf(collarOf(pet)), bell: 0, bow: 0, scarf: 0, pads: [0, 0, 0, 0] }
      const { verts, indices } = rig.build(animal.poses.sit, root, head, extra, 0, 0)
      renderer.draw(mesh, verts, indices, animal.look(pet, dark), face, w, h, 1, unit, w/2-x*unit, h/2-y*unit, [], [])
      const pen = to.getContext('2d')!
      pen.clearRect(0, 0, w, h); pen.drawImage(canvas, 0, 0)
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

export type Frame = [x: number, y: number, across: number, tall: number]
export const frames = { whole: [6, 34, 104, 100], face: [1, 50, 84, 80], dog: [0, 56, 94, 84], tail: [2.5, 45.6, 104, 108], lizard: [4, 40, 104, 96], lizardFace: [2, 38, 76, 70], lizardBack: [16, 30, 78, 72] } satisfies Record<string, Frame>

/** A still of the cat, a dog or the lizard. */
export function Portrait({ pet, dark, frame }: { pet: Profile, dark: boolean, frame: Frame }) {
  const ref = useRef<HTMLCanvasElement>(null), animal = bodyOf(pet), worn = JSON.stringify(pet)
  useEffect(() => {
    const canvas = ref.current!
    const draw = () => {
      const dpr = window.devicePixelRatio || 1, w = Math.round(canvas.clientWidth*dpr), h = Math.round(canvas.clientHeight*dpr)
      if (!w || !h) return
      canvas.width = w; canvas.height = h
      open(animal.shader)?.draw(canvas, animal, pet, dark, frame)
    }
    const observer = new ResizeObserver(draw) // also reports once at the start
    observer.observe(canvas)
    canvas.addEventListener('contextrestored', draw)
    return () => { observer.disconnect(); canvas.removeEventListener('contextrestored', draw) }
  }, [worn, dark, frame])
  return <canvas className="still" ref={ref} aria-hidden="true"/>
}
