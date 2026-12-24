// Skeleton, base poses and the per-frame mesh. Cat space: +z is where the cat
// faces, +y up, −x is the paw on the viewer's left while the cat looks at them.
import { MAX_VERTS, STRIDE } from './gl.ts'

export const TAIL = 8
// The pose names eight guide points. The tail itself is a chain of short equal
// links that only ever turn, so it can neither crumple nor change its length.
const LINKS = 16
// Flat channel layout. Every channel gets its own spring, so a pose change
// travels through the body instead of cross-fading.
export const H = 0, M = 4, C = 8, N = 12, HEAD = 16          // hip, mid, chest, neck: x y z r. head: x y z
export const FS = 19, FP = 27                                 // front shoulder x y z r, paw x y z — left then right
export const HJ = 33, HK = 41, HP = 49                        // hind joint x y z r, knee x y z r, paw x y z
export const TL = 55                                          // tail points x y z, relative to the cat
export const SIZE = TL + TAIL * 3

type P3 = [number, number, number]
type P4 = [number, number, number, number]
type Sketch = { hip: P3, mid: P3, chest: P3, neck: P3, head: [number, number], shoulder: P4, paw: P3, joint: P4, knee: P4, foot: P3, tail: P3[] }
// Body points are y z r, limbs are given for the right side and mirrored.
function pose(s: Sketch) {
  const out = new Float64Array(SIZE)
  for (const [at, p] of [[H, s.hip], [M, s.mid], [C, s.chest], [N, s.neck]] as const) out.set([0, ...p], at)
  out.set([0, ...s.head], HEAD)
  for (const side of [0, 1]) {
    const m = side ? 1 : -1
    const put = (at: number, p: number[]) => { out.set(p, at); out[at] *= m }
    put(FS + side * 4, s.shoulder); put(FP + side * 3, s.paw)
    put(HJ + side * 4, s.joint); put(HK + side * 4, s.knee); put(HP + side * 3, s.foot)
  }
  s.tail.forEach((p, i) => out.set(p, TL + i * 3))
  return out
}
const upright: P3[] = [[0,29,-28],[0,31,-37],[1,37,-43],[3,46,-45],[5,55,-43],[7,63,-39],[8,69,-34],[8,72,-28]]
// Sitting with the tail up: pleased, or asking what that was.
const raised: P3[] = [[-2.7,6.8,-25.0],[12.5,6.5,-24.0],[23.8,12.8,-23.0],[28.5,22.5,-22.0],[28.1,32.7,-21.0],[29.6,42.1,-20.0],[36.3,49.0,-19.0],[44.9,48.5,-18.0]]
export const poses = {
  // Rounded back, chest up, two front legs together. The tail leaves the rump
  // sideways, drops over the ledge and turns its tip back in.
  sit: pose({ hip: [15.8,-15,16.8], mid: [23.5,-7.5,15.6], chest: [25,3.5,13], neck: [33,7,10.5], head: [43.5,10],
    shoulder: [7.6,22,8,6.6], paw: [7.4,2.6,15.5], joint: [9,14,-10,11], knee: [14.2,10.5,.5,8.6], foot: [13,2.8,9],
    tail: [[10.1,10.8,-25],[20.5,8.1,-24.1],[27.9,2.7,-21.8],[30.6,-3.8,-18.7],[28.3,-9.9,-15.3],[21.8,-13.9,-12.2],[13.1,-15,-9.9],[4.4,-12.9,-9]] }),
  stand: pose({ hip: [29,-17,12.6], mid: [31.5,-5,12.4], chest: [29,8,12.2], neck: [38,15,9.8], head: [49,19],
    shoulder: [7,25,9,6.6], paw: [7,2.6,12], joint: [7.4,25,-17,8.8], knee: [8.6,14,-14,6.2], foot: [7.6,2.6,-19],
    tail: upright }),
  // Weight gathered over all four feet, before a rise, a pounce or a landing.
  crouch: pose({ hip: [17,-15,14.8], mid: [19.5,-4,14.2], chest: [15.5,8,12.4], neck: [22,14,10], head: [31.5,18],
    shoulder: [9,17,9,6.4], paw: [9.4,2.6,16], joint: [9.4,15,-14,10.5], knee: [14,10,-7,7.4], foot: [12,2.7,-8],
    tail: [[9.4,8.7,-30],[20.7,7.1,-29],[29.5,3.2,-26.4],[33.9,-2.2,-22.9],[33.3,-7.5,-19.1],[28.3,-11.4,-15.6],[20.6,-13.1,-13],[12.1,-12.2,-12]] }),
  bow: pose({ hip: [33,-19,12.4], mid: [26,-7,12.2], chest: [13.5,8,11.6], neck: [18,16,9.6], head: [27,22],
    shoulder: [8,13,11,6.2], paw: [8.8,2.4,37], joint: [7.6,30,-19,8.8], knee: [8.6,17,-15,6.2], foot: [8,2.6,-21],
    tail: [[0,37,-29],[0,41,-37],[0,47,-43],[1,55,-46],[2,63,-46],[3,70,-42],[4,74,-36],[4,75,-30]] }),
  // Chin on the ledge, back rising behind it, tail hanging and hooked.
  sleep: pose({ hip: [16,-17,16.8], mid: [21,-5,16.4], chest: [15,8,13.2], neck: [16,15,10.6], head: [19,22],
    shoulder: [9.5,11,12,6.2], paw: [9.5,1.8,24], joint: [10.5,12.5,-15,11.4], knee: [15.4,9.4,-6,8.8], foot: [13.6,2.6,2.5],
    tail: [[4.4,9.4,-30],[18,6.1,-28.8],[27.7,0.1,-25.6],[31.4,-6.8,-21.3],[29,-13,-16.7],[22.1,-16.7,-12.4],[12.7,-17.2,-9.2],[3.4,-14.6,-8]] }),
  // Lifted by the scruff. Back legs and tail fall under their own weight.
  held: pose({ hip: [-9,1,12.8], mid: [8,-2,11.8], chest: [25,-1,12], neck: [36,2,10.4], head: [45,8],
    shoulder: [8.6,26,4,6.4], paw: [10.2,5.5,12.5], joint: [7,-11,1,8.8], knee: [9.8,-20,5.5,6.6], foot: [8.4,-31,5],
    tail: [[0,-15,-8],[0,-21,-13.5],[1,-28,-15],[2,-35,-13],[3.5,-41,-9],[5.5,-45,-3.5],[7.5,-45.5,2.5],[8.5,-42.5,7]] }),
  fall: pose({ hip: [19,-14,13], mid: [27,-5,12.4], chest: [27.5,6,12.2], neck: [36,11,10], head: [46.5,14],
    shoulder: [9,23,8,6.4], paw: [12.5,-1,17], joint: [8.6,17,-13,9.4], knee: [13,8,-9,7], foot: [13.4,-4,-9],
    tail: [[0,23,-26],[-1,28,-33],[-2,35,-39],[-2,43,-42],[-1,51,-43],[1,59,-41],[3,65,-37],[4,69,-32]] }),
  // Belly to the wall. With the body turned, this one is seen from behind.
  grip: pose({ hip: [2,-2,13.4], mid: [17,-3,12.4], chest: [32,0,12.2], neck: [42,3,10.4], head: [51,4],
    shoulder: [9.5,38,4,6.6], paw: [15,70,13], joint: [8.6,1,-1,9.6], knee: [16,-3,6,7.2], foot: [13.5,-14.5,13],
    tail: [[0,-3,-14],[2,-9,-20],[6,-16,-22],[11,-23,-20],[16,-29,-16],[20,-33,-11],[21,-34,-5],[19,-32,1]] }),
}
export type PoseName = keyof typeof poses

