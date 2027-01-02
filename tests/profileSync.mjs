import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { dogEars, dogHairs, dogPatterns, dogTails, duckBills, duckEyes, duckHairs, duckKinds, duckPatterns, fishBodies, fishExtras, fishEyes, fishFins, fishPatterns, fishTails, initial, lizardBacks, lizardEyes, lizardHeads, lizardPatterns, lizardTails, owlEars, owlFaces, owlPatterns, ponyHorns, ponyManes, ponyPatterns, ponyTails, rabbitEars, rabbitKinds, rabbitPatterns, presets, profile, sheepHorns, turtleBacks, turtleHeads, turtlePatterns, turtleTails } from '../profile.ts'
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

test('the pet, the dog, the fish, the lizard, the owl, the turtle, the sheep, the duck, the pony and the rabbit', () => {
  assert.deepEqual(profile({}), initial)
  assert.equal(profile({}).pet, 'cat')
  assert(sameProfile(initial, { ...initial })); for (const [key, value] of [['nickname', 'x'], ['pet', 'dog'], ['dogName', 'x'], ['dogEars', 'round'], ['dogTail', 'curl'], ['dogFur', '#000000'], ['dogCollar', 'bow'], ['pet', 'fish'], ['fishName', 'x'], ['fishBody', 'whale'], ['fishFin', 'none'], ['fishEyes', 'lazy'], ['fishColor', '#000000'], ['pet', 'lizard'], ['lizardName', 'x'], ['lizardHead', 'gecko'], ['lizardPupil', '#000000'], ['pet', 'owl'], ['owlName', 'x'], ['owlEars', 'tufts'], ['owlBeak', '#000000'], ['pet', 'turtle'], ['turtleName', 'x'], ['turtleHead', 'horned'], ['turtleRim', '#000000'], ['turtleCollar', 'bow'], ['pet', 'sheep'], ['sheepName', 'x'], ['sheepHorns', 'curled'], ['sheepWool', '#000000'], ['sheepFace', '#000000'], ['sheepCollar', 'bow'], ['pet', 'duck'], ['duckName', 'x'], ['duckHair', 'none'], ['duckBill', 'wide'], ['duckEyes', 'daze'], ['duckPattern', 'cap'], ['duckFeather', '#000000'], ['duckMark', '#000000'], ['duckBeak', '#000000']]) assert(!sameProfile(initial, { ...initial, [key]: value }), key)
  for (const [key, value] of [['pet', 'pony'], ['ponyName', 'x'], ['ponyHorn', 'horn'], ['ponyPattern', 'stripes'], ['ponyTip', '#000000'], ['ponyCollar', 'bow'], ['pet', 'rabbit'], ['rabbitName', 'x'], ['rabbitEars', 'lop'], ['rabbitPattern', 'dutch'], ['rabbitFur', '#000000'], ['rabbitAccent', '#000000'], ['rabbitCollar', 'bow']]) assert(!sameProfile(initial, { ...initial, [key]: value }), key)
  const odd = profile({ rabbitEars: 'hanging', rabbitPattern: 7, rabbitFur: 'white', rabbitAccent: '#12', rabbitCollar: 'lead', rabbitName: ' o\tp ', ponyHorn: 'two', ponyMane: 7, ponyTail: 'toString', ponyPattern: 'plaid', ponyCoat: 'brown', ponyHair: null, ponyTip: '#12', ponyCollar: 'lead', ponyName: ' m\rn ', pet: 'bird', dogEars: 'toString', dogTail: 'brush', dogHair: 'fringe', dogPattern: 'plaid', dogFur: 'red', dogAccent: 7, dogCollar: 1, dogName: ' a\nb ', fishBody: 'shark', fishEyes: 'three', fishTail: 7, fishFin: 'toString', fishExtra: 'legs', fishPattern: 'plaid', fishColor: 'blue', fishAccent: null, fishTrim: '#12', fishName: ' c\td ', lizardHead: 'iguana', lizardSkin: 'green', lizardName: ' e\nf ', owlEars: 'round', owlFace: 'heart', owlPattern: 7, owlFeather: 'brown', owlIris: '#12', owlName: ' g\th ', turtleHead: 'square', turtleBack: 'toString', turtleTail: 3, turtlePattern: 'plaid', turtleShell: 'brown', turtleRim: null, turtleCollar: 'rope', turtleName: ' g\th ', sheepHorns: 'antlers', sheepWool: 'white', sheepFace: 3, sheepCollar: 'lead', sheepName: ' i\rj ', duckHair: 'mohawk', duckBill: 3, duckEyes: null, duckPattern: 'toString', duckFeather: 'yellow', duckMark: '#12', duckBeak: {}, duckName: ' k\nl ' })
  assert.deepEqual(odd, { ...initial, dogName: 'a b', fishName: 'c d', lizardName: 'e f', owlName: 'g h', turtleName: 'g h', sheepName: 'i j', duckName: 'k l', ponyName: 'm n', rabbitName: 'o p' })
  const { dogEars: ears, dogTail: tail, dogHair: hair, dogPattern: pattern, ...rest } = JSON.parse(readFileSync(new URL('../ghost.json', import.meta.url))).tools[0].parameters.properties.patch.properties
  assert.deepEqual([ears.enum, tail.enum, hair.enum, pattern.enum], [dogEars, dogTails, dogHairs, dogPatterns])
  assert.deepEqual(['fishBody', 'fishEyes', 'fishTail', 'fishFin', 'fishExtra', 'fishPattern'].map(key => rest[key].enum), [fishBodies, fishEyes, fishTails, fishFins, fishExtras, fishPatterns])
  assert.deepEqual(['lizardHead', 'lizardEyes', 'lizardBack', 'lizardTail', 'lizardPattern'].map(key => rest[key].enum), [lizardHeads, lizardEyes, lizardBacks, lizardTails, lizardPatterns])
  assert.deepEqual(['owlEars', 'owlFace', 'owlPattern'].map(key => rest[key].enum), [owlEars, owlFaces, owlPatterns])
  assert.deepEqual(['turtleHead', 'turtleBack', 'turtleTail', 'turtlePattern'].map(key => rest[key].enum), [turtleHeads, turtleBacks, turtleTails, turtlePatterns])
  assert.deepEqual(rest.sheepHorns.enum, sheepHorns)
  assert.deepEqual(['duckHair', 'duckBill', 'duckEyes', 'duckPattern'].map(key => rest[key].enum), [duckHairs, duckBills, duckEyes, duckPatterns])
  for (const kind of Object.values(duckKinds)) { const worn = profile({ pet: 'duck', ...kind }); for (const key of Object.keys(kind)) assert.equal(worn[key], kind[key]) }
  assert.deepEqual(['ponyHorn', 'ponyMane', 'ponyTail', 'ponyPattern'].map(key => rest[key].enum), [ponyHorns, ponyManes, ponyTails, ponyPatterns])
  assert.deepEqual(['rabbitEars', 'rabbitPattern'].map(key => rest[key].enum), [rabbitEars, rabbitPatterns])
  for (const kind of Object.values(rabbitKinds)) { const worn = profile({ pet: 'rabbit', ...kind }); for (const key of Object.keys(kind)) assert.equal(worn[key], kind[key]) }
  const own = fields => Object.keys(fields).filter(key => /^(fish|lizard|owl|turtle|sheep|duck|pony|rabbit)/.test(key)).sort()
  assert.deepEqual(own(rest), own(initial))
})
