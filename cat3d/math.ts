export type V3 = [x: number, y: number, z: number]

export const DEG = Math.PI / 180
export const between = (lo: number, hi: number) => lo + (hi - lo) * Math.random()
export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n))
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
/** The same angle within half a turn of zero. */
export const wrap = (a: number) => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI

export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const mix = (a: V3, b: V3, t: number) => add(scale(a, 1 - t), b, t)
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const size = (a: V3) => Math.sqrt(dot(a, a))
export const unit = (a: V3) => scale(a, 1 / (size(a) || 1))
