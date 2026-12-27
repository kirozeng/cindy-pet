// Pictures and moving pictures of the cat and the dog, from the development page with a clock of its own.
// node tests/pets.mjs [out], after a build. Needs ffmpeg. With --strip it also writes contact sheets of every third frame.
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const dist = resolve(import.meta.dirname, '../dist'), out = resolve(process.argv.slice(2).find(a => !a.startsWith('--')) ?? resolve(dist, 'dog')), strip = process.argv.includes('--strip')
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, reducedMotion: 'no-preference' }), errors = []
page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
await page.addInitScript(() => {
  let now = 1000, id = 0, frames = new Map()
  const timers = new Map()
  performance.now = () => now; Math.random = () => .5
  window.requestAnimationFrame = fn => { frames.set(++id, fn); return id }; window.cancelAnimationFrame = key => frames.delete(key)
  window.setTimeout = (fn, ms = 0) => { timers.set(++id, [now+ms, fn]); return id }; window.clearTimeout = key => timers.delete(key)
  window.step = ms => {
    now += ms
    for (const [key, [at, fn]] of [...timers]) if (at <= now) { timers.delete(key); fn() }
    const due = [...frames.values()]; frames = new Map(); for (const fn of due) fn(now)
  }
})
await page.goto(pathToFileURL(resolve(dist, 'cat3d/pets.html')).href)
await page.evaluate(() => {
  const size = document.createElement('style'); document.head.append(size)
  window.LEDGE = 14 // CSS pixels of the chat below the ledge
  window.shades = { false: ['#f6f5f2', '#ebeae6', '#deddd8', '#6b6972'], true: ['#1f2028', '#282931', '#3b3c46', '#a5a3ae'] }
  window.ground = (pen, dark, x, y, w, h, scale) => {
    const [page, floor, line] = shades[dark], ledge = y+h-LEDGE*scale
    for (const [color, top, tall] of [[page, y, h], [floor, ledge, y+h-ledge], [line, ledge, Math.max(1, scale/3)]]) { pen.fillStyle = color; pen.fillRect(x, top, w, tall) }
  }
  /** Shows the big dog at exactly `scale` device pixels per CSS pixel of the chat. */
  window.zoom = scale => {
    show('dog'); const w = 38*scale/devicePixelRatio
    size.textContent = `.big{--size:${w}px !important;width:${w*2.6}px;height:${w*2.2}px}`
    dispatchEvent(new Event('resize'))
  }
  window.photo = (pen, dark, w, h, scale) => {
    const { el } = pets.find(p => p.kind === 'dog'), canvas = el.parentElement.querySelector('canvas'), box = el.getBoundingClientRect(), room = canvas.getBoundingClientRect(), k = devicePixelRatio
    ground(pen, dark, 0, 0, w, h, scale)
    pen.drawImage(canvas, Math.round(w/2-20*scale-(box.x-room.x)*k), Math.round(h-LEDGE*scale-(box.bottom-room.y)*k))
  }
})
const save = (name, url) => writeFileSync(resolve(out, name), Buffer.from(url.split(',')[1], 'base64'))

