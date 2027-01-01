// The scenes the user takes part in: how each begins, ends by itself, gives way to typing, a drag or a task, and how rarely it may come.
import assert from 'node:assert/strict'
import { PNG } from 'pngjs'
import { lab } from './cat3dLab.mjs'

/** Soft shading rounds the other way here and there when a clock is a few ms off. */
const alike = (a, b) => { const [x, y] = [a, b].map(shot => PNG.sync.read(shot).data); return x.every((v, i) => Math.abs(v-y[i]) <= 2) }

/** One cat with helpers. `hour` is the time of day it believes in. */
async function cat({ hour = 15, random = .3, ...cell } = {}) {
  const l = await lab([cell], { columns: 1, live: true, clock: true, hour }), { pass, page, send, inside } = l
  await inside(0, value => {
    Math.random = () => value
    // The furthest any point of the trunk, head, ears and tail goes between two pictures.
    // Pads come and go with the paws, so count from both ends of the mesh.
    const gl = WebGL2RenderingContext.prototype, { bufferSubData } = gl
    let was = null, at = 0
    window.leap = 0
    gl.bufferSubData = function (target, offset, mesh, start, length) {
      const next = mesh.slice(0, length), t = performance.now()
      if (was && t-at < 40) for (const [n, m] of [[0, 0], [next.length-11*3200, was.length-11*3200]]) for (let i = 0; i < 11*(n ? 3200 : 860); i += 11)
        window.leap = Math.max(window.leap, Math.hypot(next[n+i]-was[m+i], next[n+i+1]-was[m+i+1], next[n+i+2]-was[m+i+2]) / Math.max(1, (t-at)/16))
      was = next; at = t
      return bufferSubData.call(this, target, offset, mesh, start, length)
    }
  }, random)
  const at = (kind, x, y, more) => send(0, { kind, x: x+25, y: y+23, ...more })
  const self = {
    ...l, at,
    now: () => inside(0, () => { const el = document.querySelector('.winter-mascot'); return el.dataset.reaction ?? el.dataset.greeting ?? (el.hasAttribute('data-napping') ? 'napping' : el.hasAttribute('data-held') ? 'held' : '') }),
    is: async (name, why = '') => assert.equal(await self.now(), name, why),
    down: () => at('down', 19, 22), up: async () => { await at('up', 19, 22); await at('tap', 19, 22) },
    key: (caret = 130) => send(0, { kind: 'typing', caret }), type: async (n = 6, caret) => { for (let i = 0; i < n; i++) { await self.key(caret); await pass(110) } },
    tail: async (n = 3) => { for (const kind of ['tap', 'doubletap', 'tap'].slice(0, n)) { await at(kind, 27, 33); await pass(150) } },
    lift: async () => { await at('dragstart', 19, 17, { left: 100, lift: 0 }); for (let i = 1; i <= 6; i++) { await at('drag', 19, 17, { left: 100+i*4, lift: i*3 }); await pass(16) } },
    drop: () => send(0, { kind: 'drop', left: 124, lift: 18 }),
    leap: async () => { const n = await inside(0, () => { const n = window.leap; window.leap = 0; return n }); return Math.round(n*10)/10 },
    calls: () => page.evaluate(() => window.calls.splice(0).map(c => c.operation)),
    skip: async ms => { await page.clock.fastForward(ms); await pass(50) }, // long waits, not drawn
    end: async () => { assert.deepEqual([l.errors, l.noise], [[], []]); await l.browser.close() },
  }
  await at('pointer', 19, 25); await pass(200)
  return self
}
const report = {}
/** Real chance again, but the same every time. */
function dice(seed) { Math.random = () => { seed = seed+0x6D2B79F5|0; let t = Math.imul(seed^seed>>>15, 1|seed); t = t+Math.imul(t^t>>>7, 61|t)^t; return ((t^t>>>14)>>>0)/4294967296 } }