/** World transform of the whole figure. */
export type Root = {
  chest: number; hip: number              // yaw of the shoulders and of the hips, radians
  feet: Float64Array                      // yaw of each planted foot: FL FR HL HR
  x: number; y: number                    // offset in view space
  roll: number; px: number; py: number    // swing around the scruff
  sway: number                            // sideways sway of the hips, view space
  shake: number                           // roll wave through head → chest → hips
  tail: number; curl: number; raise: number              // tail swing in radians, lift of the tip
  driftX: number; driftY: number          // how far the whole page moved since the last frame
}
export type HeadPose = { yaw: number, pitch: number, roll: number, ears: Float64Array } // ears: L out, L back, R out, R back
export type Extras = { collar: number, bell: number, bow: number, scarf: number, pads: number[] }

// Skull template: wide, slightly flat on top, fuller below the eyes, small muzzle.
const HEAD_U = 36, HEAD_V = 24
const skull = (() => {
  const point = (u: number, v: number): P3 => {
    const a = u * Math.PI * 2, b = v * Math.PI
    const x = Math.sin(b) * Math.sin(a), y = Math.cos(b), z = Math.sin(b) * Math.cos(a)
    const e = 2.25, k = (Math.abs(x) ** e + Math.abs(y) ** e + Math.abs(z) ** e) ** (-1 / e)
    const X = x * k, Y = y * k, Z = z * k
    const cheek = 1 + .035 * Math.exp(-(((Y + .22) / .38) ** 2))
    const muzzle = Math.max(0, Z) * Math.exp(-((X / .36) ** 2) - (((Y + .30) / .30) ** 2)) * 3.4
    return [X * 25.4 * cheek, Y * 20.8, Z * 20.6 + muzzle]
  }
  const pos: P3[] = [], nor: P3[] = []
  for (let v = 0; v <= HEAD_V; v++) for (let u = 0; u <= HEAD_U; u++) {
    const a = u / HEAD_U, b = Math.min(.998, Math.max(.002, v / HEAD_V)), h = 1e-3
    const p = point(a, b), q = point(a + h, b), r = point(a, b + h)
    const s = [q[0]-p[0], q[1]-p[1], q[2]-p[2]], t = [r[0]-p[0], r[1]-p[1], r[2]-p[2]]
    const n: P3 = [t[1]*s[2]-t[2]*s[1], t[2]*s[0]-t[0]*s[2], t[0]*s[1]-t[1]*s[0]]
    const l = Math.hypot(...n) || 1
    pos.push(p); nor.push([n[0]/l, n[1]/l, n[2]/l])
  }
  return { pos, nor }
})()

