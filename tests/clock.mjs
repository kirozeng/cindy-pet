/** For addInitScript: a page that only moves when `step` tells it to, with the same random numbers every time. */
export function clock() {
  let now = 1000, id = 0, frames = new Map(), seed = 7
  const timers = new Map()
  Math.random = () => (seed = seed*16807%2147483647)/2147483647
  performance.now = () => now
  window.requestAnimationFrame = fn => { frames.set(++id, fn); return id }; window.cancelAnimationFrame = key => frames.delete(key)
  window.setTimeout = (fn, ms = 0, ...rest) => { timers.set(++id, [now+ms, () => fn(...rest)]); return id }; window.clearTimeout = key => timers.delete(key)
  window.step = ms => {
    now += ms
    for (const [key, [at, fn]] of [...timers]) if (at <= now) { timers.delete(key); fn() }
    const due = [...frames.values()]; frames = new Map(); for (const fn of due) fn(now)
  }
}
