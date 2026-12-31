// The shipped chat page with a fish: it comes in for the cat, naps, works, is poked and carried, and makes room again.
import assert from 'node:assert/strict'
import { lab } from './cat3dLab.mjs'
import { initial } from '../profile.ts'
import { species, wornBy } from '../cat3d/fish.ts'

const l = await lab([{ profile: { ...initial } }], { columns: 1, live: true, clock: true }), { pass, page, send, inside } = l
const wear = async profile => { await page.evaluate(p => { window.cells_[0].profile = p }, { ...initial, ...profile }); await pass(5200); await page.waitForTimeout(60); await pass(100) } // it asks every five seconds
const has = name => inside(0, name => document.querySelector('.winter-mascot').hasAttribute('data-'+name), name)
const state = () => inside(0, () => ({ canvas: document.querySelectorAll('canvas.cat3d').length, lost: document.querySelector('canvas.cat3d').getContext('webgl2').isContextLost(), absent: !!document.querySelector('[data-absent]'), fish: !!window.drawn.uGaze, fur: [...window.drawn.uPal.slice(0, 3)].map(c => Math.round(c*255).toString(16).padStart(2, '0')).join('') }))
async function there(fish, fur, why) {
  // What the last one handed to the graphics card is forgotten, then this one is made to paint.
  await inside(0, () => { delete window.drawn.uGaze }); await at('pointer', 19+(way = -way), 20); await pass(400)
  assert.deepEqual(await state(), { canvas: 1, lost: false, absent: false, fish, fur }, why)
}
let way = 6
const at = (kind, x, y, more) => send(0, { kind, x: x+25, y: y+23, ...more })

await there(false, initial.fur.slice(1), 'the cat first')
for (const [name, outfit] of Object.entries(species)) { await wear({ pet: 'fish', ...wornBy(outfit) }); await there(true, outfit.color.slice(1), name) }
await wear({ pet: 'dog' }); await there(false, initial.dogFur.slice(1), 'the dog')

// While it works: the task goes on through a change of pets, and it still celebrates the end.
await send(0, { kind: 'activity', state: 'running' }); await pass(1500)
await wear({ pet: 'fish', ...wornBy(species.whale) }); await there(true, '4d6bfe', 'at work')
assert.equal(await inside(0, () => document.querySelector('.winter-mascot').dataset.task), 'running')
await pass(20000); await send(0, { kind: 'activity', state: 'idle' }); await pass(300)
const doing = () => inside(0, () => document.querySelector('.winter-mascot').dataset.reaction ?? '')
assert(['done', 'triumph'].includes(await doing()), 'nothing to celebrate'); await pass(8000); assert(!['done', 'triumph'].includes(await doing()))

// Poked and petted: it answers, and is itself again.
await at('pointer', 19, 20); await pass(300); await at('down', 19, 20); await at('up', 19, 20); await at('tap', 19, 20); await pass(420) // after it is clear that no second one follows
assert(await has('reaction') || await has('greeting') || await has('affection'), 'no answer to a tap'); await pass(6000)
// Carried and dropped it lands where it was let go.
await at('down', 19, 20); await at('dragstart', 19, 20, { left: 100, lift: 0 })
for (let i = 1; i <= 10; i++) { await at('drag', 19, 20, { left: 100+i*4, lift: i*9 }); await pass(16) }
await pass(400); assert(await has('held')); await at('up', 19, 20, { left: 140, lift: 90 }); await pass(2600)
assert(!await has('held') && !await has('falling')); assert.equal(await page.evaluate(() => window.state[0].left), 140); assert.equal(Math.abs(await page.evaluate(() => window.state[0].lift)), 0)

// It falls asleep, and one that comes in finds the nap going on.
await at('leave', 0, 0); await pass(28000)
assert(await has('napping'), 'never sleeps')
await wear({ pet: 'fish', ...wornBy(species.koi) }); assert(await has('napping')); assert.equal((await state()).fur, 'fbf4e8')
await at('pointer', 19, 20); await at('down', 19, 20); await at('up', 19, 20); await at('tap', 19, 20); await pass(3000); assert(!await has('napping'), 'never wakes')

// Hidden it paints nothing. Whoever is worn by then comes back.
const show = visible => page.evaluate(v => window.frames_[0].contentWindow.postMessage({ jsonrpc: '2.0', method: 'ui/notifications/host-context-changed', params: { cindy: { window: { visible: v } } } }, '*'), visible)
await show(false); await pass(100); const n = await inside(0, () => window.draws); await pass(4000); assert.equal(await inside(0, () => window.draws), n)
await page.evaluate(p => { window.cells_[0].profile = p }, { ...initial }); await show(true); await pass(300); await page.evaluate(() => window.layout(0)); await there(false, initial.fur.slice(1), 'back to the cat')
assert.deepEqual([l.errors, l.noise], [[], []]); await l.browser.close()

// Without WebGL there is none of them, and the place goes back to the chat only once.
const blind = await lab([{ profile: { ...initial, pet: 'fish' } }], { columns: 1, live: true, clock: true, webgl: false })
await blind.pass(6000); assert.equal(await blind.inside(0, () => document.querySelectorAll('canvas.cat3d').length), 0)
assert.equal((await blind.page.evaluate(() => window.shown[0])).includes(true), false); assert.equal((await blind.page.evaluate(() => window.shown[0])).at(-1), false)
await blind.browser.close()
console.log('PASS fish in the chat')
