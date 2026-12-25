// The promo film. The cats are the shipped chat page in an iframe, driven by the
// same host messages as in Cindy. Time only passes when the renderer asks for it.
const data = JSON.parse(document.getElementById('data').textContent), $ = q => document.querySelector(q)
const lang = data.lang, copy = data.copy[lang]
document.documentElement.lang = lang
const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n)), mix = (a, b, t) => a + (b - a) * t
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t) }, out = t => 1 - (1 - clamp(t)) ** 4

// ————— One clock for every page —————
const clock = { now: 0, id: 0, timers: new Map(), frames: new Map() }
function install(w, seed) {
  w.performance.now = () => clock.now
  w.Date.now = () => 1.8e12 + clock.now
  w.requestAnimationFrame = fn => { clock.frames.set(++clock.id, fn); return clock.id }
  w.cancelAnimationFrame = id => clock.frames.delete(id)
  w.setTimeout = (fn, ms = 0, ...a) => { clock.timers.set(++clock.id, { at: clock.now + ms, fn: () => fn(...a), ms }); return clock.id }
  w.setInterval = (fn, ms) => { const id = ++clock.id, again = () => { clock.timers.set(id, { at: clock.now + ms, fn: () => { again(); fn() } }) }; again(); return id }
  w.clearTimeout = w.clearInterval = id => clock.timers.delete(id)
  // Only the flat fallback is drawn with these. The 3D cat needs to know when they end.
  w.Element.prototype.animate = (_, options) => {
    const run = { onfinish: null, currentTime: 0, cancel() { w.clearTimeout(id); run.oncancel?.() }, play() {}, pause() {}, finish() {}, effect: null }
    let end; run.finished = new Promise(done => { end = done })
    const id = w.setTimeout(() => { run.onfinish?.(); end(run) }, options.duration ?? options)
    return run
  }
  let s = seed; w.Math.random = () => w.luck ?? (s = s * 16807 % 2147483647) / 2147483647
}
const breathe = (ch => () => new Promise(done => { ch.port1.onmessage = done; ch.port2.postMessage(0) }))(new MessageChannel())
async function advance(ms) {
  const end = clock.now + ms
  for (;;) {
    const next = [...clock.timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0]
    if (!next) break
    clock.now = Math.max(clock.now, next[1].at); clock.timers.delete(next[0]); next[1].fn()
  }
  clock.now = end
  const frames = [...clock.frames.values()]; clock.frames.clear(); for (const fn of frames) fn(end)
  await breathe(); await breathe()
}

// ————— Pets and the box they sit on —————
const W = 88, pets = []
function shim(id) {
  const real = window.parent, host = { postMessage: message => real.fromPet(id, message) }
  real.install(window, 7 + id * 1000)
  Object.defineProperty(window, 'parent', { configurable: true, value: host })
  window.deliver = message => { const e = new MessageEvent('message', { data: message, origin: 'http://film.local' }); Object.defineProperty(e, 'source', { value: host }); window.dispatchEvent(e) }
}
window.install = install
class World {
  constructor(width, theme, cats, zoom) {
    this.width = width; this.pets = []; this.theme = theme
    this.el = document.createElement('div'); this.el.className = 'world ' + theme
    this.el.innerHTML = `<div class="box" style="width:${width}px"><p></p><svg viewBox="0 0 24 24" style="left:12px;color:var(--soft)"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span class="send"><i></i><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div><div class="status"><b></b><span></span></div>`
    $('#worlds').append(this.el)
    this.text(null)
    for (const [cat, left] of cats) {
      const pet = { id: pets.length, world: this, cat, left, lift: 0, box: document.createElement('div'), frame: document.createElement('iframe') }
      pets.push(pet); this.pets.push(pet); pet.box.className = 'pet'; pet.box.append(pet.frame); this.el.append(pet.box)
      pet.frame.style.colorScheme = theme
      pet.frame.srcdoc = data.page.replace('<head>', `<head><script>devicePixelRatio *= ${zoom};(` + shim + ')(' + pet.id + ')</' + 'script>').replace('@modelcontextprotocol/ext-apps', data.sdk)
      place(pet, left, 0)
    }
  }
  text(value, caret = false) {
    const p = this.el.querySelector('p'); p.className = value === null ? 'hint' : ''; p.textContent = value === null ? copy.placeholder : value
    if (caret) { const c = document.createElement('i'); c.className = 'caret'; p.append(c) }
  }
  send(event) { for (const p of this.pets) send(p, event) }
}
function send(p, event) { if (p.ready) p.frame.contentWindow.deliver({ type: 'cindy:composer-pet', version: 1, event }) }
function place(p, left, lift) { p.left = left; p.lift = lift; p.box.style.transform = `translate(${left}px,${-lift}px)` }
function layout(p) { send(p, { kind: 'layout', width: W, height: 84, left: p.left, lift: p.lift, maxLeft: p.world.width - W, minDragLeft: -30, maxDragLeft: p.world.width - W + 30, minLift: -20, maxLift: 130, overhang: 24, composerHeight: 76, activity: 'idle', reducedMotion: false }) }
window.fromPet = (id, m) => {
  const p = pets[id], reply = result => p.frame.contentWindow.deliver({ jsonrpc: '2.0', id: m.id, result })
  if (m.method === 'ui/initialize') reply({ protocolVersion: m.params.protocolVersion, hostInfo: { name: 'film', version: '1' }, hostCapabilities: { serverTools: {} }, hostContext: { theme: p.world.theme, locale: 'en', cindy: { window: { visible: true } } } })
  else if (m.method === 'ui/notifications/initialized') { p.ready = true; setTimeout(() => layout(p), 30) }
  else if (m.method === 'tools/call') reply({ content: [{ type: 'text', text: JSON.stringify({ state: { value: p.cat } }) }] })
  else if (m.type === 'cindy:pet-position') requestAnimationFrame(() => { if (p.drag) return; place(p, m.left, m.lift ?? 0); if (m.settled) { mark('land'); send(p, { kind: 'land', left: m.left }) } })
}

