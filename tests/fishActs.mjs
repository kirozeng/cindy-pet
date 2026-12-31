// Every deed of every fish at 60 Hz on a canvas of the chat's size, like tests/dogs.mjs: nothing pops for a single frame,
// jumps, leaves the picture or fails to settle. And every way to put one together makes a sound mesh.
// node tests/fishActs.mjs [goldfish whale ...], after a build.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { createFish, species } from '../cat3d/fish.ts'
import { MAX_VERTS, STRIDE } from '../cat3d/gl.ts'
import { fishBodies, fishExtras, fishEyes, fishFins, fishTails } from '../profile.ts'
import { clock } from './clock.mjs'

let most = 0, count = 0
for (const body of fishBodies) for (const eyes of fishEyes) for (const tail of fishTails) for (const fin of fishFins) for (const extra of fishExtras) {
  const { mesh, verts } = createFish({ ...species.goldfish, body, eyes, tail, fin, extra }).build({ beat: 6, yaw: -1, pitch: 0, roll: 0, x: 0, y: 43 })
  count++; most = Math.max(most, verts); assert(mesh.subarray(0, verts*STRIDE).every(Number.isFinite), [body, eyes, tail, fin, extra].join())
}
assert(most < MAX_VERTS); console.log(count, 'shapes, at most', most, 'of', MAX_VERTS, 'vertices')

const kinds = process.argv.slice(2), browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 560, height: 1500 }, deviceScaleFactor: 2, colorScheme: 'light', reducedMotion: 'no-preference' }), errors = []
page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
await page.addInitScript(clock)
await page.goto(pathToFileURL(resolve(import.meta.dirname, '../dist/cat3d/fish.html')).href)
let failed = 0
for (const kind of kinds.length ? kinds : Object.keys(species)) {
  const report = await page.evaluate(async kind => {
    // Only the one at its real size is watched.
    if (!document.querySelector('#bare')) { document.head.insertAdjacentHTML('beforeend', '<style id="bare">#row .pet{height:60px}</style>'); dispatchEvent(new Event('resize')) }
    wear(kind)
    const { el, local } = pets.find(p => p.pet === 'fish' && p.el.closest('#row')), { player } = local, stage = stageOf(el), others = pets.filter(p => p.el !== el), from = el.parentElement.querySelector('canvas')
    for (const p of others) p.local.visible(false)
    const tell = () => new Promise(done => queueMicrotask(done)), run = async (ms, each) => { for (let t = 0; t < ms; t += 1000/60) { step(1000/60); await tell(); each?.() } }
    const to = document.createElement('canvas'), pen = to.getContext('2d', { willReadFrequently: true }), W = to.width = from.clientWidth*2, H = to.height = from.clientHeight*2, wrong = []
    const shoot = () => { pen.clearRect(0, 0, W, H); pen.drawImage(from, 0, 0); return pen.getImageData(0, 0, W, H).data }
    const outside = data => { let n = 0; for (let y = 0; y < H; y++) for (const x of [0, W-1]) if (data[(y*W+x)*4+3] > 40) n++; for (let x = 0; x < W; x++) for (const y of [0, H-1]) if (data[(y*W+x)*4+3] > 40) n++; return n }
    const apart = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])+Math.abs(a[i+3]-b[i+3]) > 90) n++; return n }
    /** How much of it there is, and where its middle is, in CSS pixels. */
    const middle = data => { let n = 0, x = 0, y = 0; for (let i = 3; i < data.length; i += 4) if (data[i] > 200) { n++; x += (i >> 2) % W; y += Math.floor((i >> 2)/W) } return [n, x/n/2, y/n/2] }
    const look = (x, y) => () => player.move(x, y), work = state => () => player.activity(state), act = (name, nap) => () => stage.react(name, 1, nap, () => {}), greet = name => () => stage.greet(name, 1, () => {})
    // [name, how long each part of it goes on, its parts]. A pointer on it keeps it awake for the next part.
    const reactions = ['stand', 'extend', 'rouse', 'nest', 'nod', 'groom', 'dream', 'lean', 'peek', 'trust', 'flinch', 'cheek', 'back', 'tail', 'startle', 'return', 'search', 'pass', 'hesitate', 'spring', 'caught', 'miss', 'brake', 'soft', 'firm', 'keyWake', 'keys', 'pause', 'begin', 'wait', 'noted', 'lick', 'farewell', 'curious', 'chase']
    const scenes = [...reactions.map(name => [name, 2800, act(name)]), ['shake', 2800, act('shake', 'deep')], ['ponder', 8200, act('ponder')], ...[1, 2, 3].map(() => ['done', 2800, act('done')]), ...[1, 2].map(() => ['triumph', 7400, act('triumph')]),
      ...['cheek', 'sniff', 'knead', 'playful', 'nuzzle', 'delighted'].map(name => [name+'!', 2800, greet(name)]),
      ['look around', 2600, look(-120, 10), look(170, -20), look(19, -60), look(-60, 60)], ['tap', 2800, () => { player.move(19, 19); player.tap('tap', 19, 19) }], ['press', 2600, () => player.press({ x: 19, y: 19 }), () => player.press(null)],
      ['tasks', 2600, work('running'), work('waiting'), work('failed'), work('running'), work('idle')], ['nap', 2600, () => player.sleep(), () => player.wake()], ['carry', 2600, () => local.grab(4), () => local.release()],
      ['chased off', 2600, look(170, 0), act('chase'), act('flinch')], ['one after the other', 400, act('done'), act('flinch'), greet('knead'), greet('playful')]]
    stage.leave(); player.wake(); await run(2500)
    const calm = middle(shoot()); let low = calm[2], high = calm[2]
    // The way it goes up and down by itself.
    await run(12000, () => { const y = middle(shoot())[2]; low = Math.min(low, y); high = Math.max(high, y) })
    for (const [name, ms, ...parts] of scenes) {
      player.wake()
      let before = null, last = shoot(), was = middle(last), over = 0, pops = 0, jump = 0, least = Infinity
      const each = () => {
        const now = shoot(), m = middle(now)
        if (before) { const a = apart(before, last), b = apart(last, now); if (Math.min(a, b) > 260 && apart(before, now) < Math.min(a, b)*.35) pops++ }
        over = Math.max(over, outside(now)); least = Math.min(least, m[0]); jump = Math.max(jump, Math.hypot(m[1]-was[1], m[2]-was[2])); before = last; last = now; was = m
      }
      for (const part of parts) { if (!/tasks|nap|press|carry/.test(name)) player.wake(); part(); await run(ms, each) }
      stage.leave(); if (name !== 'nap') player.wake(); await run(name === 'tasks' ? 7000 : 3000, each)
      // It rests at either end of its way, but at one height.
      const end = middle(shoot()), aside = Math.abs(end[1]-calm[1]), off = Math.max(low-end[2], end[2]-high)
      // Head on a slim one shows little of itself.
      if (over || pops || jump > 7 || least < calm[0]*(kind === 'betta' ? .24 : .35) || aside > 24 || off > 3) wrong.push({ name, over, pops, jump: +jump.toFixed(1), least: +(least/calm[0]).toFixed(2), aside: +aside.toFixed(1), off: +off.toFixed(1) })
    }
    for (const p of others) p.local.visible(true)
    return { scenes: scenes.length, wrong }
  }, kind)
  failed += report.wrong.length; console.log(kind, JSON.stringify(report))
}
await browser.close()
if (errors.length) throw new Error([...new Set(errors)].join('\n'))
if (failed) process.exitCode = 1
else console.log('PASS')
