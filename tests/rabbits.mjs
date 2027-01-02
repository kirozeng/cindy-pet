// Every deed of the rabbit, frame by frame, see deeds.mjs. node tests/rabbits.mjs [0-8 ...], after a build.
import { page, watch } from './deeds.mjs'

const rabbit = (rabbitEars, rabbitPattern, rabbitFur, rabbitAccent) => ({ rabbitEars, rabbitPattern, rabbitFur, rabbitAccent })
// One thing in the middle of another: off the ground, up on its hind legs, an ear in its paws, lying down, half asleep.
const cuts = ['idle-wash=2100>startle', 'idle-wash=900>cheek!', 'idle-listen=1100>begin', 'idle-nibble=700>lean', 'idle-nibble=2000>flinch', 'belly=900>startle', 'belly=1700>upright', 'belly=2400>hug', 'startle=220>lift', 'chase=800>cheek', 'miss=300>back',
  'playful!=600>wait', 'knead!=700>flinch', 'extend=1100>tail', 'ponder=4600>keys', 'done=900>begin', 'triumph=700>startle', 'triumph=1400>lift', 'triumph=1900>cheek!',
  'napping:500>startle', 'napping:1400>keyWake', 'napping:2100>keyWake', 'napping:2900>startle', 'napping:5000>lift']
await page.evaluate(deeds => groups.push(['小兔子', deeds.map(deed => [deed, deed])]), [...cuts, ...['sniff', 'ears', 'nibble', 'wash', 'listen'].map(name => 'idle-'+name)])
// The six of the wardrobe, and each kind of ears once more in another pattern.
await watch('rabbit', [
  rabbit('up', 'belly', '#d9b48f', '#fff4e4'), rabbit('half', 'plain', '#fbf3ea', '#ecd3b4'), rabbit('lop', 'dutch', '#8797ab', '#fdf7ee'),
  rabbit('up', 'belly', '#d98545', '#fff4e4'), rabbit('half', 'tips', '#4f3d3c', '#ecd3b4'), rabbit('lop', 'belly', '#f0b4b4', '#fff4e4'),
  rabbit('up', 'dutch', '#4f3d3c', '#fdf7ee'), rabbit('half', 'dutch', '#d98545', '#fff4e4'), rabbit('lop', 'tips', '#b7aea6', '#8a6350'),
], { restless: true })
