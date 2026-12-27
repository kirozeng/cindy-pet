import { useEffect, useRef } from 'react'
import { collars } from '../profile.ts'
import { moods } from './clips.ts'
import { createRenderer } from './gl.ts'
import { lookOf, type Coat } from './look.ts'
import { DEG } from './math.ts'
import { cat, createRig, poses } from './rig.ts'

// One hidden canvas draws every still picture and hands out copies.
function createStudio() {
  const canvas = document.createElement('canvas'), renderer = createRenderer(canvas), rig = createRig(cat)
  if (!renderer) return null
  const [wide, upper, lower, open, irisX, irisY] = moods.open, eye = [wide*1.12, upper*1.12, lower*1.12, open], iris = [0, 0, irisX*1.14, irisY*1.14]
  const face = { uLid: Float32Array.from([...eye, ...eye]), uIris: Float32Array.from([...iris, ...iris]), uArc: new Float32Array(2), uTongue: 0 }
  const body = -40*DEG, root = { chest: body, hip: body, feet: new Float64Array(4).fill(body), x: 0, y: 0, roll: 0, px: 0, py: 0, sway: 0, shake: 0, tail: 0, curl: 0, raise: 0, drift: { x: 0, y: 0 } }
  return {
    get lost() { return canvas.getContext('webgl2')!.isContextLost() },
    /** Frames the picture around x, y with room for so many cat units each way. */
    draw(to: HTMLCanvasElement, cat: Coat, dark: boolean, [x, y, across, tall]: Frame) {
      const { width: w, height: h } = to, unit = Math.min(w/across, h/tall)
      const head = { yaw: -9*DEG, pitch: 0, roll: 0, ears: [0, 0, 0, 0] }, extra = { collar: collars.indexOf(cat.collar), bell: 0, bow: 0, scarf: 0, pads: [0, 0, 0, 0] }
      const { mesh, verts, indices } = rig.build(poses.sit, root, head, extra, 0, 0)
      renderer.draw(mesh, verts, indices, lookOf(cat, dark), face, w, h, 1, unit, w/2-x*unit, h/2-y*unit, [], [])
      const pen = to.getContext('2d')!
      pen.clearRect(0, 0, w, h); pen.drawImage(canvas, 0, 0)
    },
  }
}
let studio: ReturnType<typeof createStudio> = null
/** Opens again after the graphics process was reset. */
function open() {
  if (!studio || studio.lost) try { studio = createStudio() } catch { studio = null }
  return studio
}

export type Frame = [x: number, y: number, across: number, tall: number]
export const frames = { whole: [6, 34, 104, 100], face: [1, 50, 84, 80] } satisfies Record<string, Frame>

/** A still of the 3D cat. */
export function Portrait({ cat, dark, frame }: { cat: Coat, dark: boolean, frame: Frame }) {
  const ref = useRef<HTMLCanvasElement>(null), { fur, eyes, pattern, collar } = cat
  useEffect(() => {
    const canvas = ref.current!
    const draw = () => {
      const dpr = window.devicePixelRatio || 1, w = Math.round(canvas.clientWidth*dpr), h = Math.round(canvas.clientHeight*dpr)
      if (!w || !h) return
      canvas.width = w; canvas.height = h
      open()?.draw(canvas, { fur, eyes, pattern, collar }, dark, frame)
    }
    const observer = new ResizeObserver(draw) // also reports once at the start
    observer.observe(canvas)
    canvas.addEventListener('contextrestored', draw)
    return () => { observer.disconnect(); canvas.removeEventListener('contextrestored', draw) }
  }, [fur, eyes, pattern, collar, dark, frame])
  return <canvas className="still" ref={ref} aria-hidden="true"/>
}
