import assert from 'node:assert/strict'
import test from 'node:test'
import { coatOf, initial, presets, profile } from '../profile.ts'
import { canReload, createProfileReader, sameAppearance, sameProfile } from '../profileSync.ts'

test('a rename needs no SVG update, but each visual field does', () => {
  assert(sameAppearance(initial, { ...initial }))
  assert(sameAppearance(initial, { ...initial, nickname: '团子' }))
  for (const [key, value] of Object.entries(presets[1])) {
    assert(!sameAppearance(initial, { ...initial, [key]: value }), key)
  }
})

test('a late read cannot block, overwrite or unlock a newer read', async () => {
  for (const oldFirst of [true, false]) {
    const reader = createProfileReader()
    const old = Promise.withResolvers(), fresh = Promise.withResolvers()
    const applied = []
    const apply = value => applied.push(value.nickname)
    const first = reader.refresh(() => old.promise, apply)
    reader.invalidate()
    const second = reader.refresh(() => fresh.promise, apply)
    const finishOld = async () => { old.resolve(initial); await first }
    if (oldFirst) {
      await finishOld()
      let extraReads = 0
      await reader.refresh(async () => { extraReads++; return initial }, apply)
      assert.equal(extraReads, 0)
    }
    fresh.resolve({ ...initial, nickname: '团子' })
    await second
    if (!oldFirst) await finishOld()
    assert.deepEqual(applied, ['团子'])
  }
})

test('editing, hiding or disposing invalidates pending success and failure callbacks', async () => {
  const reader = createProfileReader()
  for (const outcome of ['resolve', 'reject']) {
    const request = Promise.withResolvers()
    const pending = reader.refresh(() => request.promise, assert.fail, assert.fail)
    reader.invalidate()
    request[outcome](initial)
    await pending
  }
})

test('a failed read leaves the next attempt available', async () => {
  const reader = createProfileReader()
  const events = []
  await reader.refresh(async () => { throw Error() }, assert.fail, () => events.push('retry'))
  await reader.refresh(async () => initial, result => events.push(result))
  assert.deepEqual(events, ['retry', initial])
})

test('background sync only runs for clean drafts, preserving pending saves and retries', () => {
  for (const status of ['ready', 'saved']) {
    assert(canReload(status, false))
    assert(!canReload(status, true))
  }
  for (const status of ['saving', 'writeError', 'readError', 'loading']) {
    assert(!canReload(status, false))
    assert(!canReload(status, true))
  }
})

test('the pet and the dog', () => {
  assert.deepEqual(profile({}), initial)
  assert.equal(profile({}).pet, 'cat')
  assert(sameProfile(initial, { ...initial })); for (const [key, value] of [['nickname', 'x'], ['pet', 'dog'], ['dogName', 'x'], ['dogBreed', 'pug'], ['dogCollar', 'bow']]) assert(!sameProfile(initial, { ...initial, [key]: value }), key)
  const odd = profile({ pet: 'bird', dogBreed: 'toString', dogCoat: 'plaid', dogCollar: 1, dogName: ' a\nb ' })
  assert.deepEqual(odd, { ...initial, dogName: 'a b' })
  // A coat the breed does not come in falls back to its usual one.
  assert.equal(coatOf(profile({ dogBreed: 'beagle', dogCoat: 'black' })), 'tricolor'); assert.equal(coatOf(profile({ dogBreed: 'pug', dogCoat: 'black' })), 'black')
})
