// The film of the dog. It begins like the one of the cat. Cuts are given in bars, so the scenes run at their own speed.
const bars = n => n * BAR
const cat = { ...data.presets[0], nickname: '' }
const dog = (dogEars, dogTail, dogPattern, dogFur, dogAccent, dogHair = 'none', dogCollar = 'none') => ({ pet: 'dog', dogName: '', dogEars, dogTail, dogPattern, dogFur, dogAccent, dogHair, dogCollar })
const hero = dog('hanging', 'short', 'patch', '#f0c078', '#a9592f')
const kinds = [hero, dog('small', 'curl', 'mask', '#dc8a48', '#dc8a48', 'none', 'scarf'), dog('woolly', 'pompon', 'solid', '#f9eee0', '#d9995a', 'curls', 'bow'),
  dog('tall', 'plume', 'patches', '#fdf4e6', '#5d6675', 'tuft'), dog('long', 'thin', 'spots', '#f9eee0', '#2f2a30', 'none', 'bell'), dog('button', 'plume', 'saddle', '#2f2a30', '#d9995a', 'tuft', 'scarf')]
const later = { awake: false }
const duo = new World(250, 'light', [[cat, 56], [hero, 112]], 8, { high: 260, awake: false }), day = new World(210, 'light', [[hero, 61]], 8, later), spin = new World(210, 'light', [[hero, 61]], 8, later)
const task = new World(210, 'light', [[hero, 113]], 8, later), party = new World(210, 'light', [[hero, 113]], 8, later)
const night = new World(230, 'dark', [[cat, 38], [hero, 100]], 8, later)
const looks = new World(210, 'light', kinds.map(kind => [kind, 61]), 8, later), line = new World(288, 'light', kinds.slice(1).map((kind, i) => [kind, 4 + i * 48]), 8, later)
const end = new World(250, 'light', [[cat, 42], [hero, 120]], 8, later)
const worlds = { duo, day, spin, task, party, night, looks, line, end }

const cuts = [['duo', '#f4e9d6', 7], ['day', '#f7c9b8', 6], ['spin', '#d9d2f2', 3], ['day', '#bfe0d6', 4], ['task', '#cfdcf6', 5], ['task', '#c6cad6', 3], ['party', '#f7c9b8', 3], ['night', '#191b26', 3], ['looks', '#f6c453', 3], ['line', '#f6c453', 3], ['end', '#f4e9d6', 4]]
let sum = 0; for (const cut of cuts) { cut.unshift(bars(sum)); sum += cut[3] }
const [, petting, chasing, lifting, asking, sorry, cheering, dozing, dressing, lining, ending] = cuts.map(c => c[0])
const thud = bars(3)
const shots = {
  duo: [[0, 100, -8, 7.6], [1.9, 100, -8, 7.9], [2.7, 126, -34, 5.4], [thud, 126, -34, 5.4], [thud + .05, 126, -40, 5.4], [thud + .16, 126, -30, 5.4], [thud + .3, 126, -34, 5.4], [bars(5), 126, -34, 5.4], [bars(5.3), 126, -14, 6.4], [bars(7), 126, -14, 6.7]],
  day: [[petting, 105, -14, 8], [petting + 3.2, 105, -14, 8.3], [petting + 3.8, 112, -10, 7], [lifting, 112, -10, 7.2], [lifting + .6, 105, -40, 4.4], [asking, 105, -40, 4.4]],
  spin: [[chasing, 108, -10, 7.4], [chasing + 1, 108, -10, 7.4], [chasing + 1.6, 105, -12, 6.8], [lifting, 105, -12, 6.8]],
  task: [[asking, 105, 2, 4.75], [asking + 2.5, 105, 2, 4.75], [asking + 3.2, 108, -10, 5.5], [sorry, 108, -10, 5.6], [sorry + 1, 108, -10, 5.6], [sorry + 1.7, 140, -10, 7.6], [cheering, 140, -10, 7.9]],
  party: [[cheering, 107, -16, 5.3], [dozing, 107, -16, 5.5]],
  night: [[dozing, 113, -14, 5.9], [dressing, 113, -10, 7]],
  looks: [[dressing, 105, -12, 7.8], [lining, 105, -12, 7.8]],
  line: [[lining, 144, -4, 5], [lining + .7, 144, 0, 3.55], [ending, 144, 0, 3.55]],
  end: [[ending, 125, 0, 4.1], [ending + 5, 125, -3, 4.4]],
}

