// Is the cat still the same cat? Two builds of the chat page get the same events, clock and
// random numbers. Every pixel of every frame they paint must agree.
// node tests/sameCat.mjs <pet.html of the other build> [seed], with PET=dog, PET=fish, PET=lizard, PET=owl, PET=turtle, PET=sheep, PET=duck, PET=pony or PET=rabbit for the others
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { lab, pages } from './cat3dLab.mjs'
import { species, wornBy } from '../cat3d/fish.ts'

const [other, seed = '1'] = process.argv.slice(2)
const record = `<script>{
  let state = ${Number(seed)}
  Math.random = () => { state = state+0x6D2B79F5 | 0; let t = Math.imul(state^state>>>15, 1|state); t = t+Math.imul(t^t>>>7, 61|t)^t; return ((t^t>>>14)>>>0)/4294967296 }
  // Libraries draw numbers of their own while they load. The pet's begin with its canvas.
  const context = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (...a) { state = ${Number(seed)}; return context.apply(this, a) }
  window.film = []
  // A clock that only moves when told to, so that both pages are always at the same moment.
  let now = 1000, id = 0, due = new Map()
  const timers = new Map()
  performance.now = () => now; Date.now = () => 1.8e12+now
  window.requestAnimationFrame = fn => { due.set(++id, fn); return id }; window.cancelAnimationFrame = key => due.delete(key)
  window.setTimeout = (fn, ms = 0, ...rest) => { timers.set(++id, [now+ms, () => fn(...rest)]); return id }; window.clearTimeout = key => timers.delete(key)
  window.setInterval = (fn, ms) => { const key = ++id, again = () => { timers.set(key, [now+ms, again]); fn() }; timers.set(key, [now+ms, again]); return key }; window.clearInterval = window.clearTimeout
  window.step = ms => {
    now += ms
    for (const [key, [at, fn]] of [...timers].sort((a, b) => a[1][0]-b[1][0])) if (at <= now && timers.get(key)?.[1] === fn) { timers.delete(key); fn() }
    const list = [...due.values()]; due = new Map(); for (const fn of list) fn(now)
    queueMicrotask(() => queueMicrotask(() => queueMicrotask(read)))
  }
  const gl = WebGL2RenderingContext.prototype, draw = gl.drawElements
  let fresh = null
  gl.drawElements = function (...a) { fresh = this; return draw.apply(this, a) }
  // Read in the same task, before the browser takes the picture away. The carried cat paints in a microtask.
  const read = () => {
    if (!fresh) return
    const { drawingBufferWidth: w, drawingBufferHeight: h } = fresh, all = new Uint8Array(w*h*4)
    fresh.readPixels(0, 0, w, h, fresh.RGBA, fresh.UNSIGNED_BYTE, all); fresh = null
    window.film.push(all)
  }
}</script>`
const page3d = pages['3d']
pages['3d'] = () => page3d().replace('<head>', '<head>'+record)
pages.other = () => readFileSync(other, 'utf8').replace('<head>', '<head>'+record)

