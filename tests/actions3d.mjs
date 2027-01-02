// Every action of the official chat page, triggered the way the host would. Each must begin, be drawn and end by itself.
// node tests/actions3d.mjs [dog|lizard|owl|turtle|sheep|duck|pony|rabbit]
import assert from 'node:assert/strict'
import { lab } from './cat3dLab.mjs'

const pet = process.argv[2] ?? 'cat', dog = pet === 'dog' // its tail stands beside it, where the cat has its back
const sheep = pet === 'sheep', duck = pet === 'duck', pony = pet === 'pony', rabbit = pet === 'rabbit', grounded = dog || sheep || duck || pony || rabbit || pet === 'owl' || pet === 'turtle'
const l = await lab([{ profile: { pet, collar: 'bell', dogCollar: 'bell', sheepCollar: 'bell', ponyCollar: 'bell', rabbitCollar: 'bell' } }], { columns: 1, live: true, clock: true }), { pass, page, send, inside } = l
await inside(0, () => {
  const el = document.querySelector('.winter-mascot'), open = new Map()
  window.log = []; window.running = open
  const names = ['reaction', 'greeting', 'play', 'yawn', 'bored', 'napping', 'typing', 'listening', 'affection', 'brushed', 'thinking', 'paw-at-status', 'task-start', 'task-done', 'wake-stretch', 'context-menu', 'petted', 'held', 'falling', 'grip', 'landed']
  new MutationObserver(records => { for (const name of new Set(records.map(r => r.attributeName.slice(5)))) {
    const was = open.get(name), now = el.getAttribute('data-'+name)
    if (was && (now === null || now !== was.value || ['reaction', 'greeting'].includes(name))) { window.log.push({ name, value: was.value, ms: performance.now()-was.at, draws: window.draws-was.draws }); open.delete(name) }
    if (now !== null && !open.has(name)) open.set(name, { value: now, at: performance.now(), draws: window.draws })
  } }).observe(el, { attributes: true, attributeFilter: names.map(n => 'data-'+n) })
})
const done = new Map()
/** Runs one scene from a fresh start and checks what it must have shown. */
async function scene(title, expected, play) {
  if (await inside(0, () => !!document.querySelector('[data-napping]'))) { await tap(19, 20); await pass(3000) } // it sleeps on in a hidden window
  for (const visible of [false, true]) { await page.evaluate(v => window.frames_[0].contentWindow.postMessage({ jsonrpc: '2.0', method: 'ui/notifications/host-context-changed', params: { cindy: { window: { visible: v } } } }, '*'), visible); await pass(40) }
  await page.evaluate(() => window.layout(0)); await pass(700)
  await inside(0, () => { window.log.length = 0; Math.random = () => .99 })
  await play(); await pass(3200)
  // A turtle takes its time, and a pony or a rabbit that fell to get up: as long as it needs to finish, but no longer, or it gets bored and begins something else.
  if (pet === 'turtle' || pony || rabbit) for (let i = 0; i < 20 && await inside(0, () => document.querySelector('.winter-mascot').matches('[data-reaction],[data-greeting]')); i++) await pass(150)
  if (await inside(0, () => window.running.get('reaction')?.value === 'nod')) await pass(2000) // a long one is over just as it gets sleepy
  const log = await inside(0, () => window.log), names = log.map(e => e.name === 'reaction' || e.name === 'greeting' ? e.value : e.name)
  for (const name of expected) {
    const entry = log[names.indexOf(name)]
    assert(entry, `${title}: no ${name}, only ${names.join(', ')}`)
    assert(entry.draws > 2, `${title}: ${name} was not drawn`)
    done.set(name, Math.max(done.get(name) ?? 0, Math.round(entry.ms)))
  }
  const stuck = await inside(0, () => [...window.running].filter(([n]) => !['bored', 'napping', 'thinking', 'paw-at-status', 'brushed'].includes(n)).map(([n, { value }]) => n+' '+value))
  assert.deepEqual(stuck, [], title+' never ends')
  assert.equal(await inside(0, () => document.querySelector('.winter-mascot').matches('[data-reaction],[data-greeting]')), false, title+' never ends')
}
// Mascot coordinates, 38 × 37 from the upper left of its box.
const at = (kind, x, y, more) => send(0, { kind, x: x+25, y: y+23, ...more })
const move = (x, y) => at('pointer', x, y), leave = () => send(0, { kind: 'leave' }), key = () => send(0, { kind: 'typing', caret: 130 })
const tap = async (x, y) => { await at('tap', x, y); await pass(330) }
const path = async (...points) => { for (const [x, y, ms = 16] of points) { await move(x, y); await pass(ms) } }
const nap = async (ms = 0) => { await leave(); for (let i = 0; i < 60 && !await inside(0, () => document.querySelector('[data-napping]')); i++) await pass(250); await pass(ms) }
const lift = async () => { await at('dragstart', 19, 17, { left: 100, lift: 0 }); for (let i = 1; i <= 8; i++) { await at('drag', 19, 17, { left: 100+i*4, lift: i*9 }); await pass(40) } }
const drop = async (left, high) => { await at('drag', 19, 17, { left, lift: high }); await pass(20); await send(0, { kind: 'drop', left, lift: high }) }

