// Every deed of the duck, frame by frame, see deeds.mjs. node tests/ducks.mjs [0-5 ...], after a build.
import { duckBills, duckEyes, duckFeathers, duckHairs, duckMarks, duckPatterns } from '../profile.ts'
import { page, watch } from './deeds.mjs'

// Each bill with everything that may stand on its head. Eyes and patterns go along in turn.
const looks = duckBills.flatMap((duckBill, j) => duckHairs.map((duckHair, i) => ({ duckBill, duckHair, duckEyes: duckEyes[(i+j*3)%4], duckPattern: duckPatterns[(i+j*2)%4], duckFeather: duckFeathers[i+j*3], duckMark: duckMarks[(i+j*3+2)%7] })))
// One thing in the middle of another: wings up, head turned, feet off the ground, half asleep.
const cuts = ['idle-preen=1300>back', 'idle-preen=2100>startle', 'idle-sip=900>cheek!', 'idle-stretch=1100>tail', 'idle-oneLeg=1500>lean', 'idle-tailShow=800>begin', 'idle-shakeOff=620>nuzzle!', 'idle-waddle=1500>startle', 'idle-daze=1800>sniff!',
  'idle-flutter=420>wait', 'idle-whirl=560>begin', 'idle-hurray=700>flinch', 'chase=800>cheek', 'chase=1500>startle', 'belly=900>startle', 'belly=1700>upright', 'ponder=4600>keys', 'miss=300>back', 'startle=220>lift', 'done=900>begin',
  'napping:500>startle', 'napping:1400>keyWake', 'napping:2100>keyWake', 'napping:2400>begin', 'napping:2900>startle', 'napping:5000>lift']
const own = ['waddle', 'daze', 'shakeOff', 'preen', 'sip', 'stretch', 'oneLeg', 'tailShow', 'lookout', 'parade', 'flutter', 'whirl', 'hurray', 'dance', 'splash', 'song'].map(name => 'idle-'+name)
await page.evaluate(deeds => groups.push(['小鸭', deeds.map(deed => [deed, deed])]), [...cuts, ...own])
await watch('duck', looks, { restless: true, pop: 700 }) // shaking itself it turns back within a single frame, which changes up to 650
