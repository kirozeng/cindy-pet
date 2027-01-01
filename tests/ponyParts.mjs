// No hoof of the pony may run into its face and no part of it may jump, whatever it does. Goes through every frame of every deed on
// pets.html, both ways round, and counts its corners in the outfit that takes the most. Distances in cat units, 2.3 to a pixel of the chat.
// node tests/ponyParts.mjs [long | short | curly] [deed...], after a build.
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { clock } from './clock.mjs'

const [mane = 'long', ...names] = process.argv.slice(2)
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 700, height: 900 }, reducedMotion: 'no-preference' }), errors = []
page.on('pageerror', e => errors.push(e.message)); await page.addInitScript(clock)
await page.addInitScript(() => {
  const S = 11, send = WebGL2RenderingContext.prototype.bufferSubData
  let last = null, before = null
  window.begin = () => { last = before = null; window.worst = { jump: 0, jumpAt: 0, near: Infinity, nearAt: 0 }; window.watch = performance.now() }
  WebGL2RenderingContext.prototype.bufferSubData = function (target, at, mesh, from, length) {
    send.apply(this, arguments)
    window.most = Math.max(window.most ?? 0, length/S || 0)
    if (!window.watch || !length) return
    const now = mesh.slice(0, length), skull = [], hooves = [], leaps = [], { worst } = window, t = Math.round(performance.now()-window.watch)
    for (let o = 0; o < length; o += S) {
      if (now[o+9] === 1) skull.push(o); else if (now[o+9] === 3 && now[o+10] > .5) hooves.push(o)
      // A point that leaves the surface for a single frame and is back in the next has jumped. One that only moves fast has not.
      if (last?.length === length && before?.length === length) {
        const far = (a, b) => Math.abs((a[o]-b[o])*now[o+3]+(a[o+1]-b[o+1])*now[o+4]+(a[o+2]-b[o+2])*now[o+5]), much = Math.min(far(last, before), far(now, last))-far(now, before)
        if (much > 2.5) leaps.push(much)
      }
    }
    // A part is more corners than one ring of a lock at its root, inside the head.
    if (leaps.length >= 24) { const much = leaps.sort((a, b) => b-a)[23]; if (much > worst.jump) { worst.jump = much; worst.jumpAt = t } }
    for (let i = 0; i < hooves.length; i += 5) for (let j = 0; j < skull.length; j += 3) {
      const a = hooves[i], b = skull[j], x = now[a]-now[b], y = now[a+1]-now[b+1], z = now[a+2]-now[b+2], out = x*now[b+3]+y*now[b+4]+z*now[b+5]
      if (out < worst.near && Math.hypot(x, y, z) < 5) { worst.near = out; worst.nearAt = t }
    }
    before = last; last = now
  }
})
await page.goto(pathToFileURL(resolve(import.meta.dirname, '../dist/cat3d/pets.html')).href)
const [report, most] = await page.evaluate(async ([ponyMane, only]) => {
  const dress = more => look({ dog: { ponyHorn: 'horn', ponyMane, ponyTail: ponyMane === 'long' ? 'straight' : 'curly', ...more }, dark: false })
  show('pony'); pets.filter(p => !p.el.closest('#big')).forEach(p => p.stage.visible(false)); dress()
  const { stage, el } = pets.find(p => p.kind === 'pony' && p.el.closest('#big')), tell = () => new Promise(done => queueMicrotask(done)), out = []
  const run = async ms => { for (let t = 0; t < ms; t += 1000/60) { step(1000/60); await tell() } }
  await run(2000)
  // Everything on the page, its habits, every task, sleep, and each party three times as it comes.
  const { party } = body('pony').moves, parties = []
  for (const size of ['small', 'big']) for (let i = 0; i < 400; i++) { const it = party(size), name = size+' '+it.name, n = parties.filter(([one]) => one.startsWith(name+' ')).length; if (n < 3) parties.push([name+' '+(n+1), it]) }
  const all = [...groups.flatMap(([, deeds]) => deeds), ...['ears', 'fly', 'snort', 'graze', 'toss'].map(name => [name, 'idle-'+name]), ...['running', 'waiting', 'failed', 'done'].map(name => [name, 'task-'+name]), ['睡觉', 'sleep'], ...parties]
  for (const [label, deed] of only.length ? all.filter(([label]) => only.some(name => label.startsWith(name))) : all) for (const side of [1, -1]) {
    const text = typeof deed === 'string' ? deed : ''
    if (/^(dream|shake|rouse|keyWake)$/.test(text)) { act('sleep'); await run(3000) }
    begin()
    // `act` changes sides by itself.
    if (!text) stage.act(deed.clip, side, () => {}); else text.startsWith('task-') ? work(text.slice(5)) : act(text)
    await tell()
    await run(text ? (text === 'ponder' || text.startsWith('bored') ? 9000 : 4600)+[...text.matchAll(/=(\d+)/g)].reduce((sum, [, ms]) => sum + +ms, 0) : deed.clip.ms+700)
    if (text.startsWith('task-') || text === 'sleep' || text === 'dream') { work('idle'); if (el.hasAttribute('data-napping')) act('sleep'); await run(3000) }
    window.watch = 0; out.push({ label: label+(side > 0 ? '' : ' -'), ...window.worst }); await run(1500)
  }
  // Past the end of the buffer nothing is drawn at all.
  window.most = 0
  for (const ponyHorn of ['none', 'horn']) for (const ponyTail of ['straight', 'curly']) { dress({ ponyHorn, ponyTail }); for (let i = 0; i < 4; i++) { document.querySelector('#collar').click(); await run(300) } }
  return [out, window.most]
}, [mane, names])
// By itself no deed gets beyond the first of these. It does when one begins while the head is still down at the grass: then a hoof may
// be a good pixel deep under the chin, where nobody sees it. That is listed, and only more than the second, two pixels, fails.
const beyond = (jump, near) => report.filter(one => one.jump > jump || one.near < near), listed = beyond(3.6, -.6), wrong = beyond(4.6, -4.6)
const tell = ({ label, jump, jumpAt, near, nearAt }) => `${label}: jump ${jump.toFixed(1)} at ${jumpAt}, hoof to face ${near.toFixed(1)} at ${nearAt}`
console.log(mane, report.length, 'deeds, wrong', wrong.length, '| listed', listed.map(tell).join(' | ') || 'none')
console.log(mane, 'corners', most, 'of 16000')
await browser.close()
if (errors.length) throw new Error(errors.join('\n'))
if (wrong.length || most > 15800) { console.log('FAIL'); process.exitCode = 1 } else console.log('PASS')
