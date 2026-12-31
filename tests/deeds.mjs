// Shared bench of dogs.mjs and lizards.mjs: every deed of a pet at 60 Hz on a canvas of the chat's size. Nothing may pop for a
// single frame, leave the picture, or fail to settle.
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const only = process.argv.slice(2).map(Number), browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 700, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'no-preference' }), errors = []
page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
await page.addInitScript(() => {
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
})
await page.goto(pathToFileURL(resolve(import.meta.dirname, '../dist/cat3d/pets.html')).href)
export const parts = () => page.evaluate(() => parts)
/** Goes through all looks, or those whose numbers are on the command line. A `restless` pet does things of its own between
 *  deeds, up to five seconds long: what counts is that it comes back to rest at all, not that it stays there. */
export async function watch(kind, looks, { restless = false } = {}) {
  let failed = 0
  for (const [i, dog] of looks.entries()) {
    if (only.length && !only.includes(i)) continue
    const report = await page.evaluate(async ({ kind, dog, restless }) => {
      const size = document.createElement('style'); document.head.append(size)
      size.textContent = '.row{height:60px}.row .pet{flex:none;width:88px}.row .winter-mascot{left:25px;margin:0}'
      // Only the one at its real size is watched. The large ones would cost time.
      show(kind); pets.filter(p => p.el.closest('#big')).forEach(p => p.stage.visible(false)); look({ dog, dark: false })
      dispatchEvent(new Event('resize'))
      const { el, stage } = pets.find(p => p.kind === kind && p.el.closest('#row')), from = el.parentElement.querySelector('canvas')
      const to = document.createElement('canvas'), pen = to.getContext('2d', { willReadFrequently: true }); to.width = from.clientWidth*2; to.height = from.clientHeight*2
      const tell = () => new Promise(done => queueMicrotask(done)), W = to.width, H = to.height, wrong = []
      const shoot = () => { pen.clearRect(0, 0, W, H); pen.drawImage(from, 0, 0); return pen.getImageData(0, 0, W, H).data }
      const apart = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])+Math.abs(a[i+3]-b[i+3]) > 90) n++; return n }
      const outside = data => { let n = 0; for (let y = 0; y < H; y++) for (const x of [0, W-1]) if (data[(y*W+x)*4+3] > 40) n++; for (let x = 0; x < W; x++) for (const y of [0, H-1]) if (data[(y*W+x)*4+3] > 40) n++; return n }
      const run = async (ms, each) => { for (let t = 0; t < ms; t += 1000/60) { step(1000/60); await tell(); each?.(t) } }
      // A fresh start, so that nothing it was doing on its own in the last run is still going on.
      stage.visible(false); stage.visible(true); stage.leave(); await run(2500); const calm = shoot()
      const scenes = [...groups.flatMap(([, deeds]) => deeds), ...['running', 'waiting', 'failed', 'done'].map(name => [name, 'task-'+name]), ['睡觉', 'sleep']]
      for (const [label, deed] of scenes) {
        if (/^(dream|shake|rouse|keyWake)$/.test(deed)) { act('sleep'); await run(4500) }
        deed.startsWith('task-') ? work(deed.slice(5)) : act(deed)
        await tell() // the stage hears of a nap from an observer, always before the next frame
        const waits = [...deed.matchAll(/=(\d+)/g)].reduce((sum, [, ms]) => sum + +ms, 0)
        // Two frames ago, the last one and this one: one that differs from both of its neighbours, while those agree, is a pop.
        let before = null, last = shoot(), over = 0, pops = [], least = Infinity
        await run((deed.startsWith('ponder') || deed.startsWith('bored') ? 9500 : 5200)+waits, t => {
          const now = shoot(); let filled = 0
          for (let i = 3; i < now.length; i += 16) if (now[i] > 40) filled++
          least = Math.min(least, filled); over = Math.max(over, outside(now))
          if (before) { const a = apart(before, last), b = apart(last, now), c = apart(before, now); if (Math.min(a, b) > 260 && c < Math.min(a, b)*.35) pops.push(Math.round(t)) }
          before = last; last = now
        })
        if (deed.startsWith('task-') || deed === 'sleep' || deed === 'dream') { work('idle'); if (el.hasAttribute('data-napping')) act('sleep'); await run(5000) }
        let rest = Infinity
        if (restless) for (let i = 0; i < 40 && (i < 4 || rest > 220); i++) await run(250, () => { rest = Math.min(rest, apart(shoot(), calm)) })
        else { await run(1500); rest = apart(shoot(), calm) }
        if (over || pops.length || least < 300 || rest > 220) wrong.push({ label, over, pops, least, rest })
      }
      size.remove()
      return { size: [W, H], scenes: scenes.length, wrong }
    }, { kind, dog, restless })
    failed += report.wrong.length
    console.log(...Object.values(dog), JSON.stringify(report))
  }
  await browser.close()
  if (errors.length) throw new Error(errors.join('\n'))
  if (failed) process.exitCode = 1
  else console.log('PASS')
}