install(window, 5)
const [black, orange, white, cow, calico] = data.presets.map(c => ({ ...c, nickname: '' }))
const day = new World(210, 'light', [[black, 61]], 8), night = new World(210, 'dark', [[black, 61]], 8)
const line = new World(288, 'light', [black, orange, white, cow, calico].map((c, i) => [c, 4 + i * 48]), 8)
const pet = day.pets[0], worlds = { day, night, line }

// ————— Tracks: [time, ...values], eased between keys —————
function track(keys, t, curve = ease) {
  let i = keys.findIndex(k => k[0] > t)
  if (i === 0) return keys[0].slice(1); if (i < 0) return keys.at(-1).slice(1)
  const a = keys[i - 1], b = keys[i], k = curve((t - a[0]) / (b[0] - a[0]))
  return a.slice(1).map((v, n) => mix(v, b[n + 1], k))
}
// centre of the shot in box coordinates, and the zoom
const shots = {
  day: [[0, 105, -8, 7.6], [2.8, 105, -8, 8], [3.6, 105, -20, 5.8], [6.3, 105, -20, 5.8], [7.0, 105, -14, 8.2], [9.6, 105, -14, 8.4], [10.4, 105, -40, 4.4], [15.6, 105, -40, 4.4], [16.3, 105, 2, 4.75], [30.8, 105, 2, 4.75], [30.9, 105, 0, 4.75]],
  night: [[21.2, 105, -14, 6.8], [24.8, 105, -10, 8.2]],
  line: [[24.8, 48, -10, 7.8], [25.35, 48, -10, 7.8], [25.6, 96, -10, 7.8], [25.95, 96, -10, 7.8], [26.2, 144, -10, 7.8], [26.55, 144, -10, 7.8], [26.8, 192, -10, 7.8], [27.15, 192, -10, 7.8], [27.8, 144, 0, 3.55], [30.8, 144, 0, 3.55]],
}
// start, set, colour, and how many bars of the tune the scene lasts
const cuts = [[0, 'day', '#f4e9d6', 6], [6.4, 'day', '#f7c9b8', 3], [9.7, 'day', '#bfe0d6', 5], [15.6, 'day', '#cfdcf6', 5], [21.2, 'night', '#191b26', 3], [24.8, 'line', '#f6c453', 5], [30.8, 'day', '#f4e9d6', 3]]
const BAR = 1.13, END = 34.4
// Each scene runs a few per cent faster or slower, so that every cut falls on a bar line.
function scene(seconds) {
  let i = 0, bars = seconds / BAR
  while (i < cuts.length - 1 && bars >= cuts[i][3]) bars -= cuts[i++][3]
  return mix(cuts[i][0], cuts[i + 1]?.[0] ?? END, bars / cuts[i][3])
}
// what the music answers to
const marks = []; let seconds = 0
const mark = name => marks.push([name, seconds])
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