// ————— Side by side: three angles, on light and dark —————
const { outputFiles: [{ text: studio }] } = await build({ bundle: true, write: false, format: 'iife', stdin: { resolveDir: resolve(import.meta.dirname, '../cat3d'), loader: 'ts', contents: `
  import { createRenderer } from './gl.ts'
  import { createRig, cat } from './rig.ts'
  import { breeds } from './breeds.ts'
  import { moods } from './clips.ts'
  import { DEG } from './math.ts'
  import { collars, presets } from '../profile.ts'
  const all = { cat: presets.map(coat => ({ animal: cat, coat })), dog: breeds }
  const studios = Object.fromEntries(Object.entries(all).map(([kind, [{ animal }]]) => {
    const canvas = document.createElement('canvas')
    return [kind, { canvas, renderer: createRenderer(canvas, animal.shader) }]
  }))
  window.names = breeds.map(breed => breed.name)
  /** One pet sitting still, by its place in the list: angles of the body and of the head in degrees, unit in pixels per cat unit. */
  window.still = (kind, index, [body, yaw], dark, w, h, unit, x, y) => {
    const { animal, coat } = all[kind][index], { canvas, renderer } = studios[kind], rig = createRig(animal), [wide, upper, lower, open, irisX, irisY] = animal.eye(moods.open)
    const eye = [wide*1.12, upper*1.12, lower*1.12, open], iris = [0, 0, irisX*1.14, irisY*1.14]
    const root = { chest: body*DEG, hip: body*DEG, feet: new Float64Array(4).fill(body*DEG), x: 0, y: 0, roll: 0, px: 0, py: 0, sway: 0, shake: 0, tail: 0, curl: 0, raise: 0, drift: { x: 0, y: 0 } }
    const { mesh, verts, indices } = rig.build(animal.poses.sit, root, { yaw: yaw*DEG, pitch: 0, roll: 0, ears: [0, 0, 0, 0] }, { collar: collars.indexOf(coat.collar), bell: 0, bow: 0, scarf: 0, pads: [0, 0, 0, 0] }, 0, 0)
    renderer.draw(mesh, verts, indices, animal.look(coat, dark), { uLid: Float32Array.from([...eye, ...eye]), uIris: Float32Array.from([...iris, ...iris]), uArc: new Float32Array(2), uTongue: 0 }, w, h, 1, unit, x, h-y, [], [])
    return canvas
  }` } })
await page.addScriptTag({ content: studio })
const angles = [['四分之三', [-40, -9]], ['正面', [0, 0]], ['侧面', [-85, -80]]]
const pets = [['cat', 0], ['cat', 2], ['dog', 0], ['dog', 1], ['dog', 3]]
/** Cells: kind, coat, angles, dark, title. `scale` is picture pixels per CSS pixel of the chat. */
const sheet = async (name, cells, columns, w, h, scale) => save(name, await page.evaluate(([cells, columns, w, h, scale]) => {
  const to = document.createElement('canvas'), pen = to.getContext('2d')
  to.width = columns*w; to.height = Math.ceil(cells.length/columns)*h
  cells.forEach(([kind, coat, angle, dark, title], i) => {
    const x = i%columns*w, y = Math.floor(i/columns)*h
    ground(pen, dark, x, y, w, h, scale)
    pen.drawImage(still(kind, coat, angle, dark, w, h, 38/86*scale, w/2-2*scale, h-LEDGE*scale), x, y)
    if (title) { pen.fillStyle = shades[dark][3]; pen.font = '500 26px -apple-system, "PingFang SC"'; pen.fillText(title, x+20, y+42) }
  })
  return to.toDataURL()
}, [cells, columns, w, h, scale]))
for (const dark of [false, true])
  await sheet('large-'+(dark ? 'dark' : 'light')+'.png', pets.flatMap(([kind, coat], i) => angles.map(([title, angle]) => [kind, coat, angle, dark, i ? '' : title])), 3, 360, 320, 5)
// Every breed, large and at its real size.
const names = await page.evaluate(() => names)
for (const dark of [false, true]) {
  const all = names.map((name, i) => ['dog', i, angles[0][1], dark, name])
  await sheet('breeds-'+(dark ? 'dark' : 'light')+'.png', all, 3, 360, 320, 5)
}
await sheet('breeds-actual-size.png', [false, true].flatMap(dark => names.map((_, i) => ['dog', i, angles[0][1], dark])), 6, 120, 112, 2)
// Two pixels here are one of the chat, as on any sharp screen.
await sheet('actual-size.png', [false, true].flatMap(dark => angles.flatMap(([, angle]) => pets.map(([kind, coat]) => [kind, coat, angle, dark]))), 5, 144, 124, 2)

