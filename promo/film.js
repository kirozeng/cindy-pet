// What the promo films have in common; the scenes are in cat.js, dog.js and fish.js. The pets are the shipped chat page
// in an iframe, driven by the same host messages as in Cindy. Time only passes when the renderer asks for it.
const data = JSON.parse(document.getElementById('data').textContent), $ = q => document.querySelector(q)
const copy = data.copy[data.film], lang = copy.lang
document.documentElement.lang = lang
const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n)), mix = (a, b, t) => a + (b - a) * t
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t) }, out = t => 1 - (1 - clamp(t)) ** 4

// ————— One clock for every page —————
const clock = { now: 0, id: 0, timers: new Map(), frames: new Map() }
function install(w, seed) {
  w.performance.now = () => clock.now
  w.Date.now = () => 1.8e12 + clock.now
  w.Date.prototype.getHours = () => 15 // at night they would soon be asleep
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
  /** `cats`: a profile and a place for each. `high`: how far up they can be lifted. Those that are not `awake` wait for show(). */
  constructor(width, theme, cats, zoom, { high = 130, awake = true } = {}) {
    Object.assign(this, { width, theme, high, pets: [] })
    this.el = document.createElement('div'); this.el.className = 'world ' + theme
    this.el.innerHTML = `<div class="box" style="width:${width}px"><p></p><svg viewBox="0 0 24 24" style="left:12px;color:var(--soft)"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span class="send"><i></i><svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div><div class="status"><b></b><span></span></div>`
    $('#worlds').append(this.el)
    this.text(null)
    for (const [cat, left] of cats) {
      const pet = { id: pets.length, world: this, cat, left, lift: 0, awake, box: document.createElement('div'), frame: document.createElement('iframe') }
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
function layout(p) { send(p, { kind: 'layout', width: W, height: 84, left: p.left, lift: p.lift, maxLeft: p.world.width - W, minDragLeft: -30, maxDragLeft: p.world.width - W + 30, minLift: -20, maxLift: p.world.high, overhang: 24, composerHeight: 76, activity: 'idle', reducedMotion: false }) }
/** Lets it come into view or go. Out of view nothing happens to it and nothing is drawn. */
function show(p, on = true) { p.awake = on; p.frame.contentWindow.deliver({ jsonrpc: '2.0', method: 'ui/notifications/host-context-changed', params: { cindy: { window: { visible: on } } } }); layout(p) }
window.fromPet = (id, m) => {
  const p = pets[id], reply = result => p.frame.contentWindow.deliver({ jsonrpc: '2.0', id: m.id, result })
  if (m.method === 'ui/initialize') reply({ protocolVersion: m.params.protocolVersion, hostInfo: { name: 'film', version: '1' }, hostCapabilities: { serverTools: {} }, hostContext: { theme: p.world.theme, locale: 'en', cindy: { window: { visible: p.awake } } } })
  else if (m.method === 'ui/notifications/initialized') { p.ready = true; setTimeout(() => layout(p), 30) }
  else if (m.method === 'tools/call') reply({ content: [{ type: 'text', text: JSON.stringify({ state: { value: p.cat } }) }] })
  else if (m.type === 'cindy:pet-position') requestAnimationFrame(() => { if (p.drag) return; place(p, m.left, m.lift ?? 0); if (m.settled) { mark('land'); send(p, { kind: 'land', left: m.left }) } })
}

install(window, 5)
// what the music answers to
const marks = []; let seconds = 0
const mark = name => marks.push([name, seconds])

// ————— Tracks: [time, ...values], eased between keys —————
function track(keys, t, curve = ease) {
  let i = keys.findIndex(k => k[0] > t)
  if (i === 0) return keys[0].slice(1); if (i < 0) return keys.at(-1).slice(1)
  const a = keys[i - 1], b = keys[i], k = curve((t - a[0]) / (b[0] - a[0]))
  return a.slice(1).map((v, n) => mix(v, b[n + 1], k))
}
const BAR = 1.13
let reel // set by roll()
// Each scene runs a few per cent faster or slower, so that every cut falls on a bar line.
function scene(seconds) {
  const { cuts, end } = reel; let i = 0, bars = seconds / BAR
  while (i < cuts.length - 1 && bars >= cuts[i][3]) bars -= cuts[i++][3]
  return mix(cuts[i][0], cuts[i + 1]?.[0] ?? end, bars / cuts[i][3])
}
// ————— Cues happen once —————
const cues = []
const at = (t, fn) => cues.push([t, fn])
/** Picks it up at `down` and lets go at `up`, wherever the pointer has gone. `luck` decides whether a cat catches hold of the wall. */
function carry(p, down, up, luck) {
  at(down, () => { const l = local(p); send(p, { kind: 'down', ...l }); p.press = { ...l }; mark('lift') })
  at(down + .05, () => { p.frame.contentWindow.luck = luck; p.drag = { ...p.press }; send(p, { kind: 'dragstart', left: p.left, lift: p.lift, ...p.press }) })
  at(up, () => { const d = p.drag; mark('drop'); follow(p); p.drag = null; send(p, { kind: 'drop', left: p.left, lift: p.lift, ...d }); setTimeout(() => { p.frame.contentWindow.luck = undefined }, 60) })
}
/** Types into the box, one key every `step` seconds. The pets read along. */
function type(world, from, text, step) {
  for (let n = 1; n <= text.length; n++) at(from + n * step, () => { mark('key'); world.text(text.slice(0, n), true); world.send({ kind: 'typing', caret: 15 + world.el.querySelector('.caret').offsetLeft }) })
}

let mouse = [0, 0], cue = 0
const local = p => ({ x: mouse[0] - p.left, y: mouse[1] + 60 + p.lift })
function follow(p) { const d = p.drag; place(p, clamp(mouse[0] - d.x, -30, p.world.width - W + 30), clamp(d.y - 60 - mouse[1], -20, p.world.high)); send(p, { kind: 'drag', left: p.left, lift: p.lift, ...d }) }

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
  const { cuts, shots, worlds } = reel
  while (cue < cues.length && cues[cue][0] <= t) cues[cue++][1]()
  const i = cuts.findLastIndex(c => c[0] <= t), [from, name, colour] = cuts[i]
  // The colour of the next scene rises from below; a new set is cut in with it.
  const k = i ? out((t - from) / .5) : 1
  $('#bg').style.background = i ? cuts[i - 1][2] : colour
  $('#wipe').style.background = colour; $('#wipe').style.clipPath = `circle(${k * 1150}px at 540px 760px)`
  for (const [n, w] of Object.entries(worlds)) w.el.style.visibility = n === name ? 'visible' : 'hidden'
  const [cx, cy, z] = track(shots[name], t), centre = 690, w = worlds[name]
  w.el.style.transform = `translate(${540 - cx * z}px,${centre - cy * z}px) scale(${z})`
  document.body.style.color = w.theme === 'dark' ? '#f1eefc' : '#26252b'
  const active = reel.hand(name, t), cursor = $('#cursor')
  if (active && t >= active[0][0]) {
    const next = track(active, t), moved = next[0] !== mouse[0] || next[1] !== mouse[1]
    mouse = next
    for (const p of w.pets) if (p.drag) follow(p); else if (moved && p.ready) send(p, { kind: 'pointer', ...local(p) })
    cursor.style.opacity = 1
    cursor.style.transform = `translate(${540 + (mouse[0] - cx) * z}px,${centre + (mouse[1] - cy) * z}px) scale(${w.pets.some(p => p.pressed) ? .84 : 1})`
    const grabbing = w.pets.some(p => p.drag)
    $('#fist').style.display = grabbing ? '' : 'none'; $('#arrow').style.display = grabbing ? 'none' : ''
  } else cursor.style.opacity = 0
  reel.each(t)
  for (const c of document.querySelectorAll('.caret')) c.style.opacity = t > reel.blink && (t * 1.6 % 1) > .55 ? 0 : 1
  caption(t)
}
/** cuts: start, set, colour, and how many bars of the tune the scene lasts. shots: for each set the centre in box coordinates and the zoom.
 *  hand: the path of the pointer in a set, if there is one. each: whatever else changes from frame to frame. blink: when the caret begins to. */
function roll(scenes) {
  reel = scenes; cues.sort((a, b) => a[0] - b[0])
  window.film = {
    duration: scenes.duration, bar: BAR, marks,
    ready: () => pets.every(p => p.ready),
    async warm(ms) { for (let i = 0; i < ms / 16; i++) await advance(1000 / 60); await scenes.before?.() },
    async frame(n) { seconds = n / 60; const t = scene(seconds); draw(t); await advance((scene((n + 1) / 60) - t) * 1000) },
  }
}