// ————— Cues happen once —————
const cues = []
const at = (t, fn) => cues.push([t, fn])
at(.62, () => day.send({ kind: 'enter', ...local(pet) }))
for (const [down, up, path, luck] of drags) {
  at(down, () => { const p = pet, l = local(p); send(p, { kind: 'down', ...l }); p.press = { ...l }; mark('lift') })
  at(down + .05, () => { const p = pet; p.frame.contentWindow.luck = luck; p.drag = { ...p.press }; send(p, { kind: 'dragstart', left: p.left, lift: p.lift, ...p.press }) })
  at(up, () => { const p = pet, d = p.drag; mark('drop'); follow(p); p.drag = null; send(p, { kind: 'drop', left: p.left, lift: p.lift, ...d }); setTimeout(() => { p.frame.contentWindow.luck = undefined }, 60) })
}
at(16.15, () => day.send({ kind: 'leave' }))
const typeAt = 16.2, step = 1.55 / copy.prompt.length, sent = 18.3, done = 20.1
at(typeAt - .2, () => day.text('', true))
for (let n = 1; n <= copy.prompt.length; n++) at(typeAt + n * step, () => { mark('key'); day.text(copy.prompt.slice(0, n), true); day.send({ kind: 'typing', caret: 15 + day.el.querySelector('.caret').offsetLeft }) })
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
cues.sort((a, b) => a[0] - b[0])

let mouse = [0, 0], cue = 0
const local = p => ({ x: mouse[0] - p.left, y: mouse[1] + 60 + p.lift })
function follow(p) { const d = p.drag; place(p, clamp(mouse[0] - d.x, -30, p.world.width - W + 30), clamp(d.y - 60 - mouse[1], -20, 130)); send(p, { kind: 'drag', left: p.left, lift: p.lift, ...d }) }

// ————— Captions —————
const captions = copy.captions.map(([from, to, text]) => ({ from, to, text }))
let shown = null
function caption(t) {
  const c = captions.find(c => t >= c.from && t < c.to), el = $('#caption')
  if (c !== shown) {
    shown = c; el.textContent = ''
    if (c) for (const part of c.text.split(lang === 'zh' ? /(?<=，)/ : ' ')) { const s = document.createElement('span'); s.textContent = part; el.append(s, lang === 'zh' ? '' : ' ') }
  }
  if (!c) return
  const gone = ease((t - c.to + .18) / .18);
  [...el.children].forEach((s, i) => { const k = c.from === 0 ? 1 : out((t - c.from - i * .055) / .42); s.style.opacity = k * (1 - gone); s.style.transform = `translateY(${(1 - k) * 34 - gone * 14}px)` })
}

// ————— One frame —————
function draw(t) {
  while (cue < cues.length && cues[cue][0] <= t) cues[cue++][1]()
  const i = cuts.findLastIndex(c => c[0] <= t), [from, name, colour] = cuts[i]
  // The colour of the next scene rises from below; a new set is cut in with it.
  const k = i ? out((t - from) / .5) : 1
  $('#bg').style.background = i ? cuts[i - 1][2] : colour
  $('#wipe').style.background = colour; $('#wipe').style.clipPath = `circle(${k * 1150}px at 540px 760px)`
  for (const [n, w] of Object.entries(worlds)) w.el.style.visibility = n === name ? 'visible' : 'hidden'
  const [cx, cy, z] = track(shots[name], t), centre = 690
  worlds[name].el.style.transform = `translate(${540 - cx * z}px,${centre - cy * z}px) scale(${z})`
  document.body.style.color = name === 'night' ? '#f1eefc' : '#26252b'
  const active = name === 'line' ? linehand : name === 'day' && t < 15.6 ? hand : null, cursor = $('#cursor')
  if (active && t >= active[0][0]) {
    const next = track(active, t), moved = next[0] !== mouse[0] || next[1] !== mouse[1]
    mouse = next
    const w = worlds[name]
    for (const p of w.pets) if (p.drag) follow(p); else if (moved && p.ready) send(p, { kind: 'pointer', ...local(p) })
    cursor.style.opacity = 1
    cursor.style.transform = `translate(${540 + (mouse[0] - cx) * z}px,${centre + (mouse[1] - cy) * z}px)`
    const grabbing = w.pets.some(p => p.drag)
    $('#fist').style.display = grabbing ? '' : 'none'; $('#arrow').style.display = grabbing ? 'none' : ''
  } else cursor.style.opacity = 0
  const s = day.el.querySelector('.status')
  s.style.opacity = ease((t - sent) / .25) * (1 - ease((t - 21) / .2)); s.lastChild.textContent = t < done ? copy.working : copy.done
  s.firstChild.style.transform = t < done ? `rotate(${(t - sent) * 420}deg)` : ''
  for (const c of document.querySelectorAll('.caret')) c.style.opacity = t > 31.9 && (t * 1.6 % 1) > .55 ? 0 : 1
  caption(t)
}
window.film = {
  duration: 34.6, bar: BAR, marks,
  ready: () => pets.every(p => p.ready),
  async warm(ms) { for (let i = 0; i < ms / 16; i++) await advance(1000 / 60) },
  async frame(n) { seconds = n / 60; const t = scene(seconds); draw(t); await advance((scene((n + 1) / 60) - t) * 1000) },
}
