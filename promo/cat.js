// The film of the cat.
const [black, orange, white, cow, calico] = data.presets.map(c => ({ ...c, nickname: '' }))
const day = new World(210, 'light', [[black, 61]], 8), night = new World(210, 'dark', [[black, 61]], 8)
const line = new World(288, 'light', [black, orange, white, cow, calico].map((c, i) => [c, 4 + i * 48]), 8)
const pet = day.pets[0], worlds = { day, night, line }

const shots = {
  day: [[0, 105, -8, 7.6], [2.8, 105, -8, 8], [3.6, 105, -20, 5.8], [6.3, 105, -20, 5.8], [7.0, 105, -14, 8.2], [9.6, 105, -14, 8.4], [10.4, 105, -40, 4.4], [15.6, 105, -40, 4.4], [16.3, 105, 2, 4.75], [30.8, 105, 2, 4.75], [30.9, 105, 0, 4.75]],
  night: [[21.2, 105, -14, 6.8], [24.8, 105, -10, 8.2]],
  line: [[24.8, 48, -10, 7.8], [25.35, 48, -10, 7.8], [25.6, 96, -10, 7.8], [25.95, 96, -10, 7.8], [26.2, 144, -10, 7.8], [26.55, 144, -10, 7.8], [26.8, 192, -10, 7.8], [27.15, 192, -10, 7.8], [27.8, 144, 0, 3.55], [30.8, 144, 0, 3.55]],
}
const cuts = [[0, 'day', '#f4e9d6', 6], [6.4, 'day', '#f7c9b8', 3], [9.7, 'day', '#bfe0d6', 5], [15.6, 'day', '#cfdcf6', 5], [21.2, 'night', '#191b26', 3], [24.8, 'line', '#f6c453', 5], [30.8, 'day', '#f4e9d6', 3]]
// the pointer in box coordinates
const pointer = [
  [0.6, 245, 60], [1.7, 173, -30], [2.4, 163, -34], [3.3, 185, -58], [4.0, 105, -92], [4.7, 21, -54], [5.3, 45, 22], [5.9, 155, 20], [6.5, 150, -24],
  [6.85, 122, -23], [7.5, 88, -23], [8.1, 112, -23], [8.7, 92, -23], [9.4, 110, -23], [10.5, 106, -26], [10.8, 106, -26],
]
const drags = [ // down, up, path of the hand, luck of the wall grab
  [10.75, 12.95, [[10.8, 106, -26], [11.3, 100, -104], [11.75, 160, -112], [12.2, 40, -108], [12.6, 130, -112], [12.95, 60, -98]], .999],
  [13.95, 14.6, [[13.95, 58, -26], [14.35, 110, -120], [14.6, 146, -138]], .001],
]
const hand = [...pointer, ...drags[0][2].slice(1), [13.35, 96, -84], [13.75, 58, -26], [13.95, 58, -26], ...drags[1][2].slice(1), [15.0, 176, -150], [15.5, 280, -120]]
const linehand = [[27.4, 330, 50], [28.0, 286, 12], [28.9, 6, 14], [29.8, 282, 10], [30.4, 144, 24], [30.7, 144, 24]]

at(.62, () => day.send({ kind: 'enter', ...local(pet) }))
for (const [down, up, , luck] of drags) carry(pet, down, up, luck)
at(16.15, () => day.send({ kind: 'leave' }))
const typeAt = 16.2, step = 1.55 / copy.prompt.length, sent = 18.3, done = 20.1
at(typeAt - .2, () => day.text('', true))
type(day, typeAt, copy.prompt, step)
at(sent, () => { mark('sent'); day.text(null); day.el.querySelector('.box').classList.add('running'); day.send({ kind: 'activity', state: 'running' }); day.send({ kind: 'status', status: { state: 'waiting', x: 30, y: -58 } }) })
at(done, () => { mark('done'); day.el.querySelector('.box').classList.remove('running'); day.el.querySelector('.status').classList.add('done'); day.send({ kind: 'status' }); day.send({ kind: 'activity', state: 'idle' }) })
at(27.45, () => line.pets.forEach(p => send(p, { kind: 'enter', ...local(p) })))
at(30.7, () => line.send({ kind: 'leave' }))
at(30.8, () => { day.el.querySelector('.status').style.display = 'none'; day.text('', true) })
for (let n = 1; n <= 9; n++) at(31 + n * .085, () => { mark('key'); day.text('Cindy Pet'.slice(0, n), true) })
for (const t of [32.1, 32.3]) at(t, () => day.send({ kind: t === 32.1 ? 'tap' : 'doubletap', x: 40, y: 38 }))
// The others wait for their scene: twelve quiet seconds and a cat falls asleep.
const stir = w => { w.send({ kind: 'enter', x: 60, y: 30 }); w.send({ kind: 'leave' }) }
at(9.9, () => { stir(night); stir(line) }); at(17, () => stir(line)); at(23.6, () => stir(line))
roll({
  cuts, shots, worlds, end: 34.4, duration: 34.6, blink: 31.9,
  hand: (name, t) => name === 'line' ? linehand : name === 'day' && t < 15.6 ? hand : null,
  each(t) {
    const s = day.el.querySelector('.status')
    s.style.opacity = ease((t - sent) / .25) * (1 - ease((t - 21) / .2)); s.lastChild.textContent = t < done ? copy.working : copy.done
    s.firstChild.style.transform = t < done ? `rotate(${(t - sent) * 420}deg)` : ''
  },
})
