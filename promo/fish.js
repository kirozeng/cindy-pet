// The film of the fish. It begins like the ones of the cat and the dog. Cuts are given in bars, as in dog.js.
const bars = n => n * BAR
const cat = { ...data.presets[0], nickname: '' }, dog = { pet: 'dog', dogName: '', dogEars: 'hanging', dogTail: 'short', dogPattern: 'patch', dogFur: '#f0c078', dogAccent: '#a9592f', dogHair: 'none', dogCollar: 'none' }
const fish = worn => ({ pet: 'fish', fishName: '', ...worn }), { goldfish, clownfish, betta, angelfish, koi, puffer, whale } = data.species
const mixed = (fishBody, fishTail, fishFin, fishExtra, fishPattern, fishColor, fishAccent, fishTrim, fishEyes = 'big') => fish({ fishBody, fishTail, fishFin, fishExtra, fishPattern, fishColor, fishAccent, fishTrim, fishEyes })
const hero = fish(goldfish), kinds = [clownfish, betta, angelfish, koi, puffer, goldfish].map(fish)
const mixes = [mixed('oval', 'skirt', 'sail', 'none', 'spots', '#4fb8a0', '#e8f6d8', '#c4ecd0'), mixed('round', 'fork', 'spiky', 'none', 'mask', '#f09aae', '#fff1ec', '#ffd3da', 'lazy'),
  mixed('tall', 'veil', 'wavy', 'none', 'halves', '#8b6cc9', '#f3d8f4', '#d3a7ea'), mixed('slim', 'round', 'sail', 'whiskers', 'back', '#f4cf4e', '#e8863a', '#fff0b0')]
const later = { awake: false }
const duo = new World(250, 'light', [[hero, 52], [cat, 118]], 8, { high: 260, awake: false }), day = new World(210, 'light', [[hero, 61]], 8, later), puff = new World(210, 'light', [[fish(puffer), 61]], 8, later)
const task = new World(210, 'light', [[hero, 108]], 8, later), party = new World(210, 'light', [[hero, 61]], 8, later), night = new World(230, 'dark', [[hero, 38], [cat, 108]], 8, later)
const looks = new World(210, 'light', kinds.map(kind => [kind, 61]), 8, later), line = new World(256, 'light', mixes.map((kind, i) => [kind, 1 + i * 55]), 8, later)
const big = new World(210, 'light', [[fish(whale), 61]], 8, later), end = new World(270, 'light', [[cat, 10], [dog, 72], [hero, 152]], 8, later)
const worlds = { duo, day, puff, task, party, night, looks, line, big, end }

const cuts = [['duo', '#f4e9d6', 7], ['day', '#bfe3ef', 4], ['day', '#f7c9b8', 3], ['puff', '#d9d2f2', 3], ['day', '#bfe0d6', 4], ['task', '#cfdcf6', 5], ['task', '#c6cad6', 3], ['party', '#f7c9b8', 3], ['night', '#191b26', 3], ['looks', '#f6c453', 3], ['line', '#f6c453', 3], ['big', '#bfe3ef', 5], ['end', '#f4e9d6', 4]]
let sum = 0; for (const cut of cuts) { cut.unshift(bars(sum)); sum += cut[3] }
const [, following, leaping, puffing, lifting, asking, sorry, cheering, dozing, dressing, lining, looming, ending] = cuts.map(c => c[0])
const splash = bars(3)
const shots = {
  duo: [[0, 160, -8, 7.6], [1.9, 160, -8, 7.9], [2.7, 126, -34, 5.4], [splash, 126, -34, 5.4], [splash + .05, 126, -38, 5.4], [splash + .16, 126, -31, 5.4], [splash + .3, 126, -34, 5.4], [bars(5), 126, -34, 5.4], [bars(5.3), 128, -14, 6.4], [bars(7), 128, -14, 6.7]],
  day: [[following, 105, -14, 7.2], [leaping, 105, -14, 7.5], [leaping + .01, 105, -22, 6.4], [puffing, 105, -22, 6.6], [lifting, 112, -10, 7.2], [lifting + .6, 105, -40, 4.4], [asking, 105, -40, 4.4]],
  puff: [[puffing, 105, -14, 7.8], [lifting, 105, -14, 8.3]],
  task: [[asking, 105, 2, 4.75], [asking + 2.5, 105, 2, 4.75], [asking + 3.2, 112, -8, 5.6], [sorry, 112, -8, 5.7], [sorry + 1, 112, -8, 5.7], [sorry + 1.7, 138, -8, 7.2], [cheering, 138, -8, 7.5]],
  party: [[cheering, 105, -20, 5.6], [dozing, 105, -20, 5.9]],
  night: [[dozing, 117, -14, 5.9], [dressing, 117, -10, 6.8]],
  looks: [[dressing, 105, -14, 7.8], [lining, 105, -14, 7.8]],
  line: [[lining, 128, -8, 5.4], [lining + .7, 128, -4, 4], [looming, 128, -4, 4.1]],
  big: [[looming, 101, -22, 9.4], [looming + bars(1.5), 101, -22, 9.8], [looming + bars(2), 105, -20, 6.4], [ending, 105, -20, 6.8]],
  end: [[ending, 135, 0, 3.8], [ending + 5, 135, -3, 4.05]],
}