await scene('above', ['stand'], () => path([35, -10, 700]))
await scene('below', ['extend'], () => path([5, 39, 700]))
await scene('cheek', ['cheek', 'flinch'], async () => { for (let i = 0; i < 3; i++) await tap(9, 21) })
await scene('back', ['back'], () => dog || pony || rabbit ? tap(27, 21) : pet === 'lizard' ? tap(28, 27) : pet === 'turtle' ? tap(28, 21) : tap(31, 28))
await scene('tail', ['tail'], () => dog || pony ? tap(34, 28) : rabbit ? tap(26, 29) : pet === 'owl' ? tap(26, 32) : pet === 'turtle' ? tap(31, 30) : duck ? tap(25, 28) : sheep ? tap(32, 21) : tap(32, 38)) // a sheep's is short and up on its rump
await scene('wash', ['groom'], async () => { await tap(10, 34); if (duck) await pass(800) }) // it takes its time over its feathers
// A lizard has no ears. What answers in their place is the top of its eyes.
const [ex, ey] = pet === 'lizard' ? [14, 19] : pet === 'turtle' ? [8, 17] : sheep ? [2, 15] : duck ? [12, 5] : [8, 5] // it lies low and side on: its near eye, well down the box. A turtle's crown is as low, and the ears of a sheep are small, level with its eyes
await scene('ear', ['nuzzle', 'petted'], () => tap(ex, ey))
// Lying low, its eye and face are where a cat's chest is: a lizard is tapped higher up, clear of them.
const [bx, by] = pet === 'lizard' ? [8, 12] : [18, 22]
await scene('taps', ['playful', 'cheek', 'sniff', 'knead', 'play'], async () => { for (let i = 0; i < 4; i++) { await tap(bx, by); await pass(1700) } })
await scene('double tap', ['delighted'], () => at('doubletap', 19, 19))
await scene('half a stroke', ['lean', 'peek'], () => path([7, 15, 115], [13, 15, 1000]))
await scene('stroke on', ['trust'], () => path([7, 15, 115], [13, 15, 300], [23, 15]))
await scene('stroke', ['affection'], () => path([6, 14, 80], [11, 14, 80], [18, 14]))
// Brushing past keeps the cat's fixed ear corners for anything whose ears do not hang, the lizard too.
await scene('ear hair', ['brushed'], () => pet === 'lizard' || pet === 'turtle' ? path([8, 8, 60], [19, 30]) : path([ex, ey, 60], [19, 30]))
await scene('nearby', ['listening'], () => path([48, 12, 500]))
await scene('rush', ['startle'], () => path([-12, 15], [11, 15]))
await scene('pass', ['pass'], () => path([-2, 23], [36, 23]))
await scene('hesitate', ['hesitate'], () => path([25, 23], [32, 23]))
await scene('leave and return', ['search', 'return'], async () => { await path([25, 16, 200]); await leave(); await pass(500); await path([26, 16]) })
await scene('farewell', ['farewell'], () => path([32, 16], [55, 16]))
await scene('linger', ['curious'], () => path([32, 28, 340], [33, 29, 760]))
const chase = [[5, 4], [29, 4], [19, 4]]
await scene('caught', ['spring', 'caught'], () => path(...chase))
await scene('miss', ['spring', 'miss'], () => path(...chase, [19, 4, 270], [-5, 4]))
await scene('feint', ['spring', 'brake'], () => path(...chase, [19, 4, 120], [-5, 4]))
await scene('drop low', ['lift', 'held', 'soft', 'landed'], async () => { await lift(); await drop(130, 6) })
await scene('drop high', ['lift', 'brace', 'falling', 'firm'], async () => { await lift(); await drop(130, 90); if (sheep) await pass(600) }) // all that wool takes longer to shake out
await scene('wall', [grounded ? 'falling' : 'grip', 'brace'], async () => { await lift(); await inside(0, () => { Math.random = () => 0 }); await drop(130, 90); if (sheep) await pass(600) })
await scene('typing', ['typing', 'keys', 'pause', 'ponder'], async () => { for (let i = 0; i < 9; i++) { await key(); await pass(90) } await pass(8500) })
const work = async (ms, end = 'idle') => { await send(0, { kind: 'activity', state: 'running' }); await pass(2000); await page.clock.fastForward(ms); await pass(60); await send(0, { kind: 'activity', state: end }); await pass(1500) }
await scene('task', ['begin', 'task-start', 'done', 'task-done', 'wake-stretch'], () => work(20_000))
await scene('small task', ['begin', 'noted'], () => work(1000))
await scene('long task', ['begin', 'triumph', 'task-done'], async () => { if (sheep) await inside(0, () => { Math.random = () => .5 }); await work(6*60_000); if (pet !== 'cat') await pass(1600) }) // its longest would end when it is already bored
await scene('approval', ['wait', 'thinking'], async () => { await send(0, { kind: 'status', status: { state: 'waiting', x: 10, y: -12 } }); await pass(1500); await send(0, { kind: 'status', status: null }) })
await scene('working', ['paw-at-status'], async () => { await send(0, { kind: 'status', status: { state: 'working', x: 10, y: -12 } }); await pass(1500); await send(0, { kind: 'status', status: null }) })
await scene('right click', ['context-menu'], () => send(0, { kind: 'contextmenu' }))
await scene('bored', ['nod', 'bored', 'lick', 'yawn'], async () => { await pass(6500); await move(60, 20); await leave(); await key(); await nap() ; await pass(300) })
await scene('light nap', ['rouse', 'nest'], async () => { await nap(1000); await tap(19, 20); await pass(1500); await nap() })
await scene('deep nap', ['shake', 'dream'], async () => { await nap(6950); await pass(4000); await tap(19, 20) })
for (const [stage, ms] of [['dozing', 900], ['light', 3600], ['deep', 5900], ['dreaming', 7300]])
  await scene('key while '+stage, ['keyWake', 'napping'], async () => { await nap(ms); await key(); await pass(300); await key() })
