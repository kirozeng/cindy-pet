// Adapted from WinterMascot.tsx in Cindy #19766, Copyright 2026 XD Inc., Apache-2.0.
/** The parts of the SVG cat that mascot.ts moves or measures by hand. */
export function figure(el: HTMLElement) {
  let layers = Array.from(el.querySelectorAll<SVGElement>('[data-depth]'))
  let pupils = Array.from(el.querySelectorAll<SVGEllipseElement>('.winter-pupil'))
  // Pointer moves can arrive in bursts. Keep the last serialized values so a
  // move that lands in the same visible pixel does not trigger another style
  // or SVG attribute mutation. The two-decimal quantization is below a pixel
  // at the 38 × 37 mascot size and keeps the gaze visually unchanged.
  const layerCache = new WeakMap<SVGElement, { offset?: string; width?: string }>()
  const pupilCache = new WeakMap<SVGEllipseElement, { cx?: string; cy?: string }>()
  let lastPitch = 0
  return {
    pose(t: number, x: number, y: number, pitch = 0) {
      if (pitch !== lastPitch) {
        lastPitch = pitch
        if (pitch) el.style.setProperty('--gaze-pitch', String(pitch))
        else el.style.removeProperty('--gaze-pitch')
      }
      if (!pupils[0]?.isConnected || !layers[0]?.isConnected) {
        layers = Array.from(el.querySelectorAll<SVGElement>('[data-depth]'))
        pupils = Array.from(el.querySelectorAll<SVGEllipseElement>('.winter-pupil'))
      }
      for (const layer of layers) {
        const side = Number(layer.dataset.side) || 0
        const offset = `${(Number(layer.dataset.depth) * t - side * 2 * t * t).toFixed(2)}px`
        const width = (1 - Math.max(0, side * t) * .26).toFixed(3)
        const previous = layerCache.get(layer) ?? {}
        if (previous.offset !== offset) { layer.style.setProperty('--offset', offset); previous.offset = offset }
        if (previous.width !== width) { layer.style.setProperty('--width', width); previous.width = width }
        layerCache.set(layer, previous)
      }
      const n = Math.max(1, Math.hypot(x, y))
      for (const pupil of pupils) {
        const cx = (1.65 * x / n).toFixed(2)
        const cy = ((pitch ? 2.35 : .92) * y / n).toFixed(2)
        const previous = pupilCache.get(pupil) ?? {}
        if (previous.cx !== cx) { pupil.setAttribute('cx', cx); previous.cx = cx }
        if (previous.cy !== cy) { pupil.setAttribute('cy', cy); previous.cy = cy }
        pupilCache.set(pupil, previous)
      }
    },
    /** Which ear is under a point of the 38 × 37 mascot box. */
    earAt(x: number, y: number): 'left' | 'right' | null {
      const box = el.getBoundingClientRect()
      for (const side of ['left', 'right'] as const) {
        const path = el.querySelector<SVGPathElement>('.ear-' + side)
        const matrix = path?.getScreenCTM()
        if (!path || !matrix) continue
        for (const [dx, dy] of [[0,0],[1.4,0],[-1.4,0],[0,1.4],[0,-1.4]]) {
          const p = new DOMPoint(box.left + (x + dx) * box.width / 38, box.top + (y + dy) * box.height / 37)
          if (path.isPointInFill(p.matrixTransform(matrix.inverse()))) return side
        }
      }
      return null
    },
    tailAt: (x: number, y: number) => x > 23 && (y > 36 || x > 35),
    /** Whether the ears hang over what is next to them. */
    hangs: () => false,
    /** Where a paw goes for the toy: sideways -1…1, and how high 0…1. */
    reach(x: number, high: number) {
      el.style.setProperty('--lure-side', `${(x * 5).toFixed(2)}px`)
      el.style.setProperty('--lure-rise', `${(-15 - high * 7).toFixed(2)}px`)
    },
    /** Drops every scripted animation, but leaves those of the stylesheet. */
    still() {
      for (const a of el.getAnimations({ subtree: true })) if (!('animationName' in a)) a.cancel()
    },
  }
}
