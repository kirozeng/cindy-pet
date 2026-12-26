import assert from 'node:assert/strict'
import test from 'node:test'
import { party } from '../cat3d/party.ts'

const { random } = Math
/** `n` parties with the same luck every time. */
function parties(n, seed, draw = party) {
  Math.random = () => { seed = seed+0x6D2B79F5|0; let t = Math.imul(seed^seed>>>15, 1|seed); t = t+Math.imul(t^t>>>7, 61|t)^t; return ((t^t>>>14)>>>0)/4294967296 }
  try { return Array.from({ length: n }, () => draw()) } finally { Math.random = random }
}
const many = parties(4000, 1), timed = ['head','back','ear','otherEar','paw','otherPaw','pads','otherPads','tail','curl','raise','face','near','far','pose','turn','lead']

test('no idea comes back within two parties, and all of them come', () => {
  many.forEach(({ name }, i) => { assert.notEqual(name, many[i-1]?.name); assert.notEqual(name, many[i-2]?.name) })
  const seen = Map.groupBy(many, p => p.name)
  assert.equal(seen.size, 8)
  for (const [name, { length }] of seen) assert(length > 300 && length < 700, name+' '+length)
})
test('the same idea never looks the same twice', () => {
  for (const [name, all] of Map.groupBy(many, p => p.name)) {
    assert.equal(new Set(all.map(p => JSON.stringify([p.side, p.clip]))).size, all.length, name)
    assert.deepEqual(new Set(all.map(p => p.side)), new Set([1, -1]), name)
    const ms = all.map(p => p.clip.ms); assert(Math.max(...ms)-Math.min(...ms) > 300, name)
  }
})
test('all of them are short, in order and over in time', () => {
  for (const { name, clip } of many) {
    assert(clip.ms > 850 && clip.ms < 2350, `${name} lasts ${clip.ms} ms`)
    for (const key of timed) (clip[key] ?? []).forEach((beat, i, beats) => {
      assert(beat.every(v => v === null || typeof v !== 'number' || Number.isFinite(v)), `${name} ${key}`)
      assert(beat[0] >= (beats[i-1]?.[0] ?? 0) && beat[0] <= clip.ms, `${name} ${key} at ${beat[0]} of ${clip.ms}`)
    })
    for (const key of ['head','back','tail','curl','raise']) if (clip[key]) assert(clip[key].at(-1).slice(1).every((v, i) => !v || key === 'back' && i > 2 && v === 1), `${name} leaves its ${key} behind`)
    assert.equal(clip.pose?.at(-1)[1] ?? 'sit', 'sit', name)
    for (const [at, ms] of clip.hop ?? []) assert(at+ms < clip.ms, name)
  }
})
test('ordinary and long tasks are marked differently', () => {
  Math.random = random
  const names = size => new Set(Array.from({ length: 400 }, () => party(size).name)), small = names('small'), big = names('big')
  assert.deepEqual([...small].sort(), ['bounce', 'patter', 'proud', 'wiggle', 'wink']); assert.deepEqual([...big].sort(), ['bounce', 'cheer', 'hop', 'twirl'])
  let last = ''; for (let i = 0; i < 200; i++) { const { name } = party('big'); assert.notEqual(name, last); last = name }
})
test('the same luck gives the same party', async () => {
  // A module of its own each time: the last two parties are remembered.
  const [one, two] = await Promise.all([1, 2].map(async i => parties(30, 7, (await import('../cat3d/party.ts?'+i)).party)))
  assert.deepEqual(one, two)
})