const press = (x, y) => at('down', x, y), release = async (x, y) => { await at('up', x, y); await at('tap', x, y) }
await scene('own tail', ['chase', 'groom'], async () => { for (const kind of ['tap', 'doubletap', 'tap']) { await (dog || pony ? at(kind, 32, 30) : rabbit ? at(kind, 26, 29) : pet === 'owl' ? at(kind, 26, 32) : sheep ? at(kind, 32, 21) : duck ? at(kind, 25, 28) : at(kind, 27, 33)); await pass(150) } await pass(dog ? 2200 : duck ? 3250 : 1700) })
await scene('belly', ['belly', 'hug', 'laze', 'upright'], async () => { await press(19, 22); await pass(11500); await release(19, 22) })
const all = 'ponder chase belly hug laze upright stand extend rouse shake nest nod groom dream lean peek trust flinch cheek back tail startle return search pass hesitate spring caught miss brake lift grip brace soft firm keyWake keys pause begin wait noted done triumph lick farewell curious playful nuzzle sniff knead delighted'.split(' ')
assert.deepEqual(all.filter(name => !done.has(name)), grounded ? ['grip'] : []) // none of them ever climbs
assert.deepEqual([l.errors, l.noise], [[], []])
await l.browser.close()
console.log('PASS', pet, done.size, 'actions', JSON.stringify(Object.fromEntries(done)))