// ————— Hello, cat. Hello, dog —————
const [puss, pup] = duo.pets, facing = (p, other) => ({ x: other.left - p.left + 44, y: 34 }), look = (p, x, y) => send(p, { kind: 'pointer', x, y })
at(0, () => place(pup, 112, 250))
at(1.7, () => { mark('whistle'); look(puss, 120, -30) })
at(thud - 1.05, () => { send(pup, { kind: 'down', x: 44, y: 34 }) })
at(thud - 1, () => { send(pup, { kind: 'dragstart', left: 112, lift: 250, x: 44, y: 34 }); send(pup, { kind: 'drag', left: 112, lift: 250, x: 44, y: 34 }) })
at(thud - .5, () => send(pup, { kind: 'drop', left: 112, lift: 250, x: 44, y: 34 }))
at(thud - .1, () => look(puss, 118, 0))
at(thud + .01, () => { mark('thud'); look(puss, 70, 20) }) // so sudden that it starts
const hop = (p, from, t) => { const u = (t - from) / .42; if (u >= 0 && u < 1.2) place(p, p.left, u < 1 ? 22 * 4 * u * (1 - u) : 0) }
for (const t of [thud + bars(.5), thud + bars(.8)]) at(t, () => mark('woof'))
const greet = (p, t, x = 34, y = 45) => at(t - .32, () => send(p, { kind: 'tap', x, y }))
greet(pup, bars(4)); greet(pup, bars(5.3), 42, 45)
for (const n of [3.6, 4.2, 4.8, 5.2]) at(bars(n), () => { const { x, y } = facing(puss, pup); look(puss, x + n, y) })
at(bars(5.7), () => look(puss, 44, 30)); at(bars(5.72), () => { send(puss, { kind: 'leave' }); mark('hm') })
at(bars(6.35), () => { const { x, y } = facing(puss, pup); look(puss, x, y) })

// ————— What a dog is good for —————
const [star] = day.pets, [chaser] = spin.pets
at(petting - .8, () => show(star)); at(chasing - .8, () => show(chaser))
const strokes = [[petting + .1, 170, 30], [petting + .55, 122, -23], [petting + 1.2, 88, -23], [petting + 1.8, 112, -23], [petting + 2.4, 92, -23], [petting + 3.0, 108, -23], [petting + 3.45, 108, -14]]
const rub = petting + bars(3), tail = [118, -6]
for (let n = 0; n < 6; n++) at(petting + bars(1.2) + n * bars(.25), () => mark('thump'))
at(rub, () => { send(star, { kind: 'down', ...local(star) }); star.pressed = true; mark('click') })
at(chasing - .2, () => { send(star, { kind: 'up', left: star.left, lift: 0, ...local(star) }); star.pressed = false })
const belly = [[rub, 108, -14], [rub + .8, 112, -10], [rub + 1.3, 100, -8], [rub + 1.8, 113, -11], [rub + 2.3, 101, -8], [rub + 2.8, 112, -10], [chasing - .2, 106, -10], [chasing - .01, 107, -10], [chasing, 160, 20], [chasing + .3, ...tail]]
const clicks = [.4, .64, .88].map(t => chasing + t)
for (const t of clicks) { at(t, () => { send(chaser, { kind: 'tap', ...local(chaser) }); chaser.pressed = true; mark('click') }); at(t + .1, () => { chaser.pressed = false }) }
at(clicks[2] + .15, () => mark('whirl')); at(clicks[2] + 1.35, () => mark('dizzy'))
const lift = lifting + .45, drop = lifting + bars(3) - .36
carry(star, lift, drop, .001)
for (let t = lift + .5; t < drop; t += .115) at(t, () => mark('paddle'))
const fling = [[chasing + 1.3, ...tail], [chasing + 1.8, 190, -40], [lifting + .1, 190, -30], [lift - .05, 106, -28], [lift + .05, 106, -28], [lift + .6, 100, -112], [lift + 1.2, 165, -118], [lift + 1.8, 45, -110], [lift + 2.4, 150, -116], [drop, 104, -120], [drop + .8, 230, -60], [drop + 1.1, 320, -20]]
const hands = [...strokes, ...belly, ...fling]