const look = (p, x, y) => send(p, { kind: 'pointer', x, y })
/** The answer follows the click by a third of a second, so the touch goes ahead of the picture a little. */
const poke = (p, t, kind = 'tap', x = 43) => { at(t - (kind === 'tap' ? .22 : 0), () => send(p, { kind, x, y: 36 })); at(t, () => { p.pressed = true; mark('click') }); at(t + .11, () => { p.pressed = false }) }
/** Touched `n` times while nobody sees it, so that it is on to a later greeting. Each is over before the next, or its tail might be in the way. */
const rehearse = (p, from, n, x = 43) => { for (let i = 0; i < n; i++) at(from + i * 2.6, () => send(p, { kind: 'tap', x, y: 36 })) }
/** `luck` picks one of several things it could do. */
const lucky = (p, from, luck) => { at(from, () => { p.frame.contentWindow.luck = luck }); at(from + .1, () => { p.frame.contentWindow.luck = undefined }) }
const stay = (p, from, x, y) => { for (let i = 0; i < 3; i++) at(from + i * .02, () => look(p, x + i, y)) }

// ————— Hello, cat. Hello, fish —————
const [guest, puss] = duo.pets
at(0, () => place(guest, 52, 250))
at(1.7, () => { mark('whistle'); look(puss, 10, -30) })
at(splash - 1.05, () => send(guest, { kind: 'down', x: 44, y: 34 }))
at(splash - 1, () => { send(guest, { kind: 'dragstart', left: 52, lift: 250, x: 44, y: 34 }); send(guest, { kind: 'drag', left: 52, lift: 250, x: 44, y: 34 }) })
at(splash - .5, () => send(guest, { kind: 'drop', left: 52, lift: 250, x: 44, y: 34 }))
at(splash - .1, () => look(puss, 10, 0))
at(splash + .01, () => { mark('splash'); look(puss, 20, 24) }) // so sudden that it starts
stay(guest, bars(3.9), 130, 30); for (const n of [3.7, 4.3, 4.9]) stay(puss, bars(n), -18, 36)
at(bars(5.35) - .32, () => send(puss, { kind: 'tap', x: 41, y: 37 })); at(bars(5.4), () => mark('hm')) // a paw goes out
at(bars(5.4), () => look(guest, 77, 42)); at(bars(5.45), () => { mark('bubbles'); look(guest, 49, 42) }) // too close
stay(guest, bars(6.4), 130, 30)
stay(puss, bars(6.5), -18, 36)

// ————— What a fish is good for —————
const [star] = day.pets, [ball] = puff.pets
at(following - 1.2, () => show(star))
const nose = [104, -23], first = following + bars(2.35), second = leaping + bars(.55)
poke(star, first); at(first + .75, () => mark('bubbles')); at(first + 1.3, () => mark('splash'))
lucky(star, second - .02, 0); poke(star, second, 'doubletap'); at(second + .4, () => mark('up')); at(second + 1.3, () => mark('splash'))
at(puffing - 10, () => show(ball)); rehearse(ball, puffing - 9.2, 3, 34) // in the face, it is short and its tail close behind
const prick = puffing + bars(1); poke(ball, prick, 'tap', 34); at(prick + .2, () => mark('puff')); at(prick + 1.5, () => mark('deflate'))
const lift = lifting + .45, drop = lifting + bars(3) - .36
carry(star, lift, drop, .001)
for (let t = lift + .4; t < drop; t += .19) at(t, () => mark('wriggle'))
at(lifting + bars(3), () => mark('splash'))
const hands = [[following + .1, 196, -20], [following + .7, 180, -52], [following + 1.4, 24, -50], [following + 1.9, 18, -8], [first - .2, ...nose], [leaping, ...nose], [second + .1, ...nose], [second + .5, 176, 14], [puffing, 190, 20],
  [lifting + .1, 190, -30], [lift - .05, 106, -28], [lift + .05, 106, -28], [lift + .6, 100, -112], [lift + 1.2, 165, -118], [lift + 1.8, 45, -110], [lift + 2.4, 150, -116], [drop, 104, -120], [drop + .8, 230, -60], [drop + 1.1, 320, -20]]
