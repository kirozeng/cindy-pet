// Wool: a few big round swellings melted into one soft mass, never single curls. On the head it is a shell that only gets
// moved around. On the body it grows out of the tube that runs along the spine, so it bends and squashes with it.
import { STRIDE } from './gl.ts'
import { DEG, clamp, smooth, type V3 } from './math.ts'

export type Ball = [x: number, y: number, z: number, r: number]
/** How far outside a heap of balls a point is, below 0 inside. They melt into each other over about one unit. `more`: how far inside of anything else it is. */
const outside = (balls: Ball[], x: number, y: number, z: number, more = -Infinity) => {
  let sum = Math.exp(more)
  for (const [a, b, c, r] of balls) sum += Math.exp(r-Math.hypot(x-a, y-b, z-c))
  return -Math.log(sum)
}
/** Where a ray leaves the heap. */
function leave(from: (far: number) => number, lo: number, hi: number) {
  for (let i = 0; i < 22; i++) { const far = (lo+hi)/2; if (from(far) < 0) lo = far; else hi = far }
  return lo
}
/** For `shell` of rig.ts: the outline of the balls as seen from `middle`. */
export const heap = (middle: V3, balls: Ball[]) => (way: V3): V3 => {
  const at = (far: number) => way.map((v, k) => middle[k] + v*far) as V3
  return at(leave(far => outside(balls, ...at(far)), 0, 60))
}

/** Radius and length of the straight body the swellings are laid out on. */
const WIDE = 14, LONG = 54
/** Around the body, evenly and the same on both sides: `n` of them, the first on the back or right beside it. */
const ring = (z: number, n: number, off: number, far: number, r: number): Ball[] => Array.from({ length: n }, (_, i) => {
  const a = (i+off)/n*360*DEG
  return [Math.sin(a)*far, Math.cos(a)*far, z, r]
})
const swellings: Ball[] = [[0, 0, -8, 16], ...ring(2, 5, .5, 12.2, 11.4), ...ring(20, 5, 0, 13, 12), ...ring(37.5, 5, .5, 11.6, 11.4), ...ring(52, 4, 0, 7, 9.4)]
let grown: Float32Array | undefined
/** How far the wool stands off at every corner of the tube, which is cut the same way every time. `caps`: sine and cosine of the rings that close it. */
function thickness(rows: number, columns: number, caps: number[][]) {
  if (grown) return grown
  const out = new Float32Array(rows*columns), rings = rows-1-2*caps.length
  for (let i = 0; i < rows; i++) {
    const n = i-caps.length, t = clamp(n/rings, 0, 1), past = n < 0 ? -n : n-rings, [sin, cos] = past > 0 ? caps[past-1] : [0, 1], end = n < 0 ? -sin : sin
    for (let k = 0; k < columns; k++) {
      const a = k/(columns-1)*Math.PI*2, nx = Math.sin(a)*cos, ny = Math.cos(a)*cos
      const free = leave(h => { const x = nx*(WIDE+h), y = ny*(WIDE+h), z = t*LONG+end*(WIDE+h); return outside(swellings, x, y, z, WIDE+.6-Math.hypot(x, y, z-clamp(z, 0, LONG))) }, 0, 16)
      const far = free + (6-free)*.65*smooth(.5, .78, t) // over the shoulders the folds stay shallow: a stretched neck would pinch them into pits
      out[i*columns+k] = far*(1-.5*smooth(.6, 1, t))*(1-.35*smooth(.2, -.9, ny)*smooth(.05, .3, t))*(1-.9*smooth(.35, -.5, ny)*smooth(.36, .8, t))*(1-.85*smooth(0, .7, ny)*smooth(.12, .42, t)) // thin under the belly and hardly any at the throat and the nape, where the neck bends up
    }
  }
  return grown = out
}
/** Lets wool grow on the tube at the start of `mesh`, and turns its corners the way the swellings face. */
export function fleece(mesh: Float32Array, rows: number, columns: number, caps: number[][]) {
  const thick = thickness(rows, columns, caps), line = columns*STRIDE
  for (let i = 0, o = 0; i < thick.length; i++, o += STRIDE) {
    const h = thick[i]
    mesh[o] += mesh[o+3]*h; mesh[o+1] += mesh[o+4]*h; mesh[o+2] += mesh[o+5]*h
    mesh[o+10] = h // the folds are a shade deeper
  }
  // The neck bends up so sharply that the rings crowd under the chin and fold over each other in the nape. Evened out along
  // the body, in long steps first, they lie flat again.
  const last = rows-caps.length
  for (const step of [4, 3, 2, 2, 1, 1, 1, 1, 1, 1]) for (let i = caps.length+step; i < last; i++) for (let k = 0; k < columns; k++) {
    const up = Math.cos(k/(columns-1)*Math.PI*2), t = i/rows, far = step*line, much = .5*Math.max(smooth(-.1, .5, up)*smooth(.26, .36, t), Math.max(.5, smooth(.55, -.25, up))*smooth(.45, .54, t)*(step > 1 ? .5 : 1))
    if (much && i+step < rows) for (let o = (i*columns+k)*STRIDE, j = 0; j < 3; j++, o++) mesh[o] += ((mesh[o-far]+mesh[o+far])/2-mesh[o])*much
  }
  for (let i = 1; i < rows-1; i++) for (let k = 0; k < columns; k++) {
    const o = (i*columns+k)*STRIDE, up = o-line, down = o+line, left = k ? o-STRIDE : o+(columns-2)*STRIDE, right = k < columns-1 ? o+STRIDE : o-(columns-2)*STRIDE
    const ax = mesh[down]-mesh[up], ay = mesh[down+1]-mesh[up+1], az = mesh[down+2]-mesh[up+2], bx = mesh[right]-mesh[left], by = mesh[right+1]-mesh[left+1], bz = mesh[right+2]-mesh[left+2]
    const x = az*by-ay*bz, y = ax*bz-az*bx, z = ay*bx-ax*by, l = Math.sqrt(x*x+y*y+z*z) || 1, nx = mesh[o+3], ny = mesh[o+4], nz = mesh[o+5]
    // On the inside of a sharp bend the tube folds over itself. There it keeps facing the way it did, and nobody can tell.
    const flat = smooth(.1, .6, (x*nx+y*ny+z*nz)/l), mx = nx+(x/l-nx)*flat, my = ny+(y/l-ny)*flat, mz = nz+(z/l-nz)*flat, m = 1/(Math.sqrt(mx*mx+my*my+mz*mz) || 1)
    mesh[o+3] = mx*m; mesh[o+4] = my*m; mesh[o+5] = mz*m
  }
}
