// Lifecycle checks for the 3D cat: when it may draw, and what happens when WebGL goes away. PET=duck asks the same of the duck, PET=pony of the pony, PET=rabbit of the rabbit.
import assert from 'node:assert/strict'
import { PNG } from 'pngjs'
import { lab } from './cat3dLab.mjs'

const pony = process.env.PET === 'pony', profile = process.env.PET === 'duck' ? { pet: 'duck', duckFeather: '#db8a47', duckPattern: 'belly' } : pony ? { pet: 'pony', ponyCoat: '#db8a47', ponyMane: 'curly', ponyPattern: 'star', ponyCollar: 'bell' } : process.env.PET === 'rabbit' ? { pet: 'rabbit', rabbitFur: '#db8a47', rabbitEars: 'half', rabbitCollar: 'bell' } : { fur: '#db8a47', eyes: '#9cdd85', pattern: 'tabby', collar: 'bell' }
const l = await lab([{ profile }], { columns: 1, live: true })
const { page, send, inside, noise } = l
const wait = ms => page.waitForTimeout(ms)
const draws = async ms => { const a = await inside(0, () => window.draws); await wait(ms); return await inside(0, () => window.draws) - a }
const has = selector => inside(0, s => document.querySelector('.winter-mascot').matches(s), selector)
const context = window => page.evaluate(w => window.frames_[0].contentWindow.postMessage({ jsonrpc: '2.0', method: 'ui/notifications/host-context-changed', params: { cindy: { window: w } } }, '*'), window)
const shown = () => page.evaluate(() => window.shown[0])
/** Orange fur in the picture, in device pixels. */
const seen = async () => { const { data } = PNG.sync.read(await page.screenshot()); let n = 0; for (let i = 0; i < data.length; i += 4) if (data[i] > 190 && data[i+1] > 90 && data[i+1] < 170 && data[i+2] < 110) n++; return n }
const sees = async () => { const n = await seen(); assert(n > 200, 'no cat in the picture: ' + n) }
const report = {}

assert.equal(await inside(0, () => document.querySelectorAll('.winter-mascot *, svg').length), 0, 'the box of the cat is not empty')
await sees()
await wait(700)
report.idle = await draws(2000)
assert(report.idle < 60, 'a resting cat keeps drawing: ' + report.idle)
await send(0, { kind: 'pointer', x: 120, y: 20 })
report.moving = await draws(400)
assert(report.moving > 8, 'pointer does not wake the cat')
assert.deepEqual(noise, [], 'the SDK validates pet events again')

await context({ visible: false }); await wait(120)
await send(0, { kind: 'pointer', x: -60, y: 20 })
report.hidden = await draws(1200)
assert.equal(report.hidden, 0, 'draws while hidden')
await context({ visible: true }); await wait(100)

await page.evaluate(() => window.layout(0, { reducedMotion: true })); await wait(400)
await send(0, { kind: 'pointer', x: 120, y: 20 }); await wait(200)
report.reduced = await draws(1500)
assert(report.reduced <= 2, 'reduced motion still animates: ' + report.reduced)
await page.evaluate(() => window.layout(0)); await wait(300)

// It stays out of the way until it knows that no other chat has the pet.
assert.deepEqual(await shown(), [false, true]); await page.evaluate(() => { window.shown[0].length = 0 })

// The graphics process may restart at any time. The cat lives on, and is back with the context.
const lose = async () => { await inside(0, () => window.lose()); await wait(150); assert.equal(await draws(100), 0) }
const restore = async () => { await inside(0, () => window.restore()); await wait(250); await sees(); assert.equal(await inside(0, () => (window.drawn.uPattern ?? window.drawn.uMark)[0]), 1, 'lost its coat') }
await lose()
await send(0, { kind: 'tap', ...pony ? { x: 52, y: 44 } : { x: 56, y: 51 } }); await wait(500)
assert(await has('[data-reaction=back]'), 'deaf while the picture is gone')
await wait(pony ? 2500 : 2000); assert(!await has('[data-reaction]'), 'a reaction hangs while the picture is gone')
await restore()
await send(0, { kind: 'pointer', x: 100, y: 20 }); assert(await draws(300) > 5)

