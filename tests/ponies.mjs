// Every deed of the pony, frame by frame, see deeds.mjs. node tests/ponies.mjs [0-8 ...], after a build.
import { page, watch } from './deeds.mjs'

const pony = (ponyHorn, ponyMane, ponyTail, ponyPattern, ponyCoat, ponyHair) => ({ ponyHorn, ponyMane, ponyTail, ponyPattern, ponyCoat, ponyHair })
// One thing in the middle of another: reared up, off the ground, lying down, head to the ground, half asleep.
const cuts = ['idle-toss=700>startle', 'idle-graze=1200>startle', 'idle-graze=900>cheek!', 'idle-fly=500>lean', 'idle-snort=400>begin', 'belly=900>startle', 'belly=1700>upright', 'belly=2400>hug', 'startle=220>lift', 'chase=800>cheek', 'miss=300>back',
  'playful!=600>wait', 'knead!=700>flinch', 'extend=1100>tail', 'ponder=4600>keys', 'done=900>begin', 'triumph=700>startle', 'triumph=1400>lift', 'triumph=1900>cheek!',
  'napping:500>startle', 'napping:1400>keyWake', 'napping:2100>keyWake', 'napping:2900>startle', 'napping:5000>lift']
await page.evaluate(deeds => groups.push(['小马', deeds.map(deed => [deed, deed])]), [...cuts, ...['ears', 'fly', 'snort', 'graze', 'toss'].map(name => 'idle-'+name)])
// The pony, the unicorn and the zebra, and six that mix their parts: each mane with and without a horn, each of them with either tail.
await watch('pony', [
  pony('none', 'long', 'straight', 'plain', '#c9813f', '#f2b35e'), pony('horn', 'long', 'curly', 'plain', '#fbf4f1', '#f49ac2'), pony('none', 'short', 'straight', 'stripes', '#fbf4f1', '#37323b'),
  pony('none', 'curly', 'curly', 'spots', '#a9aeb9', '#f7f3ee'), pony('horn', 'curly', 'straight', 'star', '#3b3842', '#8d8797'), pony('horn', 'short', 'curly', 'socks', '#9a5b3c', '#3f2a2b'),
  pony('none', 'long', 'curly', 'socks', '#9a5b3c', '#3f2a2b'), pony('horn', 'long', 'straight', 'spots', '#4a4672', '#7fc6ee'), pony('none', 'curly', 'straight', 'star', '#f9d9d3', '#ffb18a'),
], { restless: true })