const profiles = await import('../profile.ts')
// Five of each, no two alike in any part.
const lists = {
  dog: { dogEars: 'dogEars', dogTail: 'dogTails', dogHair: 'dogHairs', dogPattern: 'dogPatterns', dogFur: 'dogFurs', dogAccent: 'dogAccents', dogCollar: 'collars' },
  lizard: { lizardHead: 'lizardHeads', lizardEyes: 'lizardEyes', lizardBack: 'lizardBacks', lizardTail: 'lizardTails', lizardPattern: 'lizardPatterns', lizardSkin: 'lizardSkins', lizardBelly: 'lizardBellies', lizardMark: 'lizardMarks', lizardIris: 'lizardIrises', lizardPupil: 'lizardPupils', lizardCollar: 'collars' },
  owl: { owlEars: 'owlEars', owlFace: 'owlFaces', owlPattern: 'owlPatterns', owlFeather: 'owlFeathers', owlBelly: 'owlBellies', owlMark: 'owlMarks', owlIris: 'owlIrises', owlBeak: 'owlBeaks' },
  turtle: { turtleHead: 'turtleHeads', turtleBack: 'turtleBacks', turtleTail: 'turtleTails', turtlePattern: 'turtlePatterns', turtleSkin: 'turtleSkins', turtleBelly: 'turtleBellies', turtleShell: 'turtleShells', turtleMark: 'turtleMarks', turtleRim: 'turtleRims', turtleHorn: 'turtleHorns', turtleCollar: 'collars' },
  sheep: { sheepHorns: 'sheepHorns', sheepWool: 'sheepWools', sheepFace: 'sheepFaces', sheepCollar: 'collars' },
  duck: { duckHair: 'duckHairs', duckBill: 'duckBills', duckEyes: 'duckEyes', duckPattern: 'duckPatterns', duckFeather: 'duckFeathers', duckMark: 'duckMarks', duckBeak: 'duckBeaks' },
  pony: { ponyHorn: 'ponyHorns', ponyMane: 'ponyManes', ponyTail: 'ponyTails', ponyPattern: 'ponyPatterns', ponyCoat: 'ponyCoats', ponyHair: 'ponyHairs', ponyTip: 'ponyHairs', ponyCollar: 'collars' },
  rabbit: { rabbitEars: 'rabbitEars', rabbitPattern: 'rabbitPatterns', rabbitFur: 'rabbitFurs', rabbitAccent: 'rabbitAccents', rabbitCollar: 'collars' },
}
const fish = Object.values(species).map(outfit => ({ pet: 'fish', ...wornBy(outfit) }))
const pet = process.env.PET, presets = pet === 'fish' ? fish : lists[pet] ? Array.from({ length: 5 }, (_, i) => ({ pet, ...Object.fromEntries(Object.entries(lists[pet]).map(([key, list], n) => [key, profiles[list][(pet === 'dog' ? i : i + n*(i > 2)) % profiles[list].length]])) })) : profiles.presets
const night = Number(seed) % 2 === 1, cells = presets.flatMap((profile, i) => ['other', '3d'].map(kind => ({ kind, profile, dark: i % 2 === (night ? 1 : 0) })))
const l = await lab(cells, { columns: 4 }), { all, inside, page } = l
const settle = () => page.waitForTimeout(12), pass = async ms => {
  await settle()
  // A turn of the event loop between the steps lets messages through.
  await page.evaluate(async steps => { for (let n = 0; n < steps; n++) { for (const f of window.frames_) f.contentWindow.step(16); await new Promise(next => setTimeout(next, 2)) } }, Math.round(ms/16))
}
const at = async (kind, x, y, more) => { await all({ kind, x: x+25, y: y+23, ...more }); await settle() }
const leave = () => all({ kind: 'leave' }), key = () => all({ kind: 'typing', caret: 130 }), tap = async (x, y) => { await at('tap', x, y); await pass(330) }
const path = async (...points) => { for (const [x, y, ms = 16] of points) { await at('pointer', x, y); await pass(ms) } }
const activity = async (state, ms) => { await all({ kind: 'activity', state }); await pass(ms) }
const scenes = {
  sit: () => pass(3000),
  look: async () => { await path([-30, 10, 400], [60, 10, 400], [19, -40, 500], [80, -30, 900], [19, 70, 400]); await leave(); await pass(1200) },
  stand: async () => { await path([35, -10, 700]); await pass(2200) },
  stretch: async () => { await path([5, 39, 700]); await pass(2500) },
  taps: async () => { for (const [x, y] of [[9,21], [9,21], [9,21], [31,28], [32,38], [10,34], [8,5], [18,22]]) { await tap(x, y); await pass(1300) } },
  party: async () => { for (let i = 0; i < 4; i++) { await at('doubletap', 19, 19); await pass(2300) } },
  stroke: async () => { await path([6, 14, 80], [11, 14, 80], [18, 14, 80]); await pass(2000) },
  chase: async () => { await path([5, 4], [29, 4], [19, 4, 270], [-5, 4]); await pass(2000) },
  carry: async () => { await at('dragstart', 19, 17, { left: 100, lift: 0 }); for (let i = 1; i <= 12; i++) { await at('drag', 19, 17, { left: 100+i*4, lift: i*7 }); await pass(48) } await pass(600); await all({ kind: 'drop', left: 148, lift: 84 }); await pass(3500) },
  type: async () => { for (let i = 0; i < 9; i++) { await key(); await pass(90) } await pass(9000) },
  tail: async () => { for (const kind of ['tap', 'doubletap', 'tap']) { await at(kind, 27, 33); await pass(150) } await pass(4500) },
  belly: async () => { await at('down', 19, 22); await pass(9000); await at('up', 19, 22); await at('tap', 19, 22); await pass(2000) },
  task: async () => { await activity('running', 3000); await activity('waiting', 3000); await activity('running', 1500); await activity('failed', 3000); await activity('running', 12000); await activity('idle', 3500) },
  sleep: async () => { await leave(); await pass(19000); await tap(19, 20); await pass(3500) },
}
await pass(800)
let frames = 0, worst = 0, uneven = 0
for (const [name, play] of Object.entries(scenes)) {
  await play()
  for (let i = 0; i < cells.length; i += 2) {
    const [a, b] = await Promise.all([i, i+1].map(n => page.evaluate(n => { const w = window.frames_[n].contentWindow; (window.films ??= [])[n] = w.film; w.film = []; return window.films[n].length }, n)))
    const off = await page.evaluate(i => films[i].slice(0, films[i+1].length).map((a, f) => { const b = films[i+1][f]; let n = 0; for (let k = 0; k < a.length; k += 4) if (a[k] !== b[k] || a[k+1] !== b[k+1] || a[k+2] !== b[k+2] || a[k+3] !== b[k+3]) n++; return n }), i)
    frames += off.length; uneven += off.filter(Boolean).length; worst = Math.max(worst, ...off)
    if (a !== b || off.some(Boolean)) console.log(name, 'coat', i/2, 'frames', a, b, 'differing', off.filter(Boolean).length, 'most', Math.max(...off))
  }
}
assert.deepEqual(l.errors, [])
await l.browser.close()
console.log(frames, 'frames,', uneven, 'differ, at most', worst, 'pixels')
assert.equal(uneven, 0)