// Held: the coordinates keep flowing, the cat hangs from the same hand and lands where it is dropped.
await send(0, { kind: 'dragstart', x: 44, y: 40, left: 100, lift: 0 })
const drag = async (left, lift) => { await page.evaluate(([left, lift]) => window.send(0, { kind: 'drag', x: 44, y: 40, left, lift }), [left, lift]); await wait(30) }
for (let i = 1; i <= 6; i++) await drag(100+i*10, i*10)
await lose(); assert(await has('[data-held]'))
for (let i = 1; i <= 6; i++) await drag(160+i*10, 60)
await restore(); assert(await has('[data-held]')); assert(await draws(300) > 5, 'held, but frozen')
await lose(); await drag(230, 60)
await send(0, { kind: 'drop', left: 230, lift: 60 })
await wait(300); await restore(); await wait(1900)
assert(!await has('[data-carry]'))
const posts = await page.evaluate(() => window.posts[0]), landed = posts.filter(p => p.settled)
assert.deepEqual(landed.map(({ left, lift }) => [left, Math.abs(lift)]), [[230, 0]], 'landed elsewhere')

// Asleep: it goes on sleeping, breathes again, and still wakes to the keyboard.
await send(0, { kind: 'leave' })
await page.waitForFunction(() => window.frames_[0].contentDocument.querySelector('[data-napping]'), null, { timeout: 25000 })
await wait(3500); await lose(); await wait(1200)
await restore(); assert(await has('[data-napping]')); assert(await draws(1000) > 5, 'does not breathe')
await lose(); await send(0, { kind: 'typing', caret: 150 }); await wait(200)
assert(await has('[data-reaction=keyWake]')); await restore(); await wait(1500); assert(!await has('[data-napping],[data-reaction=keyWake]'))
assert.deepEqual(await shown(), [], 'a short loss must not hide the cat from the host')

// If the old context stays away, a new canvas takes over.
await lose(); await wait(3300); await sees(); assert.deepEqual(await shown(), [])

// If there is no other either, the chat gets its place back once, and the cat returns with WebGL.
await inside(0, () => window.noWebGL(true)); await lose(); await wait(3300)
assert(await has('[data-absent]')); assert.deepEqual(await shown(), [false]); assert(await seen() < 20)
await send(0, { kind: 'tap', x: 44, y: 40 }); await wait(5000); assert.deepEqual(await shown(), [false], 'keeps asking')
await inside(0, () => window.noWebGL(false)); await restore()
assert.deepEqual(await shown(), [false, true]); assert(!await has('[data-absent]'))
// The same, but WebGL returns while the window is hidden and nobody listens.
await inside(0, () => window.noWebGL(true)); await lose(); await wait(3300); await context({ visible: false }); await wait(100)
await inside(0, () => { window.noWebGL(false); window.restore() }); await wait(300); assert.deepEqual(await shown(), [false, true, false])
await context({ visible: true }); await wait(300); await sees(); assert.deepEqual(await shown(), [false, true, false, false, true]) // back on screen it asks for the pet first
assert.equal(await page.evaluate(() => window.state[0].left), 230)

// Hidden meanwhile, as when the computer sleeps. The cat is back as soon as the window is.
await context({ visible: false }); await wait(100); await inside(0, () => window.lose()); await wait(200)
await context({ visible: true }); await wait(3400); await sees(); assert.deepEqual((await shown()).slice(5), [false, true])

// Leaving the page releases the GPU context at once.
report.released = await inside(0, () => { const c = document.querySelector('canvas.cat3d').getContext('webgl2'); window.dispatchEvent(new Event('pagehide')); return { lost: c.isContextLost(), canvas: !!document.querySelector('canvas.cat3d') } })
assert.deepEqual(report.released, { lost: true, canvas: false })
assert.deepEqual([l.errors, noise], [[], []])
await l.browser.close()

// No WebGL2 at all: no cat, no noise, and every layout is answered with one request to step aside.
const none = await lab([{}], { columns: 1, live: true, webgl: false })
assert.deepEqual(await none.page.evaluate(() => window.shown[0]), [false])
await none.page.evaluate(() => window.layout(0))
for (const event of [{ kind: 'pointer', x: 40, y: 30 }, { kind: 'tap', x: 40, y: 58 }, { kind: 'typing', caret: 90 }, { kind: 'activity', state: 'running' }]) await none.send(0, event)
await none.pass(1500)
assert.deepEqual(await none.page.evaluate(() => window.shown[0]), [false, false])
assert.equal(await none.inside(0, () => document.querySelectorAll('canvas, svg').length + window.draws), 0)
assert.deepEqual([none.errors, none.noise], [[], []])
await none.browser.close()
console.log('PASS 3D lifecycle', JSON.stringify(report))
