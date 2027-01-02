// What the chat is doing, told by the cat alone: working, waiting for you, failed, done. Driven by the host's own events.
import assert from 'node:assert/strict'
import { lab } from './cat3dLab.mjs'

// PET=dog asks the same of the dog, PET=lizard of the lizard, PET=owl of the owl, PET=turtle of the turtle, PET=sheep of the sheep, PET=duck of the duck, PET=pony of the pony, PET=rabbit of the rabbit, PET=fish of the fish. That last one swims at 24 pictures a second, by turns with a rest while it waits, and takes two rounds for a big party, as the unhurried turtle does.
const pet = process.env.PET ?? 'cat'
async function cat(first = {}, { reduced = false } = {}) {
  const l = await lab([{ profile: { pet, collar: 'bell' } }], { columns: 1, live: true, clock: true }), { pass, page, send, inside } = l
  await inside(0, () => {
    window.seen = []
    const el = document.querySelector('.winter-mascot')
    new MutationObserver(records => { for (const { attributeName } of records) { if (attributeName === 'data-reaction' && el.dataset.reaction) window.seen.push(el.dataset.reaction); if (attributeName === 'data-knock' && el.hasAttribute('data-knock')) window.seen.push('knock') } }).observe(el, { attributes: true })
  })
  const show = async visible => { await page.evaluate(v => window.frames_[0].contentWindow.postMessage({ jsonrpc: '2.0', method: 'ui/notifications/host-context-changed', params: { cindy: { window: { visible: v } } } }, '*'), visible); await pass(60) }
  const layout = async more => { await page.evaluate(more => window.layout(0, more), { reducedMotion: reduced, ...more }); await pass(40) }
  const self = { ...l, show, layout,
    is: async state => { await send(0, { kind: 'activity', state }); await pass(40) },
    seen: () => inside(0, () => window.seen.splice(0)),
    stance: () => inside(0, () => document.querySelector('.winter-mascot').dataset.task ?? ''),
    at: (kind, x, y, more) => send(0, { kind, x: x+25, y: y+23, ...more }),
    draws: () => inside(0, () => window.draws),
    skip: async ms => { await page.clock.fastForward(ms); await pass(60) },
    has: name => inside(0, name => document.querySelector('.winter-mascot').hasAttribute('data-'+name), name),
    posts: () => page.evaluate(() => window.posts[0].length),
    async lift() { await self.at('down', 19, 20); await self.at('dragstart', 19, 20, { left: 100, lift: 0 }); await self.at('drag', 19, 20, { left: 140, lift: 90 }); await pass(400) },
    async drop() { await self.at('up', 19, 20, { left: 140, lift: 90 }); await pass(2600) },
    end: async () => { assert.deepEqual([l.errors, l.noise], [[], []]); await l.browser.close() } }
  // Opened again with the task in some state already, the way a switch of chats does it.
  if (first.activity || reduced) { await show(false); await layout(first); await show(true); await pass(900) }
  await self.seen()
  return self
}
const parties = ['done', 'triumph', 'noted'], cheered = list => list.filter(name => parties.includes(name))
const cases = {
  async 'a question is not the end'() {
    const c = await cat(); await c.is('running'); await c.pass(20000); await c.seen(); await c.is('waiting'); await c.pass(1500)
    assert.deepEqual(cheered(await c.seen()), []); assert.equal(await c.stance(), 'waiting')
    await c.is('idle'); await c.pass(1500); assert.deepEqual(cheered(await c.seen()), [], 'answered and over'); assert.equal(await c.stance(), ''); await c.end()
  },
  async 'a failure is not the end'() {
    const c = await cat(); await c.is('running'); await c.pass(20000); await c.seen(); await c.is('failed'); await c.pass(1500)
    assert.deepEqual(cheered(await c.seen()), []); assert.equal(await c.stance(), 'failed')
    await c.is('idle'); await c.pass(1500); assert.deepEqual(cheered(await c.seen()), [], 'dismissed'); assert.equal(await c.stance(), ''); await c.end()
  },
  async 'three sizes of an end, by the time worked'() {
    const c = await cat()
    for (const [ms, mark] of [[3000, 'noted'], [9000, 'noted'], [60_000, 'done'], [6*60_000, 'triumph']]) {
      await c.is('running'); await c.pass(2500); if (ms > 2500) await c.skip(ms-2500); await c.seen(); await c.is('idle')
      await c.pass(200); assert.deepEqual(cheered(await c.seen()), [], 'not before it has settled')
      await c.pass(400); assert.deepEqual(cheered(await c.seen()), [mark], ms+' ms'); await c.pass(5000)
    }
    await c.end()
  },
  async 'a big party is longer than an ordinary one'() {
    const long = {}
    for (const [name, ms] of [['done', 60_000], ['triumph', 6*60_000]]) {
      long[name] = []
      for (let i = 0; i < 4; i++) { const c = await cat(); await c.is('running'); await c.pass(2500); await c.skip(ms); await c.is('idle'); await c.pass(400)
        let t = 0; while (t < 8000 && await c.inside(0, () => ['done', 'triumph'].includes(document.querySelector('.winter-mascot').dataset.reaction))) { await c.pass(50); t += 50 }
        long[name].push(t); await c.end() }
    }
    console.log('     ', JSON.stringify(long)); assert(Math.min(...long.triumph) > Math.max(...long.done)); assert(Math.max(...long.triumph) < (pet === 'fish' || pet === 'turtle' ? 6600 : 6000))
  },
  async 'waiting for you is not work'() {
    const c = await cat()
    for (const [a, b, mark] of [[2, 1, 'done'], [4, 3, 'triumph']]) {
      await c.is('running'); await c.pass(2500); await c.skip(a*60_000); await c.is('waiting'); await c.pass(2000); await c.skip(20*60_000); await c.seen()
      await c.is('running'); await c.pass(1500); assert.deepEqual(await c.seen(), [], 'no second start'); assert.equal(await c.stance(), 'running')
      await c.skip(b*60_000); await c.is('idle'); await c.pass(600); assert.deepEqual(cheered(await c.seen()), [mark]); await c.pass(5000)
    }
    await c.end()
  },
  async 'a turn that ends in a question'() {
    const c = await cat(); await c.is('running'); await c.pass(20000); await c.seen(); await c.is('idle'); await c.pass(120); await c.is('waiting'); await c.pass(2500)
    assert.deepEqual(cheered(await c.seen()), []); assert.equal(await c.stance(), 'waiting'); await c.end()
  },
  async 'a stop by hand'() {
    const c = await cat(); await c.is('running'); await c.pass(20000); await c.send(0, { kind: 'pointer', x: 540, y: 120 }); await c.pass(500); await c.seen()
    await c.is('idle'); await c.pass(700); assert.deepEqual(cheered(await c.seen()), ['noted'], 'pointer at the button'); await c.pass(3000)
    await c.is('running'); await c.pass(20000); await c.send(0, { kind: 'pointer', x: 200, y: 120 }); await c.pass(500); await c.seen()
    await c.is('idle'); await c.pass(700); assert.deepEqual(cheered(await c.seen()), ['done'], 'pointer elsewhere'); await c.end()
  },
  async 'opened on a chat that is already somewhere'() {
    for (const activity of ['idle', 'waiting', 'failed', 'running']) {
      const c = await cat({ activity }); await c.pass(1500)
      assert.deepEqual(await c.seen(), [], activity); assert.equal(await c.stance(), activity === 'idle' ? '' : activity)
      if (activity === 'running') { await c.is('idle'); await c.pass(700); assert.deepEqual(cheered(await c.seen()), ['done'], 'length unknown') }
      await c.end()
    }
  },
  async 'while the page was hidden'() {
    const c = await cat(); await c.is('running'); await c.pass(20000)
    for (const [activity, stance] of [['idle', ''], ['running', 'running'], ['waiting', 'waiting'], ['failed', 'failed'], ['idle', '']]) {
      await c.show(false); await c.seen(); await c.skip(5000); await c.layout({ activity }); await c.show(true); await c.pass(2000)
      assert.deepEqual((await c.seen()).filter(n => [...parties, 'knock', 'begin'].includes(n)), [], activity); assert.equal(await c.stance(), stance)
    }
    await c.end()
  },
  async 'the same news again'() {
    const c = await cat(); await c.is('running'); for (let i = 0; i < 5; i++) { await c.layout({ activity: 'running' }); await c.pass(700) }
    assert.deepEqual((await c.seen()).filter(n => n === 'begin').length, 1)
    await c.layout({ activity: 'waiting' }); for (let i = 0; i < 5; i++) { await c.layout({ activity: 'waiting' }); await c.is('waiting'); await c.pass(700) }
    assert.deepEqual(await c.seen(), ['knock']); await c.end()
  },
  async 'asleep when it comes'() {
    for (const state of ['waiting', 'failed', 'running']) {
      const c = await cat(); await c.pass(16000); assert(await c.has('napping')); await c.seen(); await c.is(state); await c.pass(3500)
      assert(!await c.has('napping')); assert.equal(await c.stance(), state); assert.deepEqual(cheered(await c.seen()), []); await c.pass(15000); assert(!await c.has('napping'), 'stays up'); await c.end()
    }
  },
  async 'in the air when it changes'() {
    for (const state of ['idle', 'waiting', 'failed', 'running']) {
      const c = await cat(); await c.is(state === 'running' ? 'waiting' : 'running'); await c.pass(20000); await c.lift(); assert(await c.has('carry')); await c.seen()
      await c.is(state); await c.pass(800); assert(await c.has('carry'), 'still held'); await c.drop(); await c.pass(1500)
      assert(!await c.has('carry')); assert.deepEqual(cheered(await c.seen()), []); assert.equal(await c.stance(), state === 'idle' ? '' : state, state); await c.end()
    }
  },
  async 'typing comes first'() {
    const c = await cat(), type = async n => { for (let i = 0; i < n; i++) { await c.at('typing', 0, 0, { caret: 200 }); await c.pass(180) } }
    await c.is('running'); await c.pass(20000); await type(5); await c.is('idle'); await type(5); await c.pass(3000); assert.deepEqual(cheered(await c.seen()), [], 'over, but busy typing')
    await c.is('running'); await c.pass(3000); await type(3); await c.is('waiting'); await type(5); assert.equal(await c.stance(), '', 'not while typing')
    await c.pass(1600); assert.equal(await c.stance(), 'waiting', 'afterwards'); await c.seen(); await type(4); assert.equal(await c.stance(), ''); await c.pass(1600)
    assert.equal(await c.stance(), 'waiting'); assert(!(await c.seen()).includes('knock'), 'and it does not knock again')
    await c.is('running'); await c.pass(3000); await type(3); await c.is('failed'); await type(3); await c.pass(1600); assert.equal(await c.stance(), 'failed', 'that was the old message')
    await type(2); await c.pass(2500); assert.equal(await c.stance(), '', 'you went on'); await c.end()
  },
  async 'a touch comes first'() {
    const c = await cat(); await c.is('running'); await c.pass(3000); await c.is('waiting'); await c.pass(3000); await c.seen()
    await c.at('tap', 19, 10); await c.pass(700); assert(await c.has('greeting'), 'answers'); await c.pass(4000); assert.equal(await c.stance(), 'waiting'); assert(!(await c.seen()).includes('knock'))
    await c.lift(); await c.drop(); await c.pass(1500); assert.equal(await c.stance(), 'waiting'); assert(!(await c.seen()).includes('knock'))
    await c.is('failed'); await c.pass(3000); assert.equal(await c.stance(), 'failed'); await c.at('tap', 19, 10); await c.pass(4500); assert.equal(await c.stance(), '', 'comforted'); await c.end()
  },
  async 'a group chat'() {
    const c = await cat(); await c.is('running'); await c.pass(20000); await c.is('failed'); await c.pass(2000); assert.equal(await c.stance(), 'failed'); await c.seen()
    await c.is('running'); await c.pass(2000); assert.equal(await c.stance(), 'running'); assert.deepEqual((await c.seen()).filter(n => n === 'begin'), ['begin'])
    await c.pass(18000); await c.is('idle'); await c.pass(700); assert.deepEqual(cheered(await c.seen()), ['done'])
    await c.pass(4000); await c.is('failed'); await c.pass(1500); assert.equal(await c.stance(), 'failed', 'an error in the input alone'); await c.end()
  },
  async 'a failure passes'() {
    const c = await cat(); await c.is('running'); await c.pass(3000); await c.is('failed'); await c.pass(3000); await c.skip(2*60_000); assert.equal(await c.stance(), 'failed')
    await c.skip(61_000); await c.pass(3500); assert.equal(await c.stance(), ''); await c.end()
  },
  async 'holds still and stays put'() {
    const c = await cat(); await c.pass(1500); const posts = await c.posts()
    for (const state of ['running', 'waiting', 'failed']) {
      await c.inside(0, () => { Math.random = () => .5 }); await c.is(state); await c.pass(4500); const from = await c.draws(); await c.pass(12000); const n = await c.draws()-from
      // The dog wags once in that time and the owl looks round once, 96 frames, and both blink up to three times, 18 frames each. The lizard rolls its tail out
      // and back and tastes the air once while it works, about 130 frames. The turtle takes four more steps, which is as long. The sheep chews five times, about 180. The duck marches a few steps, about 110, the pony marks time with its hooves, and the rabbit types once more. More would mean that it does not come to rest.
      console.log('     ', state, n, 'frames in 12 s'); assert(n < (pet === 'fish' ? state === 'waiting' ? 170 : 12*24+20 : pet === 'dog' || pet === 'owl' ? 96+3*18+5 : ['lizard', 'turtle', 'duck', 'pony', 'rabbit'].includes(pet) ? 130+3*18+5 : pet === 'sheep' ? 180+3*18+5 : 90), state+' draws '+n)
    }
    assert.equal(await c.posts(), posts, 'no position messages'); await c.end()
  },
  async 'the other pet in the middle of it'() {
    const c = await cat(), other = pet === 'dog' ? 'cat' : 'dog'
    const become = async pet => { await c.page.evaluate(profile => { const cell = window.cells_[0]; cell.profile = profile }, { pet }); await c.show(false); await c.show(true); await c.pass(400) }
    const picture = () => c.page.locator('iframe').screenshot()
    for (const state of ['running', 'waiting', 'failed']) {
      await c.is(state); await c.pass(1500); await become(other); assert.equal(await c.stance(), state, 'still '+state); const one = await picture()
      await become(pet); assert.equal(await c.stance(), state); assert(!one.equals(await picture()), 'another pet'); assert.equal(await c.inside(0, () => document.querySelectorAll('canvas').length), 1)
    }
    await c.is('idle'); await c.pass(500); await c.lift(); await become(other); await c.drop(); assert.equal(await c.has('carry'), false)
    for (let i = 0; i < 80 && !await c.has('napping'); i++) await c.pass(250)
    assert(await c.has('napping')); await become(pet); await c.pass(3000); assert(await c.has('napping'), 'sleeps on'); await c.at('tap', 19, 20); await c.pass(3000); assert(!await c.has('napping')); await c.end()
  },
  async 'without motion'() {
    const c = await cat({}, { reduced: true }), layout = activity => c.layout({ activity })
    for (const state of ['running', 'waiting', 'failed', 'running', 'idle']) { await layout(state); await c.pass(state === 'idle' ? 500 : 300); assert.equal(await c.stance(), state === 'idle' ? 'done' : state)
      const from = await c.draws(); await c.pass(1500); assert(await c.draws()-from <= 1, state+' is one picture') }
    await c.pass(1500); assert.equal(await c.stance(), ''); await c.end()
  },
}
const only = process.argv[2]; let failed = 0
for (const [name, run] of Object.entries(cases)) if (!only || name.includes(only)) try { await run(); console.log('ok  ', name) } catch (error) { failed++; console.log('FAIL', name, '—', error.message.split('\n').slice(0, 3).join(' ')) }
process.exit(failed ? 1 : 0)