const finger = [[puffing + .1, 0, 34], [prick - .15, 95, -22], [prick + .15, 95, -22], [prick + .5, 30, 16], [lifting, 24, 20]]

// ————— While Cindy works —————
const [helper] = task.pets, [cheerer] = party.pets, typing = asking + .15, sent = asking + bars(1.6), question = asking + bars(2.6), box = w => w.el.querySelector('.box').classList
at(asking - .8, () => show(helper))
at(asking, () => task.text('', true)); type(task, typing, copy.prompt, 1.35 / copy.prompt.length)
at(sent, () => { mark('sent'); task.text(null); box(task).add('running'); task.send({ kind: 'activity', state: 'running' }) })
at(question, () => { mark('ask'); task.send({ kind: 'activity', state: 'waiting' }) }); for (const t of [.93, 1.22]) at(question + t, () => mark('knock'))
at(sorry, () => { mark('fail'); box(task).remove('running'); task.send({ kind: 'activity', state: 'failed' }) })
lucky(cheerer, cheering - .06, .2)
at(cheering - .32, () => { box(party).remove('running'); party.send({ kind: 'activity', state: 'idle' }) })
at(cheering, () => mark('done')); at(cheering + .5, () => mark('cheer')); at(cheering + .35, () => mark('up')); at(cheering + 2.2, () => mark('splash'))

// ————— Good night —————
night.pets.forEach((p, i) => at(dozing - [12.9, 11.7][i], () => show(p))) // twelve quiet seconds and they fall asleep
at(dozing + bars(1.4), () => mark('snore')); at(dozing + bars(2.3), () => mark('snore'))

// ————— One a beat, then all of them —————
const beats = kinds.map((_, i) => dressing + bars(i / 2))
looks.pets.forEach((p, i) => { at(beats[i] - .9, () => show(p)); at(beats[i], () => { if (i) mark('pop') }); at((beats[i + 1] ?? lining) + .1, () => show(p, false)) })
line.pets.forEach((p, i) => at(lining - 1 + i * .05, () => show(p)))
const linehand = [[lining + .3, 300, 50], [lining + .8, 250, 10], [lining + 1.8, 6, 12], [lining + 2.7, 246, 8], [looming, 270, 14]]

// ————— Something bigger —————
const [giant] = big.pets
at(looming - 4, () => show(giant)); rehearse(giant, looming - 3.4, 1)
const blows = [looming + bars(2), looming + bars(3.75)]
for (const t of blows) { poke(giant, t); at(t + .62, () => mark('spout')) }
const tickle = [[looming + bars(1.5), 240, 40], [blows[0] - .1, 108, -25], [blows[0] + .2, 108, -25], [blows[0] + .7, 186, 24], [blows[1] - .4, 186, 24], [blows[1] - .1, 108, -25], [blows[1] + .2, 108, -25], [ending, 196, 30]]

// ————— Your turn —————
const [left, middle, right] = end.pets
for (const p of end.pets) at(ending - .8, () => show(p))
at(ending, () => end.text('', true)); for (let n = 1; n <= 9; n++) at(ending + .2 + n * .085, () => { mark('key'); end.text('Cindy Pet'.slice(0, n), true) })
at(ending + bars(1.5), () => send(middle, { kind: 'tap', x: 34, y: 45 })); at(ending + bars(2.6), () => look(left, 120, 34))
lucky(right, ending + bars(3) - .22, 0); at(ending + bars(3) - .2, () => send(right, { kind: 'doubletap', x: 43, y: 36 })); at(ending + bars(3) + .15, () => mark('up')); at(ending + bars(3) + 1.1, () => mark('splash'))
at(ending + bars(2), () => mark('woof'))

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
  hand: name => ({ line: linehand, day: hands, puff: finger, big: tickle })[name] ?? null,
  each(t) {
    for (const run of states) run(t)
    looks.pets.forEach((p, i) => {
      const on = t >= beats[i] && t < (beats[i + 1] ?? Infinity), k = clamp((t - beats[i]) / .3), wobble = .14 * Math.exp(-5 * k) * Math.cos(k * 9) * (i ? 1 : 0)
      p.box.style.visibility = on ? '' : 'hidden'; p.box.style.scale = `${1 + wobble} ${1 - wobble}`
    })
  },
})