// ————— Moving pictures —————
const MS = 30
/** `action` is a deed of the page, or a list of [ms, deed] with `task:` before the state of a task. */
async function film(name, action, scale, { dark = false, breed = 0, w = 74, h = 60, from = null, ms = 3480 } = {}) {
  const frames = resolve(out, 'frames'); rmSync(frames, { recursive: true, force: true }); mkdirSync(frames)
  const shots = await page.evaluate(async ([cues, scale, dark, breed, w, h, MS, from, ms]) => {
    zoom(scale); look({ breed, dark })
    const { stage } = pets.find(p => p.kind === 'dog'), list = [], to = document.createElement('canvas'), pen = to.getContext('2d')
    to.width = w*scale; to.height = h*scale
    if (from) stage.point(...from); else stage.leave()
    // The stage hears of tasks and naps from an observer, which needs a moment of its own.
    const settle = () => new Promise(done => queueMicrotask(done)), cue = name => name.startsWith('task:') ? work(name.slice(5)) : act(name)
    work('idle'); await settle()
    for (let n = 0; n < 100; n++) step(MS)
    const shoot = () => { step(MS); photo(pen, dark, to.width, to.height, scale); list.push(to.toDataURL()) }
    for (let n = 0; n < 12; n++) shoot()
    for (let t = 0; t < ms; t += MS) {
      while (cues.length && cues[0][0] <= t) { cue(cues.shift()[1]); await settle() }
      shoot()
    }
    return list
  }, [typeof action === 'string' ? [[0, action]] : action, scale, dark, breed, w, h, MS, from, ms])
  shots.forEach((url, i) => writeFileSync(resolve(frames, String(i).padStart(3, '0')+'.png'), Buffer.from(url.split(',')[1], 'base64')))
  encode(name, strip)
}
function encode(name, strip) {
  const frames = resolve(out, 'frames')
  const ffmpeg = (...args) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '100/3', '-i', resolve(frames, '%03d.png'), ...args])
  ffmpeg('-vf', 'split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=none', '-loop', '0', resolve(out, name+'.gif'))
  if (strip) ffmpeg('-vf', "select='not(mod(n,3))',scale=260:-1,tile=8x6", '-frames:v', '1', resolve(out, name+'-strip.png'))
  rmSync(frames, { recursive: true })
}
// All the way from one side to the other: the face has to hold from everywhere.
for (const [name, breed] of [['turn', 0], ['turn-shiba', 4]]) {
  const frames = resolve(out, 'frames'); rmSync(frames, { recursive: true, force: true }); mkdirSync(frames)
  const shots = await page.evaluate(breed => Array.from({ length: 120 }, (_, i) => {
    const to = document.createElement('canvas'), pen = to.getContext('2d'), a = 90*Math.cos(i/60*Math.PI)
    to.width = 592; to.height = 480; ground(pen, false, 0, 0, 592, 480, 8)
    pen.drawImage(still('dog', breed, [a, a], false, 592, 480, 38/86*8, 296, 480-LEDGE*8), 0, 0)
    return to.toDataURL()
  }), breed)
  shots.forEach((url, i) => writeFileSync(resolve(frames, String(i).padStart(3, '0')+'.png'), Buffer.from(url.split(',')[1], 'base64')))
  encode(name, strip)
}
for (const dark of [false, true]) {
  await film(dark ? 'wag-dark' : 'wag', 'wag', 8, { dark })
  await film(dark ? 'tilt-dark' : 'tilt', 'tilt', 8, { dark, from: [-60, 10] })
}
await film('wag-shiba', 'wag', 8, { breed: 4 })
await film('tilt-beagle', 'tilt', 8, { breed: 7, from: [-60, 10] })
await film('wag-actual-size', 'wag', 2, { w: 120 })
await film('tilt-actual-size', 'tilt', 2, { w: 120, from: [-60, 10] })
// What it does with you, what it does alone, and what it makes of a task.
await film('pat', 'pat', 8, { ms: 2400 })
await film('play', 'play', 8, { ms: 3600 })
await film('shake', 'shake', 8, { ms: 2700 })
await film('shake-corgi', 'shake', 8, { breed: 5, ms: 2700 })
await film('sleep', [[0, 'sleep'], [4300, 'dream'], [7600, 'sleep']], 6, { ms: 11400, w: 84 })
const day = [[0, 'task:running'], [2700, 'task:waiting'], [6000, 'task:failed'], [9000, 'task:done']]
await film('task', day, 6, { ms: 12600, w: 84, h: 64 })
await film('task-corgi', day, 6, { ms: 12600, w: 84, h: 64, breed: 5, dark: true })
await film('task-actual-size', day, 2, { ms: 12600, w: 120 })
for (const [name, breed] of [['wriggle', 0], ['leap', 4], ['whirl', 7]]) await film(name, name, 8, { breed, ms: 2700, w: 84, h: 64 })
await browser.close()
if (errors.length) throw new Error(errors.join('\n'))
console.log('PASS', out)
