// The mane of the pony: a few big locks. Each is fixed to the head where it grows and hangs free from there on, so a turn or a toss
// runs through it and dies down at its end.
import { add, cross, dot, mix, scale, size, unit, type V3 } from './math.ts'
import type { Hair } from './rig.ts'

type P4 = [x: number, y: number, z: number, r: number]
/** `path` in head space. Its first `fixed` points never leave their place on the head. `flat`: how thick it is for its width, `up`
 *  the side it shows. `limp`: how much its own weight takes it down. */
export type Lock = { path: P4[], fixed: number, flat: number, up: V3, limp?: number, rings?: number }
export const MANE = 13

export const mane = (locks: Lock[]) => (): Hair => {
  const ways: V3[][] = locks.map(() => []), spins: V3[][] = locks.map(() => []), pushes: V3[][] = locks.map(() => [])
  // How far the side each shows has turned about its root.
  const turned = locks.map(() => 0)
  let was: V3 | null = null, speed: V3 = [0,0,0]
  return ({ at, axes }, dt, { hose, free, along, over, fine }) => {
    const onHead = (p: ArrayLike<number>) => axes.reduce((sum, axis, k) => add(sum, axis, p[k]), [0,0,0] as V3)
    const fresh = dt <= 0 || !was, now = fresh ? [0,0,0] as V3 : scale(add(at, was!, -1), 1/Math.max(dt, 1/240)), jolt = scale(add(now, speed, -1), -1)
    speed = now; was = at
    let energy = 0
    locks.forEach(({ path, fixed, flat, up, limp = 0, rings = 22 }, which) => {
      const n = path.length-1, link = ways[which], spin = spins[which], push = pushes[which], far = Math.max(1, n-fixed)
      const aim = path.slice(1).map((p, i): V3 => {
        const way = unit(onHead(p.map((v, k) => v-path[i][k])))
        return i < fixed-1 ? way : along(unit(add(way, [0,-1,0], limp*(1 - .7*Math.max(0, -way[1])))))
      })
      if (fresh || !link.length) aim.forEach((way, i) => { link[i] = way; spin[i] = [0,0,0] })
      else {
        const steps = Math.max(1, Math.ceil(dt/.006)), h = dt/steps
        for (let i = 0; i < n; i++) {
          if (i < fixed-1) { link[i] = aim[i]; spin[i] = [0,0,0]; continue }
          // Later and softer towards the end.
          const u = (i-fixed+1)/far, w = 22 - 10*u, z = .36 + .08*u, kick = cross(link[i], scale(jolt, .020*(.35+u)))
          spin[i] = add(spin[i], kick, Math.min(1, 6/(size(kick) || 1)))
          for (let s = 0; s < steps; s++) {
            const axis = cross(link[i], aim[i]), sin = size(axis), angle = Math.atan2(sin, dot(link[i], aim[i])), lag = i ? add(spin[i-1], spin[i], -1) : [0,0,0] as V3
            spin[i] = add(add(scale(spin[i], 1 - 2*z*w*h), scale(axis, angle/(sin || 1)), w*w*h), lag, 8*h)
            link[i] = unit(add(link[i], cross(spin[i], link[i]), h))
            if (s === steps-1) energy = Math.max(energy, size(spin[i])*2.2, angle*16)
          }
        }
      }
      let p = add(at, onHead(path[0]))
      const points = [[...p, path[0][3]]], show = mix(onHead(up), [0,1,0], fixed > n ? 0 : over)
      for (let i = 0; i < n; i++) {
        const [x, y, z, r] = path[i+1], from = path[i]
        p = add(p, link[i], Math.hypot(x-from[0], y-from[1], z-from[2]))
        if (i+1 >= fixed) {
          // Out of head and body, but not all at once: where a lock is caught between the two it would jump from one side to the other. On the back there is only one way out.
          const way = add(free(p, r*flat*.75, show), p, -1)
          push[i] = fresh || !push[i] ? way : mix(push[i], way, 1 - Math.exp(-dt/(.05 - .04*over)))
          p = add(p, push[i])
        }
        points.push([...p, r])
      }
      // That side turns no faster than one can follow, and stays where it is while the lock points that way itself: it would flip there.
      const root = link[0], across = (way: V3) => add(way, root, -dot(way, root)), front = unit(across(onHead(up))), beside = cross(root, front), face = across(show)
      const turn = Math.atan2(dot(face, beside), dot(face, front)) - turned[which], near = Math.atan2(Math.sin(turn), Math.cos(turn))
      turned[which] += fresh ? near : Math.max(-10*dt, Math.min(10*dt, near*(1 - Math.exp(-dt*dot(face, face)/.04))))
      hose(points, fine ? rings+7 : rings, fine ? 22 : 14, MANE, add(scale(front, Math.cos(turned[which])), beside, Math.sin(turned[which])), 0, Math.sqrt(flat))
    })
    return energy
  }
}
