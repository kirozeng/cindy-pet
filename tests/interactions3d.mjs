// The five scenes the user takes part in: how each begins, ends by itself, gives way to typing, a drag or a task, and how rarely it may come.
import assert from 'node:assert/strict'
import { lab } from './cat3dLab.mjs'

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
      if (was && t-at < 40) for (const [n, m] of [[0, 0], [next.length-11*3200, was.length-11*3200]]) for (let i = 0; i < 11*(n ? 3200 : 690); i += 11)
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
    task: async ms => { await send(0, { kind: 'activity', state: 'running' }); await pass(ms); await send(0, { kind: 'activity', state: 'idle' }) },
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

{ // High five
  const c = await cat()
  await c.task(29000); await c.pass(1400); await c.is('', 'offered after a small task'); await c.pass(3000)
  await c.task(31000); await c.pass(1100); await c.is('done'); await c.pass(200); await c.is('offer')
  await c.at('pointer', 30, 15); await c.pass(3000); await c.is('offer', 'a passing pointer ends it')
  await c.pass(2300); await c.is('', 'keeps its paw up')
  await c.task(31000); await c.pass(1400); await c.is('', 'offered twice within ten minutes'); await c.skip(570000)
  await c.at('pointer', 19, 25); await c.task(31000); await c.pass(1500); await c.is('offer')
  await c.up(); await c.is('clap', 'waits for a second tap'); await c.pass(40); await c.at('tap', 19, 22); await c.pass(1500); await c.is('clap')
  await c.pass(400); await c.is('')
  await c.end()
}
{ // Not for a task that failed, waits, or while the user writes
  const c = await cat(), state = s => c.send(0, { kind: 'activity', state: s })
  await state('running'); await c.pass(31000); await state('failed'); await c.pass(1500); await c.is(''); await c.pass(8000)
  await state('running'); await c.pass(31000); await c.key(); await state('idle'); await c.pass(200); await c.key(); await c.pass(1300); assert.notEqual(await c.now(), 'offer')
  await c.end()
}
for (const [name, begin] of Object.entries({ // Each scene gives way at once and without a leap
  offer: async c => { await c.task(31000); await c.pass(2200) },
  clap: async c => { await c.task(31000); await c.pass(2200); await c.up(); await c.pass(200) },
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
  if (name === 'offer' || name === 'clap' || name === 'ponder' || name === 'chase') await c.down()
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
  await c.down(); await c.pass(480); await c.is('belly'); await c.pass(3200); await c.is('hug'); await c.pass(9000); await c.is('hug')
  await c.up(); await c.is('upright'); await c.pass(1300); await c.is('', 'the tap after a long press counts'); await c.up(); await c.pass(400); assert.notEqual(await c.now(), '', 'deaf after a long press')
  await c.end()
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
  await c.task(31000); await c.pass(1500); await c.is(''); await c.type(); await c.pass(3000); await c.is(''); await c.tail(); await c.pass(200); assert.notEqual(await c.now(), 'chase')
  await c.end()
}
console.log('PASS interactions, cat units per picture and ms until asleep', JSON.stringify(report))
