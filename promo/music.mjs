// node promo/music.mjs zh|en   Scores the picture that render.mjs left in dist/promo.
// Every sound is synthesised here, so the film carries no samples and no licences.
import { readFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
const out = resolve(import.meta.dirname, '../dist/promo'), lang = process.argv[2] ?? 'en'
const { bar, seconds, marks } = JSON.parse(await readFile(resolve(out, `marks-${lang}.json`), 'utf8'))

// ————— The tune: one entry per bar of two beats, four swung quavers each —————
const chords = { // bass on one, bass on two, the strum
  F6: ['F2', 'C3', 'A3 C4 D4 F4'], Dm7: ['D3', 'A2', 'A3 C4 D4 F4'], Gm7: ['G2', 'D3', 'Bb3 D4 F4'], C7: ['C3', 'G2', 'Bb3 C4 E4'],
  D7: ['D3', 'A2', 'A3 C4 F#4'], Bb: ['Bb2', 'F2', 'A3 D4 F4'], Am7: ['A2', 'E3', 'G3 C4 E4'], 'F/A': ['A2', 'A2', 'A3 C4 F4'],
  Bo: ['B2', 'B2', 'Ab3 D4 F4'], G7: ['G2', 'D3', 'B3 D4 F4'], Bbm6: ['Bb2', 'F2', 'G3 Db4 F4'],
}
const tune = [
  // hello, and the pointer
  ['bare', 'F6', 'F4 A4 C5 D5'], ['bare', 'Dm7', 'C5 . A4 .'], ['bare', 'Gm7', 'Bb4 D5 F5 D5'], ['full', 'C7', 'E5 . C5 .'], ['full', 'F6 D7', 'A4 C5 D5 F#4'], ['full', 'Gm7 C7', 'G4 Bb4 D5 E5'],
  // stroking
  ['soft', 'Bb', 'F5 . D5 .'], ['soft', 'Am7 D7', 'E5 C5 D5 .'], ['soft', 'Gm7 C7', 'D5 Bb4 C5 E5'],
  // up it goes, and down
  ['full', 'F6', 'F5 . C5 .'], ['bare', 'F/A Bb', 'A5 . Bb5 .'], ['bare', 'Bo C7', 'B5 . C6 .'], ['full', 'F6', 'C6 . A5 F5'], ['full', 'Gm7 C7', 'D5 F5 E5 G5'],
  // typing, waiting, done
  ['soft', 'Dm7', 'F5 . . E5'], ['soft', 'G7', 'D5 . B4 .'], ['full', 'Gm7', 'Bb4 D5 F5 .'], ['full', 'C7', 'E5 . G5 .'], ['bare', 'F6', 'F5 . . .'],
  // asleep
  ['night', 'Bb', 'A5 . F5 .'], ['night', 'Bbm6', 'G5 . F5 .'], ['night', 'C7', 'C5 . E5 G5'],
  // one cat a beat, then all of them
  ['full', 'F6', 'F5 . A5 .'], ['full', 'D7', 'C6 . D6 .'], ['full', 'Gm7', 'Bb5 A5 G5 D5'], ['full', 'C7', 'E5 G5 F5 E5'], ['full', 'F6 C7', 'F5 C5 D5 E5'],
  // the name
  ['soft', 'Bb C7', 'D5 F5 E5 G5'], ['bare', 'F6', 'F5 . C5 D5'], ['end', 'F6', 'F5 . . .'],
]

// ————— Instruments —————
const RATE = 48000, length = Math.round(seconds * RATE), dry = [0, 1].map(() => new Float32Array(length)), wet = new Float32Array(length)
let seed = 11; const noise = () => (seed = seed * 16807 % 2147483647) / 1073741823.5 - 1
const steps = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const hertz = n => 440 * 2 ** ((steps[n[0]] + (n[1] === '#') - (n[1] === 'b') + 12 * n.at(-1) - 57) / 12)
const sound = (time, fn) => Float32Array.from({ length: Math.round(time * RATE) }, (_, i) => fn(i / RATE) * Math.min(1, i / 60) * Math.min(1, (time * RATE - i) / 480))
const partials = (f, list, time) => sound(time, t => list.reduce((sum, [ratio, level, decay]) => sum + level * Math.exp(-t / decay) * Math.sin(2 * Math.PI * f * ratio * t), 0))
const kalimba = f => { const d = .42 * (523 / f) ** .5; return partials(f, [[1, 1, d], [2, .16, d * .6], [3.93, .13, .09], [6.3, .07, .035]], 1.6) }
const musicbox = f => partials(f, [[1, 1, .9], [2, .3, .5], [3, .12, .3], [5.4, .1, .08]], 2.6)
const bass = f => partials(f, [[1, 1, .3], [2, .5, .22], [3, .22, .14], [4, .1, .08]], .8)
const glide = (from, to, time) => { let phase = 0; return sound(time, t => { phase += 2 * Math.PI * from * (to / from) ** (t / time) / RATE; return Math.sin(phase) * Math.sin(Math.PI * t / time) }) }
const kick = () => { let phase = 0; return sound(.22, t => { phase += 2 * Math.PI * (52 + 80 * Math.exp(-t / .025)) / RATE; return Math.sin(phase) * Math.exp(-t / .07) }) }
const hiss = (decay, dark) => { let low = 0; return sound(decay * 6, t => { const n = noise(); low += (n - low) * dark; return (n - low) * Math.exp(-t / decay) }) }
const block = f => partials(f, [[1, 1, .022], [2.6, .4, .01]], .12)
// A plucked nylon string: a burst of soft noise going round a delay line.
function string(f) {
  const size = RATE / f - .5, line = new Float32Array(Math.ceil(size) + 1), whole = Math.floor(size), part = size - whole
  let soft = 0; for (let i = 0; i < line.length; i++) line[i] = soft += (noise() - soft) * .35
  let at = 0, last = 0; const read = n => line[(at - n + 2 * line.length) % line.length]
  return sound(.9, () => { const value = read(whole) * (1 - part) + read(whole + 1) * part, next = (value + last) * .4975; last = value; line[at] = next; at = (at + 1) % line.length; return value })
}
function play(time, samples, level, pan = 0, room = .2) {
  const from = Math.round(time * RATE), left = level * Math.cos((pan + 1) * Math.PI / 4), right = level * Math.sin((pan + 1) * Math.PI / 4)
  for (let i = Math.max(0, -from); i < samples.length && from + i < length; i++) { dry[0][from + i] += samples[i] * left; dry[1][from + i] += samples[i] * right; wet[from + i] += samples[i] * level * room }
}

// ————— The band —————
const beat = bar / 2, quaver = n => (Math.floor(n / 2) + (n % 2 ? .6 : 0)) * beat
const strum = (time, notes, level) => notes.split(' ').forEach((n, i) => play(time + i * .013, string(hertz(n)), level, .3, .25))
tune.forEach(([feel, harmony, melody], n) => {
  const start = n * bar, [first, second = first] = harmony.split(' ').map(name => chords[name]), night = feel === 'night', end = feel === 'end'
  melody.split(' ').forEach((name, i) => {
    if (name === '.') return
    const time = start + quaver(i), level = i % 2 ? .24 : .3
    play(time, (night ? musicbox : kalimba)(hertz(name)), night ? .14 : level, -.15, night ? .6 : .3)
    if (feel === 'full' && i % 2 === 0) play(time, musicbox(hertz(name) * 2), .035, -.4, .6)
  })
  if (night) { play(start, bass(hertz(first[0])), .12); first[2].split(' ').forEach((name, i) => play(start + quaver(i + 1), musicbox(hertz(name)), .045, .35, .6)); return }
  play(start, bass(hertz(first[0])), .36, 0, .05)
  if (end) { strum(start, first[2], .3); ['A5', 'C6', 'F6'].forEach((name, i) => play(start + .07 * (i + 1), musicbox(hertz(name)), .12, -.3 + i * .3, .7)); play(start, kick(), .4, 0, .1); return }
  play(start + beat, bass(hertz(second === first ? first[1] : second[0])), .3, 0, .05)
  strum(start + quaver(1), first[2], feel === 'full' ? .2 : .13); strum(start + quaver(3), second[2], feel === 'full' ? .22 : .15)
  if (feel === 'bare') return
  for (let i = 0; i < 4; i++) play(start + quaver(i), hiss(i % 2 ? .022 : .012, .5), i % 2 ? .12 : .07, .45, .1)
  if (feel === 'full') { play(start, kick(), .42, 0, .05); play(start + beat, hiss(.028, .25), .2, -.25, .35) }
})

// ————— What happens on screen —————
const effects = {
  lift: t => play(t, glide(330, 880, .2), .16, 0, .3),
  drop: t => play(t, glide(880, 300, .26), .13, 0, .3),
  // reported once the legs have taken it up, a little after the paws touch
  land: t => { play(t - .14, kick(), .5, 0, .15); play(t - .14, block(420), .16, 0, .2) },
  key: t => play(t, block(1250 + 260 * noise()), .1, .2, .12),
  sent: t => play(t, glide(520, 1040, .12), .12, .3, .3),
  done: t => ['C6', 'F6'].forEach((n, i) => play(t + i * .1, musicbox(hertz(n)), .16, .2, .6)),
}
for (const [name, time] of marks) effects[name](time)

// ————— The room, the level, the file —————
const room = [[1557, 1617, 1491, 1422], [1580, 1640, 1514, 1445]].map(sizes => {
  const sum = new Float32Array(length)
  for (const size of sizes) { const line = new Float32Array(size); let low = 0; for (let i = 0; i < length; i++) { const value = line[i % size]; low += (value - low) * .6; line[i % size] = wet[i] + low * .8; sum[i] += value / 10 } }
  for (const size of [556, 225]) { const line = new Float32Array(size); for (let i = 0; i < length; i++) { const held = line[i % size], value = held - sum[i] * .5; line[i % size] = sum[i] + held * .5; sum[i] = value } }
  return sum
})
const pcm = Buffer.alloc(length * 8), drift = [0, 0]
for (let i = 0; i < length; i++) for (const side of [0, 1]) {
  const value = dry[side][i] + room[side][i]; drift[side] += (value - drift[side]) * .004
  pcm.writeFloatLE(.84 * Math.tanh((value - drift[side]) * 1.15) * Math.min(1, (length - i) / (RATE * .6)), i * 8 + side * 4)
}
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', resolve(out, `picture-${lang}.mp4`), '-f', 'f32le', '-ar', String(RATE), '-ac', '2', '-i', '-',
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', resolve(out, `cindy-pet-${lang}.mp4`)], { input: pcm })
