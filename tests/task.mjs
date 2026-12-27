// The bookkeeping behind an ending, without a cat.
import test from 'node:test'
import assert from 'node:assert/strict'
import { BRIEF_MS, LONG_MS, activityOf, createTask } from '../task.ts'
import { patience } from '../cat3d/stances.ts'
const run = (steps, whole = true) => { const task = createTask(); let t = 0; for (const [state, ms] of steps) { task.change(state, t, whole); t += ms } return task.change('idle', t) === 'end' ? task.settle() : null }
test('by the time worked', () => {
  assert.equal(run([['running', BRIEF_MS-1]]), 'noted'); assert.equal(run([['running', BRIEF_MS]]), 'done')
  assert.equal(run([['running', LONG_MS-1]]), 'done'); assert.equal(run([['running', LONG_MS]]), 'triumph')
  assert.equal(run([['running', LONG_MS/2], ['waiting', 9*LONG_MS], ['running', LONG_MS/2-1]]), 'done')
  assert.equal(run([['running', LONG_MS/2], ['waiting', 1], ['running', LONG_MS/2]]), 'triumph')
})
test('no end without work right before it', () => {
  assert.equal(run([['running', LONG_MS], ['waiting', 1]]), null); assert.equal(run([['running', LONG_MS], ['failed', 1]]), null); assert.equal(run([['waiting', 5]]), null)
  assert.equal(run([['running', LONG_MS], ['failed', 1], ['running', 5]]), 'noted', 'a new job after a failure')
})
test('an unknown length is never called short', () => assert.equal(run([['running', 5]], false), 'done'))
test('unknown words are idle', () => assert.equal(activityOf('sleeping'), 'idle'))
test('asks again, but ever more rarely', () => {
  for (let i = 0; i < 200; i++) for (let n = 0; n < 12; n++) { const ms = patience('waiting', n); assert(ms >= 28_000*Math.min(6, 1.5**n)-1 && ms <= 240_000*1.4) }
  assert.notEqual(patience('waiting', 3), patience('waiting', 3))
})
