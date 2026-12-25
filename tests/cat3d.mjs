// Lifecycle checks for the 3D prototype: what may draw, when, and what remains when WebGL goes away.
import assert from 'node:assert/strict'
import { lab } from './cat3dLab.mjs'

const l = await lab([{ profile: { fur: '#1c1b21', eyes: '#fbf9f4', pattern: 'solid', collar: 'bell' } }], { columns: 1, live: true })
const { page, send, inside } = l
const wait = ms => page.waitForTimeout(ms)
await inside(0, () => {
  window.draws = 0
  const p = WebGL2RenderingContext.prototype, draw = p.drawElements
  p.drawElements = function (...a) { window.draws++; return draw.apply(this, a) }
})
const draws = async ms => { const a = await inside(0, () => window.draws); await wait(ms); return await inside(0, () => window.draws) - a }
const state = () => inside(0, () => ({ live: document.querySelector('.winter-mascot').hasAttribute('data-3d'),
  svg: document.querySelector('.winter-cat-art').checkVisibility(), canvas: document.querySelector('canvas.cat3d')?.checkVisibility() ?? false }))
const context = window => page.evaluate(w => window.frames_[0].contentWindow.postMessage({ jsonrpc: '2.0', method: 'ui/notifications/host-context-changed', params: { cindy: { window: w } } }, '*'), window)
const report = {}
const rejected = []
page.on('console', m => { if (m.text().startsWith('Ignoring non-JSON-RPC')) rejected.push(m.text()) })

assert.deepEqual(await state(), { live: true, svg: false, canvas: true })
await wait(700)
report.idle = await draws(2000)
assert(report.idle < 60, 'a resting cat keeps drawing: ' + report.idle)
await send(0, { kind: 'pointer', x: 120, y: 20 })
report.moving = await draws(400)
assert(report.moving > 8, 'pointer does not wake the cat')
assert.equal(rejected.length, 0, 'the SDK validates pet events again')

await context({ visible: false }); await wait(120)
await send(0, { kind: 'pointer', x: -60, y: 20 })
report.hidden = await draws(1200)
assert.equal(report.hidden, 0, 'draws while hidden')
await context({ visible: true }); await wait(100)
assert(await draws(300) >= 0); assert((await state()).live)

await page.evaluate(() => window.layout(0, { reducedMotion: true })); await wait(400)
await send(0, { kind: 'pointer', x: 120, y: 20 }); await wait(200)
report.reduced = await draws(1500)
assert(report.reduced <= 2, 'reduced motion still animates: ' + report.reduced)
await page.evaluate(() => window.layout(0)); await wait(300)

// The browser may take the context away at any time. The SVG cat carries on, then hands back.
await inside(0, () => { const c = document.querySelector('canvas.cat3d').getContext('webgl2'); window.lose = c.getExtension('WEBGL_lose_context'); window.lose.loseContext() })
await wait(120)
assert.deepEqual(await state(), { live: false, svg: true, canvas: false })
await send(0, { kind: 'tap', x: 40, y: 58 }); await wait(500)
assert(await inside(0, () => document.querySelector('.winter-mascot').matches('[data-reaction],[data-greeting]')), 'fallback does not react')
await inside(0, () => window.lose.restoreContext()); await wait(400)
assert.deepEqual(await state(), { live: true, svg: false, canvas: true })
await send(0, { kind: 'pointer', x: 100, y: 20 }); assert(await draws(300) > 5, 'restored context does not draw')

// Leaving the page releases the GPU context at once.
report.released = await inside(0, () => { const c = document.querySelector('canvas.cat3d').getContext('webgl2'); window.dispatchEvent(new Event('pagehide')); return { lost: c.isContextLost(), canvas: !!document.querySelector('canvas.cat3d') } })
assert.deepEqual(report.released, { lost: true, canvas: false })
assert.deepEqual(l.errors, [])
await l.browser.close()

// No WebGL2 at all.
const { chromium } = await import('playwright-core')
const launch = chromium.launch.bind(chromium)
chromium.launch = options => launch({ ...options, args: ['--disable-3d-apis'] })
const flat = await lab([{}], { columns: 1, live: true })
assert.equal(await flat.inside(0, () => document.querySelector('.winter-cat-art').checkVisibility() && !document.querySelector('.winter-mascot').hasAttribute('data-3d')), true)
assert.deepEqual(flat.errors, [])
await flat.browser.close()
console.log('PASS 3D lifecycle', JSON.stringify(report))
