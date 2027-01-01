// No part of the sheep may run through another, whatever it does. Goes through every frame of every deed. Distances in cat units, 2.3 to a pixel of the chat.
// Its legs must come out of its wool in one clean round edge and keep clear of its face, the wool of its head, its
// ears, its horns and each other, whatever it does. Draws every frame of every deed once more, each part in a colour of its own
// and with its depth: where two parts meet without a step in depth they run into each other. A step only means that one is in front.
// A chin that lies on a leg that stands on the ground (`rest`) is how it sleeps, mopes and bows. That is listed and does not fail.
// Its horns must stay clear of its ears, and may sink only a little into the wool of its back when it bends its head.
// node tests/sheepParts.mjs [none | buds | curled] [how many to list] [deed...], after a build.
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { clock } from './clock.mjs'

const [horns = 'none', worstOf = 6, ...names] = process.argv.slice(2)
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 700, height: 900 }, reducedMotion: 'no-preference' }), errors = []
page.on('pageerror', e => errors.push(e.message)); await page.addInitScript(clock)
await page.addInitScript(() => {
  const S = 11, K = 2.5, PITCH = 9*Math.PI/180, C = Math.cos(PITCH), D = Math.sin(PITCH), gl = WebGL2RenderingContext.prototype
  const W = 340, H = 300, id = new Uint8Array(W*H), depth = new Float32Array(W*H), seen = new Uint8Array(W*H), stack = new Int32Array(W*H), lists = new WeakMap()
  const upload = gl.bufferData
  gl.bufferData = function (target, data) { if (data instanceof Uint16Array) lists.set(this, data.slice()); upload.apply(this, arguments) }
  let px = new Float32Array(0), py, pz, part
  const foot = new Float32Array(5) // how low each leg reaches
  // 1 to 4 are the legs, the rest are 10 and the number of their material: 10 body, 11 face, 12 ears, 23 wool of the head, 24 horns.
  const draw = (mesh, length, list) => {
    const n = length/S; if (px.length < n) { px = new Float32Array(n); py = new Float32Array(n); pz = new Float32Array(n); part = new Uint8Array(n) }
    let legs = 0, left = Infinity, low = Infinity
    for (let i = 0; i < n; i++) if (Math.round(mesh[i*S+9]) === 3) legs++
    if (legs%4) throw new Error('legs of different nets')
    for (let i = 0, leg = 0; i < n; i++) {
      const o = i*S, m = Math.round(mesh[o+9]), y = mesh[o+1], z = mesh[o+2]
      px[i] = mesh[o]*K; py[i] = (y*C-z*D)*K; pz[i] = y*D+z*C; part[i] = m === 3 ? 1+Math.floor(leg++*4/legs) : 10+m
      left = Math.min(left, px[i]); low = Math.min(low, py[i])
    }
    id.fill(0); depth.fill(-1e9); foot.fill(Infinity); for (let i = 0; i < n; i++) if (part[i] < 5) foot[part[i]] = Math.min(foot[part[i]], mesh[i*S+1])
    left -= 3; low -= 3
    for (let t = 0; t < list.length; t += 3) {
      const a = list[t], b = list[t+1], c = list[t+2], ax = px[a]-left, ay = py[a]-low, bx = px[b]-left, by = py[b]-low, cx = px[c]-left, cy = py[c]-low
      const area = (bx-ax)*(cy-ay)-(by-ay)*(cx-ax); if (Math.abs(area) < 1e-6) continue
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), x1 = Math.min(W-1, Math.floor(Math.max(ax, bx, cx))), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))), y1 = Math.min(H-1, Math.floor(Math.max(ay, by, cy)))
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const u = ((bx-x)*(cy-y)-(by-y)*(cx-x))/area, v = ((cx-x)*(ay-y)-(cy-y)*(ax-x))/area, w = 1-u-v
        if (u < 0 || v < 0 || w < 0) continue
        const z = u*pz[a]+v*pz[b]+w*pz[c], k = y*W+x
        if (z > depth[k]) { depth[k] = z; id[k] = part[a] }
      }
    }
  }
  const NEAR = 1, next = [1, -1, W, -W]
  /** Lengths in cat units of the lines where a leg runs into something, and pieces of leg that the wool cuts off. */
  const judge = () => {
    const met = { rest: 0, face: 0, head: 0, ear: 0, horn: 0, leg: 0, bits: 0, spikes: 0 }, to = { 11: 'face', 23: 'head', 12: 'ear', 24: 'horn' }
    seen.fill(0)
    const ground = Math.min(...foot)
    for (let k = W; k < W*H-W; k++) {
      const a = id[k]; if (!a || a > 4) continue
      for (const s of next) { const b = id[k+s]; if (b && b !== a && Math.abs(depth[k]-depth[k+s]) < NEAR) { if (to[b]) met[foot[a] < ground+3 && (b === 11 || b === 23) ? 'rest' : to[b]] += 1/K; else if (b < 5) met.leg += .5/K } }
      if (seen[k]) continue
      let top = 0, size = 0, cut = 0, edge = 0; stack[top++] = k; seen[k] = 1
      while (top) {
        const p = stack[--top]; size++
        for (const s of next) {
          const q = p+s, b = id[q]
          if (b === a) { if (!seen[q]) { seen[q] = 1; stack[top++] = q } } else { edge++; if (b === 10 && Math.abs(depth[p]-depth[q]) < NEAR) cut++ }
        }
      }
      // A whole hoof is some 60 square units. A small piece, most of whose edge is wool it only just comes through, is a splinter.
      if (size/K/K < 14 && cut > edge*.5) met.bits++
    }
    for (let leg = 1; leg < 5; leg++) met.spikes += spikes(leg)
    return met
  }
  // What is left of a leg where a disc of 2.4 units, one pixel of the chat, does not fit in: thorns, if wool is what cuts them out.
  const R = 3, disc = []; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (x*x+y*y <= R*R+1) disc.push(y*W+x)
  const room = new Uint8Array(W*H)
  const spikes = leg => {
    let sum = 0; room.fill(0)
    for (let k = W*4; k < W*H-W*4; k++) if (id[k] === leg && disc.every(d => id[k+d] === leg)) for (const d of disc) room[k+d] = 1
    for (let k = W*4; k < W*H-W*4; k++) {
      if (id[k] !== leg || room[k]) continue
      let top = 0, size = 0, cut = 0, edge = 0; stack[top++] = k; room[k] = 1
      while (top) {
        const p = stack[--top]; size++
        for (const d of next) { const q = p+d, b = id[q]; if (b === leg) { if (!room[q]) { room[q] = 1; stack[top++] = q } } else { edge++; if ((b === 10 || b === 23) && Math.abs(depth[p]-depth[q]) < NEAR) cut++ } }
      }
      if (size/K/K > .8 && cut > edge*.6) sum += size/K/K
    }
    return sum
  }
  /** How much nearer than .3 the horns get to the ears, and how deep into the wool. */
  const COLUMNS = 13, horned = (mesh, length) => {
    const of = { 2: [], 14: [], 0: [] }, rings = [], met = { hornEar: 0, hornWool: 0 }
    for (let o = 0; o < length; o += S) { const m = Math.round(mesh[o+9]); of[m === 3 || m === 4 ? 0 : m]?.push(o) }
    for (let i = 0; i < of[14].length; i += COLUMNS) {
      const ring = of[14].slice(i, i+COLUMNS), c = [0, 1, 2].map(k => ring.slice(1).reduce((sum, o) => sum+mesh[o+k], 0)/(COLUMNS-1))
      rings.push([...c, Math.hypot(...c.map((v, k) => mesh[ring[0]+k]-v))])
    }
    for (const [what, list, room] of [['hornEar', of[2], .3], ['hornWool', of[0], 0]]) for (const o of list) for (const [x, y, z, r] of rings)
      met[what] = Math.max(met[what], room+r-Math.sqrt((mesh[o]-x)**2 + (mesh[o+1]-y)**2 + (mesh[o+2]-z)**2))
    return met
  }
  const send = gl.bufferSubData
  gl.bufferSubData = function (target, at, mesh, from, length) {
    send.apply(this, arguments)
    window.most = Math.max(window.most ?? 0, length/S || 0)
    if (!window.watch || length === undefined || !lists.has(this)) return
    window.held = [this, mesh, length]
  }
  const paint = gl.drawElements
  gl.drawElements = function () {
    if (!window.watch || !window.held || window.held[0] !== this) return paint.apply(this, arguments)
    const [, mesh, length] = window.held; window.held = null
    draw(mesh, length, lists.get(this)); const met = { ...judge(), ...horned(mesh, length) }, t = Math.round(performance.now()-window.watch)
    for (const [what, much] of Object.entries(met)) if (much > 0) {
      const was = (window.worst[what] ??= { most: 0, at: 0, frames: 0, when: [] })
      if (much > was.most) { was.most = +much.toFixed(1); was.at = t } was.frames++; was.when.push(t)
    }
  }
})
await page.goto(pathToFileURL(resolve(import.meta.dirname, '../dist/cat3d/pets.html')).href)
const [report, most] = await page.evaluate(async ([sheepHorns, only]) => {
  show('sheep'); pets.filter(p => !p.el.closest('#big')).forEach(p => p.stage.visible(false)); look({ dog: { sheepHorns }, dark: false })
  const { el, stage } = pets.find(p => p.kind === 'sheep' && p.el.closest('#big')), tell = () => new Promise(done => queueMicrotask(done)), out = []
  const run = async ms => { for (let t = 0; t < ms; t += 1000/60) { step(1000/60); await tell() } }
  await run(2000)
  // Everything on the page, every task, sleep, and each party twice as large and twice as small as it comes.
  const { party } = body('sheep').moves, ideas = []
  for (const size of ['small', 'big']) for (let i = 0; i < 400; i++) { const it = party(size), name = size+' '+it.name; if (ideas.filter(([n]) => n.startsWith(name)).length < 3) ideas.push([name+' '+(1+ideas.filter(([n]) => n.startsWith(name)).length), it]) }
  const all = [...groups.flatMap(([, deeds]) => deeds), ...['running', 'waiting', 'failed', 'done'].map(name => [name, 'task-'+name]), ['睡觉', 'sleep'], ...ideas.sort(([a], [b]) => a < b ? -1 : 1)]
  for (const [label, deed] of only.length ? all.filter(([label]) => only.some(name => label.startsWith(name))) : all) for (const pointer of [false, true]) {
    const text = typeof deed === 'string' ? deed : ''
    if (/^(dream|shake|rouse|keyWake)$/.test(text)) { act('sleep'); await run(3000) }
    window.worst = {}; window.watch = performance.now()
    if (!text) stage.act(deed.clip, pointer ? 1 : -1, () => {}); else text.startsWith('task-') ? work(text.slice(5)) : act(text)
    if (text === 'ponder') stage.typed({ x: 90, y: 20 })
    await tell()
    const ms = text ? (text === 'ponder' || text.startsWith('bored') ? 9000 : 4600)+[...text.matchAll(/=(\d+)/g)].reduce((sum, [, ms]) => sum + +ms, 0) : deed.clip.ms+700
    for (const [x, y] of [[90, -20], [-60, 50]]) { if (pointer) stage.point(x, y); await run(ms/2) }
    // And back to where it was, which is a way of its own.
    if (text.startsWith('task-') || text === 'sleep' || text === 'dream') { work('idle'); if (el.hasAttribute('data-napping')) act('sleep'); await run(3000) }
    window.watch = 0; stage.leave(); out.push({ label: label+(pointer ? ' +' : ''), ...window.worst }); await run(1500)
  }
  // Past the end of the buffer nothing is drawn at all. A collar comes on top.
  window.most = 0; for (let i = 0; i < 4; i++) { document.querySelector('#collar').click(); await run(300) }
  return [out, window.most]
}, [horns, names])
/** What may be left: thorns of 5 square units are less than one pixel in the chat, and one splinter or a touch for a single frame nobody sees: 2.3 units are one pixel. */
const fine = { rest: () => true, spikes: w => w.most <= 5, bits: w => w.most < 2 && w.frames < 2, face: w => w.most < 2.3 && w.frames < 2, leg: w => w.most < 1 && w.frames < 2, hornWool: w => w.most <= 3 }
let bad = 0
for (const what of ['rest', 'face', 'head', 'ear', 'horn', 'leg', 'bits', 'spikes', 'hornEar', 'hornWool']) {
  const rows = report.filter(r => r[what]).sort((a, b) => b[what].most-a[what].most), wrong = rows.filter(r => !fine[what]?.(r[what])).length; bad += wrong
  console.log(horns, what.padEnd(8), rows.length, 'of', report.length, wrong ? `, ${wrong} too many |` : '|', rows.slice(0, +worstOf).map(r => `${r.label}: ${r[what].most} at ${r[what].at}, ${r[what].frames} frames ${r[what].when[0]}-${r[what].when.at(-1)}`).join(' | '))
}
console.log(horns, 'corners', most, 'of 16000'); if (most > 15800) bad++
await browser.close()
if (errors.length) throw new Error(errors.join('\n'))
if (bad) { console.log('FAIL', bad); process.exitCode = 1 } else console.log('PASS')