export function createRig() {
  const mesh = new Float32Array(MAX_VERTS * STRIDE)
  let v = 0, shape = '', lastShape = '', indices = new Uint16Array(0)
  const grids: number[] = []
  /** Joints of the last frame in view space, for the skeleton overlay. */
  const bones: number[][] = []
  const link = new Float64Array(LINKS * 3), spin = new Float64Array(LINKS * 3), aim = new Float64Array(LINKS * 3), twist = new Float64Array(LINKS * 3)
  const curve = new Float64Array(65 * 3), run = new Float64Array(65)
  let long = 68
  let hung = false

  function vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, a: number, b: number, c: number, mat: number, detail: number) {
    const o = v++ * STRIDE
    mesh[o] = x; mesh[o+1] = y; mesh[o+2] = z; mesh[o+3] = nx; mesh[o+4] = ny; mesh[o+5] = nz
    mesh[o+6] = a; mesh[o+7] = b; mesh[o+8] = c; mesh[o+9] = mat; mesh[o+10] = detail
  }
  function grid(rows: number, columns: number) { grids.push(rows, columns); shape += rows + 'x' + columns + ',' }

  // Rubber hose: a round tube along a Catmull-Rom curve with domed ends.
  // The frame is carried along the curve, so bends and curls never pinch.
  const cap = [-90, -55, -25], capEnd = [25, 55, 90]
  function hose(points: number[], count: number, rings: number, sides: number, mat: number, up: P3, detail = 0, flat = 1, from = 0, to = 1) {
    const total = rings + 1 + cap.length + capEnd.length
    let nx = up[0], ny = up[1], nz = up[2]
    const at = (i: number, k: number) => points[Math.max(0, Math.min(count - 1, i)) * 4 + k]
    for (let i = 0; i < total; i++) {
      const ring = Math.max(0, Math.min(rings, i - cap.length)), t = ring / rings
      const s = t * (count - 1), j = Math.min(count - 2, Math.floor(s)), f = s - j
      const f2 = f * f, f3 = f2 * f
      const a = -.5*f3+f2-.5*f, b = 1.5*f3-2.5*f2+1, c = -1.5*f3+2*f2+.5*f, d = .5*f3-.5*f2
      const da = -1.5*f2+2*f-.5, db = 4.5*f2-5*f, dc = -4.5*f2+4*f+.5, dd = 1.5*f2-f
      const p = [0,0,0,0], g = [0,0,0,0]
      for (let k = 0; k < 4; k++) {
        // Reflect the end points so the tangent never collapses there.
        const p0 = j ? at(j-1,k) : 2*at(0,k)-at(1,k), p3 = j+2 < count ? at(j+2,k) : 2*at(count-1,k)-at(count-2,k)
        p[k] = a*p0 + b*at(j,k) + c*at(j+1,k) + d*p3
        g[k] = da*p0 + db*at(j,k) + dc*at(j+1,k) + dd*p3
      }
      const gl = Math.hypot(g[0], g[1], g[2]) || 1, tx = g[0]/gl, ty = g[1]/gl, tz = g[2]/gl
      const dot = nx*tx + ny*ty + nz*tz
      nx -= tx*dot; ny -= ty*dot; nz -= tz*dot
      let nl = Math.hypot(nx, ny, nz)
      if (nl < 1e-3) { nx = ty; ny = tz; nz = tx; nl = Math.hypot(nx, ny, nz) || 1 }
      nx /= nl; ny /= nl; nz /= nl
      const bx = ty*nz-tz*ny, by = tz*nx-tx*nz, bz = tx*ny-ty*nx
      const lat = i < cap.length ? cap[i] : i > cap.length + rings ? capEnd[i - cap.length - rings - 1] : 0
      const sin = Math.sin(lat*Math.PI/180), cos = Math.max(1e-3, Math.cos(lat*Math.PI/180))
      const r = Math.max(.05, p[3]), slope = lat ? sin / cos : -g[3] / gl
      for (let q = 0; q <= sides; q++) {
        const w = q / sides * Math.PI * 2, cw = Math.cos(w), sw = Math.sin(w)
        const ox = nx*cw*flat + bx*sw, oy = ny*cw*flat + by*sw, oz = nz*cw*flat + bz*sw
        let mx = nx*cw/flat + bx*sw + tx*slope, my = ny*cw/flat + by*sw + ty*slope, mz = nz*cw/flat + bz*sw + tz*slope
        const ml = Math.hypot(mx, my, mz) || 1
        mx /= ml; my /= ml; mz /= ml
        // uv: distance along the bone, sine and cosine of the angle from the back
        vertex(p[0]+(ox*cos*r)+tx*sin*r, p[1]+(oy*cos*r)+ty*sin*r, p[2]+(oz*cos*r)+tz*sin*r, mx, my, mz,
          from + (to-from)*t, sw, cw, mat, detail)
      }
    }
    grid(total, sides + 1)
  }
  // Ellipsoid with an orientation given by three axes scaled to the radii.
  function ball(x: number, y: number, z: number, ax: P3, ay: P3, az: P3, mat: number, detail = 0, uvx = 0) {
    const lon = 14, lat = 9
    const ix = 1/(ax[0]**2+ax[1]**2+ax[2]**2), iy = 1/(ay[0]**2+ay[1]**2+ay[2]**2), iz = 1/(az[0]**2+az[1]**2+az[2]**2)
    for (let i = 0; i <= lat; i++) for (let j = 0; j <= lon; j++) {
      const b = i/lat*Math.PI, a = j/lon*Math.PI*2, sx = Math.sin(b)*Math.sin(a), sy = Math.cos(b), sz = Math.sin(b)*Math.cos(a)
      let mx = ax[0]*sx*ix+ay[0]*sy*iy+az[0]*sz*iz, my = ax[1]*sx*ix+ay[1]*sy*iy+az[1]*sz*iz, mz = ax[2]*sx*ix+ay[2]*sy*iy+az[2]*sz*iz
      const ml = Math.hypot(mx,my,mz) || 1
      mx /= ml; my /= ml; mz /= ml
      vertex(x+ax[0]*sx+ay[0]*sy+az[0]*sz, y+ax[1]*sx+ay[1]*sy+az[1]*sz, z+ax[2]*sx+ay[2]*sy+az[2]*sz, mx, my, mz, uvx, sy, sz, mat, detail)
    }
    grid(lat + 1, lon + 1)
  }

  function build(c: Float64Array, root: Root, head: HeadPose, extra: Extras, dt: number, loose: number) {
    v = 0; shape = ''; grids.length = 0; bones.length = 0
    const cr = Math.cos(root.roll), sr = Math.sin(root.roll)
    // Cat space → view space. `k` blends hips (0) to shoulders (1).
    const place = (x: number, y: number, z: number, yaw: number, k: number): P3 => {
      const s = Math.sin(yaw), q = Math.cos(yaw)
      const wave = root.shake * (k - .35)
      let X = x*q + z*s + root.sway*(1-k) + wave*y*.05, Y = y - wave*x*.05
      const Z = -x*s + z*q
      X -= root.px; Y -= root.py
      return [X*cr - Y*sr + root.px + root.x, X*sr + Y*cr + root.py + root.y, Z]
    }
    const yaw = (k: number) => root.hip + (root.chest - root.hip) * k
    const spine: number[] = []
    for (const [at, k] of [[H, 0], [M, .5], [C, 1], [N, 1]] as const) {
      const p = place(c[at], c[at+1], c[at+2], yaw(k), k)
      spine.push(...p, c[at+3])
    }
    const headAt = place(c[HEAD], c[HEAD+1], c[HEAD+2], root.chest, 1)
    // Finish the neck inside the skull. The seam stays hidden at every angle.
    spine.push(spine[12]*.45+headAt[0]*.55, spine[13]*.45+headAt[1]*.55, spine[14]*.45+headAt[2]*.55, c[N+3]*.92)
    const s0 = Math.sin(root.hip), q0 = Math.cos(root.hip)
    // "Up" of the first ring points away from the belly, so coats keep their side.
    const dy = c[M+1]-c[H+1], dz = c[M+2]-c[H+2]
    const back: P3 = [-dy*s0*cr - dz*sr, dz*cr - dy*s0*sr, -dy*q0]
    hose(spine, 5, 26, 20, 0, back)
    bones.push([...spine.slice(0,3)], [...spine.slice(4,7)], [...spine.slice(8,11)], [...spine.slice(12,15)], headAt)

    for (let side = 0; side < 2; side++) {
      const m = side ? 1 : -1
      // Front leg. The elbow gives whatever length the shoulder–paw distance leaves over.
      const fs = FS+side*4, fp = FP+side*3
      const a = place(c[fs], c[fs+1], c[fs+2], root.chest, 1), b = place(c[fp], c[fp+1], c[fp+2], root.feet[side], 1)
      // A raised paw goes around the skull, or rests on it. Never through it.
      const clear = Math.min(1, Math.max(0, (c[fp+1]-7)/6))
      if (clear) {
        const es = Math.sin(root.chest), eq = Math.cos(root.chest)
        const dx = b[0]-headAt[0]+m*eq*2, dy = b[1]-headAt[1], dz = b[2]-headAt[2]-m*es*2
        const deep = Math.hypot(dx/29, dy/24, dz/25)
        if (deep < 1) { const k = (1/Math.max(.2,deep)-1)*clear; b[0] += dx*k; b[1] += dy*k; b[2] += dz*k }
      }
      const span = Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2])
      const slack = Math.sqrt(Math.max(0, 25*25 - span*span)) * .30
      const es = Math.sin(root.chest), eq = Math.cos(root.chest)
      const ex = m*.55*eq - .75*es, ez = -m*.55*es - .75*eq
      const e: P3 = [(a[0]+b[0])/2 + ex*slack, (a[1]+b[1])/2 - slack*.12, (a[2]+b[2])/2 + ez*slack]
      const ra = c[fs+3]
      hose([b[0],b[1]+.8,b[2],5.1, e[0],e[1],e[2],ra*.74, a[0],a[1],a[2],ra], 3, 12, 12, 3, [es,0,eq], 0)
      paw(b, root.feet[side], extra.pads[side], c[FP+side*3+1] - 2.6, 1)
      bones.push(a, e, b)

      const hj = HJ+side*4, hk = HK+side*4, hp = HP+side*3
      const j = place(c[hj], c[hj+1], c[hj+2], root.hip, 0), k = place(c[hk], c[hk+1], c[hk+2], (root.hip+root.feet[2+side])/2, 0)
      const p = place(c[hp], c[hp+1], c[hp+2], root.feet[2+side], 0)
      hose([p[0],p[1]+.8,p[2],5.0, k[0],k[1],k[2],c[hk+3], j[0],j[1],j[2],c[hj+3]], 3, 14, 14, 3, [es,0,eq], 0)
      paw(p, root.feet[2+side], extra.pads[2+side], c[hp+1] - 2.6, 0)
      bones.push(j, k, p)
    }
    // Tail. A B-spline through the guide points gives the wanted curve, with no
    // corner anywhere. Every link then turns towards its own part of that curve:
    // quickly at the rump, later and softer at the tip.
    const start = place(c[TL], c[TL+1], c[TL+2], root.hip, 0)
    const inner: P3 = [spine[0]*.5+start[0]*.5, spine[1]*.5+start[1]*.5, spine[2]*.5+start[2]*.5]
    const guide: P3[] = [inner, start]
    for (let i = 1; i < TAIL; i++) {
      const u = i/(TAIL-1), k = root.raise, q = raised[i]
      const g = place(c[TL+i*3]+(q[0]-c[TL+i*3])*k, c[TL+i*3+1]+(q[1]-c[TL+i*3+1])*k, c[TL+i*3+2]+(q[2]-c[TL+i*3+2])*k, root.hip, 0)
      const a = root.tail*1.25*u*(2-u)*.8, X = g[0]-start[0], Y = g[1]-start[1]
      guide.push([start[0] + X*Math.cos(a) - Y*Math.sin(a), start[1] + X*Math.sin(a) + Y*Math.cos(a) + root.curl*u*u*1.5, g[2]])
    }
    const spans = guide.length + 1, knot = (i: number, k: number) => {
      if (i < 1) return 2*guide[0][k]-guide[1][k]
      const n = guide.length
      return i > n ? 2*guide[n-1][k]-guide[n-2][k] : guide[i-1][k]
    }
    let total = 0
    for (let i = 0; i <= 64; i++) {
      const t = i/64*(spans-2), j = Math.min(spans-3, Math.floor(t)), f = t-j, g = 1-f
      const w = [g*g*g/6, (3*f*f*f-6*f*f+4)/6, (-3*f*f*f+3*f*f+3*f+1)/6, f*f*f/6]
      for (let k = 0; k < 3; k++) curve[i*3+k] = w[0]*knot(j,k)+w[1]*knot(j+1,k)+w[2]*knot(j+2,k)+w[3]*knot(j+3,k)
      if (i) total += Math.hypot(curve[i*3]-curve[i*3-3], curve[i*3+1]-curve[i*3-2], curve[i*3+2]-curve[i*3-1])
      run[i] = total
    }
    // Between two poses the guides bunch up. The tail keeps its length regardless,
    // a little shorter in the air so that a hard swing stays on the page.
    const step = total/LINKS, full = loose > .5 ? 56 : 68
    long = !hung || dt <= 0 ? full : long + (full-long)*(1-Math.exp(-dt/.14))
    const bone = long/LINKS
    let px = curve[0], py = curve[1], pz = curve[2]
    for (let i = 0, j = 0; i < LINKS; i++) {
      const s = step*(i+1)
      while (j < 63 && run[j+1] < s) j++
      const f = Math.min(1, (s-run[j])/Math.max(1e-6, run[j+1]-run[j])), at = (k: number) => curve[j*3+k]+(curve[j*3+3+k]-curve[j*3+k])*f
      const x = at(0), y = at(1), z = at(2), l = Math.hypot(x-px, y-py, z-pz) || 1
      aim[i*3] = (x-px)/l; aim[i*3+1] = (y-py)/l; aim[i*3+2] = (z-pz)/l
      px = x; py = y; pz = z
    }
    let energy = 0
    if (!hung || dt <= 0) { link.set(aim); spin.fill(0) }
    else {
      const steps = Math.max(1, Math.ceil(dt/.008)), h = dt/steps
      // Air drags the tail against the way the page moves.
      const wx = -root.driftX*.30, wy = -root.driftY*.30
      for (let i = 0; i < LINKS; i++) {
        const o = i*3, u = i/(LINKS-1), x = link[o], y = link[o+1], z = link[o+2]
        spin[o] += -z*wy*u; spin[o+1] += z*wx*u; spin[o+2] += (x*wy-y*wx)*u
      }
      for (let n = 0; n < steps; n++) {
        for (let i = 0; i < LINKS; i++) {
          // Shortest turn from this link to its target, as a rotation vector.
          const o = i*3, ax = link[o], ay = link[o+1], az = link[o+2], bx = aim[o], by = aim[o+1], bz = aim[o+2]
          let cx = ay*bz-az*by, cy = az*bx-ax*bz, cz = ax*by-ay*bx
          const sin = Math.hypot(cx, cy, cz), dot = ax*bx+ay*by+az*bz, angle = Math.atan2(sin, dot)
          // Straight about: swing out sideways, the whole tail the same way round.
          if (sin < .05 && dot < 0) { cz += .05; const l = Math.hypot(cx,cy,cz); cx *= angle/l; cy *= angle/l; cz *= angle/l }
          else { const k = sin > 1e-6 ? angle/sin : 1; cx *= k; cy *= k; cz *= k }
          twist[o] = cx; twist[o+1] = cy; twist[o+2] = cz
        }
        for (let i = 0; i < LINKS; i++) {
          const o = i*3, u = i/(LINKS-1), w = (27-14*u)*(1-loose*.30), z = .66-.12*u
          let wx = 0, wy = 0, wz = 0
          // Each link also shares its error with its neighbours, which keeps the bend even.
          const a = Math.max(0,i-1)*3, b = Math.min(LINKS-1,i+1)*3
          const tx = twist[o]*.5+(twist[a]+twist[b])*.25, ty = twist[o+1]*.5+(twist[a+1]+twist[b+1])*.25, tz = twist[o+2]*.5+(twist[a+2]+twist[b+2])*.25
          const mx = (spin[a]+spin[b])*.5-spin[o], my = (spin[a+1]+spin[b+1])*.5-spin[o+1], mz = (spin[a+2]+spin[b+2])*.5-spin[o+2]
          spin[o] += (tx*w*w - 2*z*w*spin[o] + mx*26)*h; spin[o+1] += (ty*w*w - 2*z*w*spin[o+1] + my*26)*h; spin[o+2] += (tz*w*w - 2*z*w*spin[o+2] + mz*26)*h
          const fast = Math.hypot(spin[o],spin[o+1],spin[o+2]), k = fast > 24 ? 24/fast : 1
          wx = spin[o] *= k; wy = spin[o+1] *= k; wz = spin[o+2] *= k
          const x = link[o], y = link[o+1], q = link[o+2]
          const X = x+(wy*q-wz*y)*h, Y = y+(wz*x-wx*q)*h, Z = q+(wx*y-wy*x)*h, l = Math.hypot(X,Y,Z) || 1
          link[o] = X/l; link[o+1] = Y/l; link[o+2] = Z/l
          if (n === steps-1) energy = Math.max(energy, fast*2.2, Math.hypot(tx,ty,tz)*16)
        }
      }
    }
    hung = true
    const tp: number[] = []
    let at: P3 = [curve[0], curve[1], curve[2]]
    for (let i = 0; i <= LINKS; i++) {
      const u = i/LINKS
      if (i) at = [at[0]+link[i*3-3]*bone, at[1]+link[i*3-2]*bone, at[2]+link[i*3-1]*bone]
      // The page ends 24 px below the ledge. Ease the curve flat well before it.
      const low = -34 + at[2]*.158 - at[1], y = low > 0 ? at[1]+low-12.5*(1-Math.exp(-low/12.5)) : at[1]
      tp.push(at[0], y, at[2], 5.75-.55*u-1.0*u**4)
      if (i%2 === 0) bones.push([at[0], y, at[2]])
    }
    hose(tp, LINKS+1, 48, 14, 4, [0,.3,1])

    // Head
    const sy = Math.sin(head.yaw), cy = Math.cos(head.yaw), sp = Math.sin(head.pitch), cp = Math.cos(head.pitch)
    const rr = head.roll + root.roll + root.shake*.05, sz = Math.sin(rr), cz = Math.cos(rr)
    // yaw(y) · pitch(x), then roll in the picture plane
    const axis = (x: number, y: number, z: number): P3 => {
      const Y = y*cp + z*sp, Z = -y*sp + z*cp
      const X = x*cy + Z*sy, W = -x*sy + Z*cy
      return [X*cz - Y*sz, X*sz + Y*cz, W]
    }
    const ex = axis(1,0,0), ey = axis(0,1,0), ez = axis(0,0,1)
    const inHead = (x: number, y: number, z: number): P3 =>
      [headAt[0]+ex[0]*x+ey[0]*y+ez[0]*z, headAt[1]+ex[1]*x+ey[1]*y+ez[1]*z, headAt[2]+ex[2]*x+ey[2]*y+ez[2]*z]
    for (let i = 0; i < skull.pos.length; i++) {
      const [x,y,z] = skull.pos[i], [nx,ny,nz] = skull.nor[i], p = inHead(x,y,z)
      vertex(p[0],p[1],p[2], ex[0]*nx+ey[0]*ny+ez[0]*nz, ex[1]*nx+ey[1]*ny+ez[1]*nz, ex[2]*nx+ey[2]*ny+ez[2]*nz, x,y,z, 1, 0)
    }
    grid(HEAD_V+1, HEAD_U+1)
    for (let side = 0; side < 2; side++) {
      const m = side ? 1 : -1, out = head.ears[side*2], fold = head.ears[side*2+1]
      // Triangular ear, rounded tip, bent about its own base.
      const co = Math.cos(out), so = Math.sin(out)
      const ear = (x: number, y: number, z: number, r: number) => {
        const dx = x-13.6, h = y-10
        const X = dx*co + h*so, Yy = -dx*so + h*co
        return [...inHead(m*(13.6+X), 10+Yy*Math.cos(fold), z - Yy*Math.sin(fold)), r]
      }
      const pts = [...ear(13.2,8,-1,11.4), ...ear(15.2,18,-1.4,8.2), ...ear(17.4,27.5,-1.2,4.4), ...ear(18.6,33.4,-.6,1.9)]
      const o = v
      hose(pts, 4, 12, 14, 2, ez, 0, .46)
      for (let i = o; i < v; i++) {
        const q = i*STRIDE, along = mesh[q+6]
        // Front half carries the inner ear. x keeps the patch colour of that side.
        mesh[q+6] = m; mesh[q+10] = mesh[q+8]; mesh[q+8] = along
      }
      bones.push(pts.slice(0,3), pts.slice(12,15))
    }

    if (extra.collar) {
      // Sits square to the spine just above the shoulders, whatever the pose.
      const k = .22, at = (i: number) => spine[8+i]*(1-k)+spine[12+i]*k
      const turn = root.chest + Math.max(-.7, Math.min(.7, head.yaw-root.chest))*.4, s = Math.sin(turn), q = Math.cos(turn)
      const n: P3 = [spine[12]-spine[8], spine[13]-spine[9], spine[14]-spine[10]], nl = Math.hypot(...n) || 1
      n[0] /= nl; n[1] /= nl; n[2] /= nl
      // Front of the ring: where the chest faces, flattened into the ring's plane.
      const f: P3 = [s*cr, s*sr, q], along = f[0]*n[0]+f[1]*n[1]+f[2]*n[2]
      f[0] -= n[0]*along; f[1] -= n[1]*along; f[2] -= n[2]*along
      const fl = Math.hypot(...f) || 1
      f[0] /= fl; f[1] /= fl; f[2] /= fl
      const e: P3 = [n[1]*f[2]-n[2]*f[1], n[2]*f[0]-n[0]*f[2], n[0]*f[1]-n[1]*f[0]]
      const r = extra.collar === 3 ? 3.5 : 2.3, wide = spine[11]*(1-k)+spine[15]*k + (extra.collar === 3 ? .6 : .2)
      const mat = extra.collar === 1 ? 5 : extra.collar === 2 ? 8 : 7
      const around = (a: number, rad: number, lift = 0): P3 => {
        const x = Math.sin(a)*rad, z = Math.cos(a)*rad
        return [at(0)+e[0]*x+f[0]*z+n[0]*lift, at(1)+e[1]*x+f[1]*z+n[1]*lift, at(2)+e[2]*x+f[2]*z+n[2]*lift]
      }
      const ring: number[] = []
      for (let i = 0; i <= 12; i++) ring.push(...around(i/12*Math.PI*2 + Math.PI, wide), r)
      hose(ring, 13, 36, 8, mat, n)
      const front = around(0, wide + 1.4, -1.6)
      const fx: P3 = [q,0,-s], fz: P3 = [s,0,q]
      if (extra.collar === 1) {
        const b = extra.bell, X = Math.sin(b)*4.4, Y = -Math.cos(b)*3.4
        const at: P3 = [front[0]+q*X+s*1.2, front[1]+Y, front[2]-s*X+q*1.2]
        ball(at[0],at[1],at[2],[3.9*q,0,-3.9*s],[0,3.9,0],[3.9*s,0,3.9*q],6+3)
        ball(at[0]+s*2.7,at[1]-1.1,at[2]+q*2.7,[1.3*q,0,-1.3*s],[0,1.3,0],[1.4*s,0,1.4*q],10)
      } else if (extra.collar === 2) {
        const open = 1+extra.bow
        for (const m of [-1,1]) {
          const w = 6.6, h = 4.8*open, r = .34*m
          ball(front[0]+fx[0]*m*6.4+fz[0]*1.4, front[1]-.6, front[2]+fx[2]*m*6.4+fz[2]*1.4,
            [w*q*Math.cos(r),w*Math.sin(r),-w*s*Math.cos(r)],[-h*q*Math.sin(r),h*Math.cos(r),h*s*Math.sin(r)],[2.6*fz[0],0,2.6*fz[2]],11)
        }
        ball(front[0]+fz[0]*2.2,front[1]-.6,front[2]+fz[2]*2.2,[2.8*q,0,-2.8*s],[0,2.8,0],[2.6*s,0,2.6*q],8)
      } else {
        const b = extra.scarf, base = around(.55, wide+1.2, -1)
        const px = Math.sin(b), py = -Math.cos(b)
        const pts: number[] = []
        for (let i = 0; i < 4; i++) { const l = i*5.2; pts.push(base[0]+q*(px*l+i*.9)+s*i*.5, base[1]+py*l, base[2]-s*px*l+q*i*.5, i<3?4.0:4.4) }
        hose(pts, 4, 10, 10, 7, fz, 1, .5)
      }
    }
    if (shape !== lastShape) {
      lastShape = shape
      const list: number[] = []
      let base = 0
      for (let g = 0; g < grids.length; g += 2) {
        const rows = grids[g], cols = grids[g+1]
        for (let i = 0; i < rows-1; i++) for (let j = 0; j < cols-1; j++) {
          const a = base+i*cols+j, b = a+cols
          list.push(a, b, a+1, a+1, b, b+1)
        }
        base += rows*cols
      }
      indices = new Uint16Array(list)
      return { mesh, verts: v, indices, changed: true, energy, head: headAt, axes: [ex,ey,ez] as [P3,P3,P3] }
    }
    return { mesh, verts: v, indices, changed: false, energy, head: headAt, axes: [ex,ey,ez] as [P3,P3,P3] }

    function paw(p: P3, turn: number, pads: number, lift: number, front: number) {
      const s = Math.sin(turn), q = Math.cos(turn), l = 1.6
      // A raised paw tips over, so its pads show for a moment.
      const tip = Math.min(1.25, Math.max(0, lift) * .035 + pads * 1.1), ct = Math.cos(tip), st = Math.sin(tip)
      const X: P3 = [5.7*q, 0, -5.7*s], Y: P3 = [-4.7*s*st, 4.7*ct, -4.7*q*st], Z: P3 = [6.7*s*ct, 6.7*st, 6.7*q*ct]
      ball(p[0]+s*l, p[1]+.6, p[2]+q*l, X, Y, Z, 3, 1, front ? .1 : .2)
      if (pads > .02) {
        const k = Math.min(1, pads*1.4), dn: P3 = [-Y[0]/4.7, -Y[1]/4.7, -Y[2]/4.7], fw: P3 = [Z[0]/6.7, Z[1]/6.7, Z[2]/6.7]
        const spot = (dx: number, df: number, r: number) => ball(p[0]+s*l+dn[0]*3.6+fw[0]*df+q*dx, p[1]+.6+dn[1]*3.6+fw[1]*df, p[2]+q*l+dn[2]*3.6+fw[2]*df-s*dx,
          [r*q*k,0,-r*s*k],[dn[0]*1.7*k,dn[1]*1.7*k,dn[2]*1.7*k],[fw[0]*r*k,fw[1]*r*k,fw[2]*r*k],12)
        spot(0,-1.1,2.5); spot(-2.9,2.9,1.15); spot(0,3.9,1.2); spot(2.9,2.9,1.15)
      }
    }
  }
  return { build, bones, rest() { hung = false } }
}
