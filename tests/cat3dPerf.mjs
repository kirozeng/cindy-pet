// The pets side by side: same page, same host messages, one pet at a time. `none` is the page without a pet.
// CPU is the summed process time of the whole browser, GPU process included.
import { writeFileSync, mkdirSync, statSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { resolve } from 'node:path'
import { lab, dist, pages } from './cat3dLab.mjs'

const rows = []
const drag = (l, ms) => l.page.evaluate(ms => new Promise(done => {
  const start = performance.now()
  window.send(0, { kind: 'down', x: 44, y: 34 }); window.send(0, { kind: 'dragstart', left: 100, lift: 0, x: 44, y: 34 })
  const step = now => {
    const t = (now - start) / 1000, left = 160 + Math.sin(t * 4) * 90, lift = 50 + Math.sin(t * 2.6) * 30
    window.frames_[0].style.translate = (left - 100) + 'px ' + -lift + 'px'
    window.send(0, { kind: 'drag', left, lift, x: 44, y: 34 })
    if (now - start < ms) requestAnimationFrame(step); else { window.send(0, { kind: 'cancel' }); window.frames_[0].style.translate = ''; done() }
  }
  requestAnimationFrame(step)
}), ms)
const touch = async l => { await l.send(0, { kind: 'leave' }); await l.send(0, { kind: 'down', x: 44, y: 34 }); await l.send(0, { kind: 'up', x: 44, y: 34 }) }
const scenes = [
  // Touching the cat restarts its 4.8 s wait. After that it gets bored and fidgets.
  ['静坐', async l => { await touch(l); await l.page.waitForTimeout(1300) }, 3000, null],
  ['发呆小动作', async l => { await touch(l); await l.page.waitForTimeout(5000) }, 5000, null],
  ['跟随指针', async () => {}, 4000, (l, ms) => l.page.evaluate(ms => new Promise(done => { const s = performance.now(), f = n => { const t = (n - s) / 1000; window.send(0, { kind: 'pointer', x: 44 + Math.sin(t * 2) * 110, y: 30 + Math.cos(t * 1.6) * 40 }); n - s < ms ? requestAnimationFrame(f) : done() }; requestAnimationFrame(f) }), ms)],
  ['拖拽', async () => {}, 4000, drag],
  ['睡眠', async l => { await l.send(0, { kind: 'leave' }); await touch(l); await l.page.waitForTimeout(24000) }, 9600, null],
  ['干活中', async l => { await l.send(0, { kind: 'activity', state: 'running' }); await touch(l); await l.page.waitForTimeout(4000) }, 20000, null],
]
for (const kind of process.env.PET ? [process.env.PET] : ['none', 'cat', 'dog', 'fish', 'lizard', 'owl', 'turtle', 'sheep', 'duck', 'pony', 'rabbit']) {
  const l = await lab([{ profile: { pet: kind === 'none' ? 'cat' : kind } }], { columns: 1, live: true })
  if (kind === 'none') await l.page.evaluate(() => { window.frames_[0].remove(); window.send = () => {} ; window.layout = () => {} })
  const cdp = await l.browser.newBrowserCDPSession()
  const cpu = async () => (await cdp.send('SystemInfo.getProcessInfo')).processInfo.reduce((n, p) => { n[p.type === 'GPU' ? 'gpu' : 'rest'] += p.cpuTime; return n }, { gpu: 0, rest: 0 })
  for (const [name, prepare, ms, run] of scenes) {
    if (kind === 'none' && (name !== '静坐')) continue
    await prepare(l)
    const go = () => run && kind !== 'none' ? run(l, ms) : l.page.waitForTimeout(ms)
    const a = await cpu(), t = performance.now()
    await go()
    const b = await cpu(), wall = performance.now() - t
    let frames = null
    if (kind !== 'none') {
      if (name === '静坐' || name === '发呆小动作') await prepare(l)
      await l.browser.startTracing(l.page, { categories: ['disabled-by-default-devtools.timeline.frame', 'devtools.timeline.frame', 'devtools.timeline'] })
      const s = performance.now(); await go(); const span = performance.now() - s
      const trace = JSON.parse((await l.browser.stopTracing()).toString())
      frames = trace.traceEvents.filter(e => e.name === 'DrawFrame').length / span * 1000
    }
    rows.push({ kind, scene: name, cpuPercent: +(((b.rest - a.rest) + (b.gpu - a.gpu)) * 1e5 / wall).toFixed(1), gpuProcess: +((b.gpu - a.gpu) * 1e5 / wall).toFixed(1), fps: frames && +frames.toFixed(1) })
    console.log(JSON.stringify(rows.at(-1)))
  }
  await l.browser.close()
}
const size = kind => { const html = pages[kind](); return { bytes: Buffer.byteLength(html), gzip: gzipSync(html, { level: 9 }).length } }
const result = { rows, size: size('3d') }
mkdirSync(resolve(dist, 'cat3d'), { recursive: true }); writeFileSync(resolve(dist, 'cat3d/perf.json'), JSON.stringify(result, null, 2) + '\n')
console.log(JSON.stringify(result.size))