for (const [name, begin] of Object.entries({ // Each scene gives way at once and without a leap
  ponder: async c => { await c.type(); await c.pass(3600) },
  chase: async c => { await c.tail(); await c.pass(350) },
  belly: async c => { await c.down(); await c.pass(1500) },
  hug: async c => { await c.down(); await c.pass(4300) },
  upright: async c => { await c.down(); await c.pass(1500); await c.up(); await c.pass(100) },
})) {
  const c = await cat(), leaps = report[name] = {}
  await begin(c); await c.is(name); leaps.itself = await c.leap()
  await c.key(); await c.pass(60); await c.is('', name+' ignores a key'); await c.type(3); leaps.typing = await c.leap()
  await c.at('up', 19, 22); await c.skip(600000); await c.down(); await c.up(); await c.pass(5000) // it fell asleep
  await begin(c); await c.is(name, name+' does not come again'); await c.leap()
  if (name === 'ponder' || name === 'chase') await c.down()
  await c.lift(); assert.equal(await c.inside(0, () => document.querySelector('.winter-mascot').hasAttribute('data-held')), true, name+' cannot be lifted')
  await c.drop(); await c.pass(2500); await c.is(''); await c.skip(600000); await c.down(); await c.up(); await c.pass(5000)
  await begin(c); await c.is(name); await c.leap()
  await c.send(0, { kind: 'activity', state: 'running' }); await c.pass(50); await c.is('begin', name+' holds up a task'); await c.pass(400); leaps.task = await c.leap()
  await c.up(); await c.pass(1500); await c.end()
  assert(Math.max(leaps.typing, leaps.task) < 16, name+' jumps: '+JSON.stringify(leaps)) // a whipping tail does 15 by itself
}
{ // Thinking along: only after real typing, with a known caret, turned to it, and not all the time
  const c = await cat(), lies = () => c.inside(0, () => document.querySelector('.winter-mascot').dataset.reaction === 'ponder')
  await c.type(2); await c.pass(3000); assert(!await lies()); await c.type(6, null); await c.pass(3000); assert(!await lies(), 'without a caret')
  await c.type(); await c.pass(2400); assert(!await lies(), 'too soon'); await c.pass(200); assert(await lies())
  await c.key(); await c.pass(30); assert(!await lies()); await c.type(); await c.pass(3000); assert(!await lies(), 'again within 15 s')
  await c.pass(15000); await c.type(); await c.pass(4200); assert(await lies()); await c.pass(8000); assert(!await lies(), 'never gets up')
  assert.equal(await c.page.evaluate(() => window.posts[0].length), 0, 'it must not move its page')
  await c.end()
}
{ // The tail: three taps close together, and on the tail
  const c = await cat()
  await c.tail(2); await c.pass(1200); await c.at('tap', 27, 33); await c.pass(200); assert.notEqual(await c.now(), 'chase', 'too slow'); await c.pass(4000)
  for (let i = 0; i < 3; i++) { await c.at('tap', 12, 22); await c.pass(150) } assert.notEqual(await c.now(), 'chase', 'not the tail'); await c.pass(4000)
  await c.tail(); await c.is('chase'); await c.pass(2700); await c.is('groom'); await c.pass(1800); await c.is('')
  await c.end()
}
{ // The belly: a press that stays put. A drag that starts early is only ever a drag.
  const c = await cat()
  await c.down(); await c.pass(400); await c.is(''); await c.up(); await c.pass(400); assert.notEqual(await c.now(), 'belly', 'a slow click'); await c.pass(3000)
  await c.down(); await c.pass(300); await c.lift(); await c.is('lift'); await c.pass(600); assert.notEqual(await c.now(), 'belly', 'lies down in the air'); await c.drop(); await c.pass(3000)
  await c.down(); await c.pass(480); await c.is('belly'); await c.pass(3200); await c.is('hug')
  await c.up(); await c.is('upright'); await c.pass(1300); await c.is('', 'the tap after a long press counts'); await c.up(); await c.pass(400); assert.notEqual(await c.now(), '', 'deaf after a long press')
  await c.end()
}
{ // Held for long: a few bouts of kicks, then a rest, and never in a steady beat. It gets up from either.
  const c = await cat(), bouts = []
  await c.inside(0, dice, 5); await c.down(); await c.pass(500); await c.is('belly'); await c.leap()
  let was = 'belly', since = 0
  for (let ms = 0; ms < 60000; ms += 100) {
    await c.pass(100); since += 100
    const name = await c.now(); assert(['belly', 'hug', 'laze'].includes(name), 'gets up by itself: '+name)
    if (name !== was) { bouts.push([was, since]); was = name; since = 0 }
  }
  const lengths = name => bouts.filter(([n]) => n === name).map(([, ms]) => ms), kicks = lengths('hug'), rests = lengths('laze')
  assert(kicks.length >= 3 && rests.length >= 3 && Math.min(...rests) >= 2300, JSON.stringify(bouts))
  for (const all of [kicks, rests]) assert(new Set(all).size >= 3 && Math.max(...all)-Math.min(...all) > 600, 'a steady beat: '+all)
  report.bouts = bouts.slice(1, 9).map(([name, ms]) => name+' '+ms).join(', '); report.held = await c.leap()
  for (const name of ['hug', 'laze']) {
    for (const there of [false, true]) for (let i = 0; (await c.now() === name) !== there && i < 200; i++) await c.pass(100) // from its start
    await c.is(name); await c.pass(700); await c.is(name); await c.leap(); await c.up(); await c.is('upright'); await c.pass(1300); await c.is(''); const leap = await c.leap()
    assert(leap < 16, `jumps up from ${name}: ${leap}`); await c.pass(2500); await c.down(); await c.pass(3900)
  }
  await c.up(); await c.pass(1500); await c.end()
}
{ // Twenty parties, for tasks and double clicks in turn. Each ends by itself, none jumps, and the dice are cast before the first picture.
  const c = await cat(), leaps = [], lasting = []
  await c.inside(0, dice, 9)
  for (let i = 0; i < 20; i++) {
    const name = i%2 ? 'delighted' : 'done'
    await c.at('pointer', [70, -20, 19, 40][i%4], [30, 20, -20, 60][i%4]); await c.pass(600)
    if (i%2) await c.at('doubletap', 19, 19); else { await c.send(0, { kind: 'activity', state: 'running' }); await c.pass(1600); await c.page.clock.fastForward(12000); await c.pass(60); await c.send(0, { kind: 'activity', state: 'idle' }); await c.pass(300) }
    await c.pass(20); await c.is(name); await c.leap()
    let ms = 20; while (await c.now() === name && ms < 4000) { await c.pass(50); ms += 50 }
    lasting.push(ms); leaps.push(await c.leap()); await c.pass(1200)
  }
  report.parties = { ms: [Math.min(...lasting), Math.max(...lasting)], leap: Math.max(...leaps) }
  assert(Math.max(...lasting) < 2400, 'too long: '+lasting); assert(Math.max(...leaps) < 16, 'jumps: '+leaps)
  await c.end()
}
{ // From one state of a task into any other, half way or settled, and out of it by hand
  const c = await cat(), leaps = {}, is = state => c.send(0, { kind: 'activity', state })
  for (const settled of [4200, 260]) for (const [from, to] of [['running', 'waiting'], ['waiting', 'running'], ['running', 'failed'], ['failed', 'running'], ['waiting', 'failed'], ['failed', 'waiting'], ['waiting', 'idle'], ['failed', 'idle']]) {
    await is(from); await c.pass(settled); await c.leap(); await is(to); await c.pass(3000); leaps[from+' '+to+' '+settled] = await c.leap()
  }
  for (const state of ['waiting', 'failed']) for (const [name, act] of [['tap', () => c.at('tap', 19, 12)], ['typing', () => c.send(0, { kind: 'typing', caret: 130 })], ['double', () => c.at('doubletap', 19, 19)]]) {
    await is('running'); await c.pass(2500); await is(state); await c.pass(3500); await c.leap(); await act(); await c.pass(4200); leaps[state+' '+name] = await c.leap()
  }
  await is('running'); await c.pass(2500); await c.page.clock.fastForward(6*60_000); await c.pass(60); await c.leap(); await is('idle'); await c.pass(5000); leaps.triumph = await c.leap()
  report.states = Math.max(...Object.values(leaps)); assert(report.states < 16, 'jumps: '+JSON.stringify(leaps)); await c.end()
}
{ // A stretch is its own business: the pointer turns no head until the cat sits again
  const stretch = async spot => {
    const c = await cat(), shots = []
    await c.at('pointer', 5, 39); await c.pass(500); await c.is('extend')
    if (spot) await c.at('pointer', ...spot)
    for (const ms of [250, 600, 500, 1600]) { await c.pass(ms); shots.push(await c.page.screenshot()) }
    await c.end(); return shots
  }
  const still = await stretch()
  for (const spot of [[-60, 17], [98, 17], [19, -55]]) {
    const shots = await stretch(spot)
    assert.deepEqual(shots.map((shot, i) => alike(shot, still[i])), [true, true, true, false], 'the head follows '+spot)
  }
}
{ // Day and night
  const awake = async hour => { const c = await cat({ hour }); await c.send(0, { kind: 'leave' }); let ms = 0; while (await c.now() !== 'napping' && ms < 30000) { await c.pass(100); ms += 100 } await c.end(); return ms }
  report.asleep = { day: await awake(15), night: await awake(23), small: await awake(3) }
  assert(report.asleep.night < report.asleep.day*.7 && report.asleep.small === report.asleep.night, JSON.stringify(report.asleep))
  const c = await cat({ hour: 8 }), show = async visible => { await c.page.evaluate(v => window.frames_[0].contentWindow.postMessage({ jsonrpc: '2.0', method: 'ui/notifications/host-context-changed', params: { cindy: { window: { visible: v } } } }, '*'), visible); await c.pass(100) }
  await c.is('extend'); assert.deepEqual((await c.calls()).filter(o => o === 'morning'), ['morning'])
  await c.pass(5000); await c.at('pointer', 20, 20); await c.pass(200); assert.notEqual(await c.now(), 'extend', 'twice a day')
  await show(false); await show(true); await c.page.evaluate(() => window.layout(0)); await c.pass(400); await c.at('enter', 20, 20); await c.pass(200); assert.notEqual(await c.now(), 'extend'); assert(!(await c.calls()).includes('morning'))
  await c.end()
  for (const [hour, morning] of [[15], [4], [8, 'today']]) {
    const c = await cat({ hour, morning: morning && new Date(1_800_000_060_000).toDateString() }); await c.pass(200)
    assert.notEqual(await c.now(), 'extend', hour+' o’clock '+morning); assert(!(await c.calls()).includes('morning')); await c.end()
  }
}
{ // Reduced motion: none of it, and a long press stays a click
  const c = await cat()
  await c.page.evaluate(() => window.layout(0, { reducedMotion: true })); await c.pass(100)
  await c.down(); await c.pass(900); await c.is(''); await c.up(); await c.pass(400); await c.is('delighted'); await c.pass(1500)
  await c.type(); await c.pass(3000); await c.is(''); await c.tail(); await c.pass(200); assert.notEqual(await c.now(), 'chase')
  await c.end()
}
console.log('PASS interactions, cat units per picture and ms until asleep', JSON.stringify(report))