// ————— While Cindy works —————
const [helper] = task.pets, [cheerer] = party.pets, typing = asking + .15, sent = asking + bars(1.6), question = asking + bars(2.4), box = w => w.el.querySelector('.box').classList
at(asking - .8, () => show(helper))
at(asking, () => task.text('', true)); type(task, typing, copy.prompt, 1.35 / copy.prompt.length)
at(sent, () => { mark('sent'); task.text(null); box(task).add('running'); task.send({ kind: 'activity', state: 'running' }) })
at(question, () => { mark('ask'); task.send({ kind: 'activity', state: 'waiting' }) })
at(sorry, () => { mark('fail'); box(task).remove('running'); task.send({ kind: 'activity', state: 'failed' }) })
// `luck` picks what it does: three leaps here, and a bow to the cat at the end.
const lucky = (p, from, luck) => { at(from, () => { p.frame.contentWindow.luck = luck }); at(from + .1, () => { p.frame.contentWindow.luck = undefined }) }
lucky(cheerer, cheering - .06, .2)
at(cheering - .32, () => { box(party).remove('running'); party.send({ kind: 'activity', state: 'idle' }) })
at(cheering, () => mark('done')); at(cheering + .5, () => mark('cheer')); for (const n of [1, 1.3, 2]) at(cheering + bars(n), () => mark('woof'))

// ————— Good night —————
night.pets.forEach((p, i) => at(dozing - [11.7, 12.9][i], () => show(p))) // twelve quiet seconds and they fall asleep
at(dozing + bars(1.4), () => mark('snore')); at(dozing + bars(2.3), () => mark('snore'))

// ————— One a beat, then all of them —————
const beats = kinds.map((_, i) => dressing + bars(i / 2))
looks.pets.forEach((p, i) => { at(beats[i] - .9, () => show(p)); at(beats[i], () => { if (i) mark('pop') }); at((beats[i + 1] ?? lining) + .1, () => show(p, false)) })
line.pets.forEach((p, i) => at(lining - 1 + i * .05, () => show(p)))
const linehand = [[lining + .3, 330, 50], [lining + .8, 286, 6], [lining + 1.8, 6, 8], [lining + 2.7, 282, 4], [ending, 300, 10]]

// ————— Your turn —————
const [left, right] = end.pets
for (const p of end.pets) at(ending - .8, () => show(p))
at(ending, () => end.text('', true)); for (let n = 1; n <= 9; n++) at(ending + .2 + n * .085, () => { mark('key'); end.text('Cindy Pet'.slice(0, n), true) })
greet(right, ending + bars(1.5)); at(ending + bars(2.6), () => look(left, 120, 34)); lucky(right, ending + bars(3) - .12, .55); at(ending + bars(3) - .1, () => send(right, { kind: 'doubletap', x: 42, y: 45 }))
at(ending + bars(3), () => mark('woof')); at(ending + bars(3.3), () => mark('woof'))

const said = (w, from, to, state, turning) => t => {
  if (t < from || t >= to) return
  const s = w.el.querySelector('.status')
  s.className = 'status ' + state; s.style.opacity = ease((t - from) / .2) * (1 - (state === 'failed' ? ease((t - from - 1) / .3) : 0)); s.lastChild.textContent = copy[state]; s.firstChild.style.transform = turning ? `rotate(${(t - from) * 420}deg)` : ''
}
const states = [said(task, sent, question, 'working', true), said(task, question, sorry, 'waiting'), said(task, sorry, cheering, 'failed'), said(party, cheering, dozing, 'done')]
roll({
  cuts, shots, worlds, end: bars(sum), duration: bars(sum) + .9, blink: ending + 1.2,
  // The party is for a job that took a while.
  async before() { show(cheerer); await advance(400); party.send({ kind: 'activity', state: 'running' }); box(party).add('running'); await advance(6 * 60_000); duo.pets.forEach(p => show(p)); await advance(300) },
  hand: (name, t) => name === 'line' ? linehand : name === 'day' || name === 'spin' ? hands : null,
  each(t) {
    hop(puss, thud, t)
    for (const run of states) run(t)
    looks.pets.forEach((p, i) => {
      const on = t >= beats[i] && t < (beats[i + 1] ?? Infinity), k = clamp((t - beats[i]) / .3), wobble = .14 * Math.exp(-5 * k) * Math.cos(k * 9) * (i ? 1 : 0)
      p.box.style.visibility = on ? '' : 'hidden'; p.box.style.scale = `${1 + wobble} ${1 - wobble}`
    })
  },
})
