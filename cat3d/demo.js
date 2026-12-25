// A small stand-in for Cindy: same messages, same order, no network. The two
// pages inside are the real chat pages, untouched apart from the shim below.
const data = JSON.parse(document.getElementById('data').textContent)
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)]
const W = 88, H = 84, LEDGE = 60, SLOP = 4
let cat = { nickname: '', ...data.presets[0] }, dark = false
const clamp = (n, a, b) => Math.max(a, Math.min(b, n))

// Runs first inside every page. file:// has no usable origin, so messages are
// handed over directly instead of through postMessage.
function shim(id) {
  const real = window.parent
  const host = { postMessage(message) { real.fromPet(id, message) } }
  Object.defineProperty(window, 'parent', { configurable: true, value: host })
  window.deliver = message => {
    const event = new MessageEvent('message', { data: message, origin: 'http://demo.local' })
    Object.defineProperty(event, 'source', { value: host })
    window.dispatchEvent(event)
  }
  // Demo buttons only: let half a minute pass, make it morning, skip the wait before a nap, choose the wall grab.
  const clock = performance.now.bind(performance), paint = window.requestAnimationFrame.bind(window), hours = Date.prototype.getHours
  let ahead = 0
  performance.now = () => clock() + ahead
  window.requestAnimationFrame = fn => paint(t => fn(t + ahead))
  window.skip = ms => { ahead += ms }
  window.oclock = hour => { Date.prototype.getHours = hour === undefined ? hours : () => hour }
  const later = window.setTimeout.bind(window), random = Math.random, waiting = new Map()
  let hurry = 0
  window.setTimeout = (fn, ms, ...rest) => {
    const long = [3000, 3600, 4800, 7200].includes(ms)
    if (long && performance.now() < hurry) ms = 30
    const key = later(() => { waiting.delete(key); fn(...rest) }, ms)
    if (long) waiting.set(key, fn)
    return key
  }
  const drop = window.clearTimeout.bind(window)
  window.clearTimeout = key => { waiting.delete(key); drop(key) }
  window.nap = () => { hurry = performance.now() + 600; for (const [key, fn] of [...waiting]) { drop(key); waiting.delete(key); fn() } }
  window.grab = on => { Math.random = on === undefined ? random : () => on ? .001 : .999 }
  window.painted = 0
  const gl = window.WebGL2RenderingContext?.prototype, draw = gl?.drawElements
  if (gl) gl.drawElements = function (...a) { window.painted++; return draw.apply(this, a) }
}

const pair = $('#pair'), pets = []
for (const [kind, title] of [['3d', '3D 原型'], ['svg', '旧的平面猫']]) {
  const column = document.createElement('section')
  column.innerHTML = '<h2>' + title + '<span></span></h2><div class="chat"><div class="composer"><textarea placeholder="在这里打字试试" aria-label="' + title + '输入框"></textarea><div class="pet"><div class="hit"></div></div></div></div><div class="stage"><i></i></div>'
  pair.append(column)
  const stage = column.querySelector('.stage'), box = column.querySelector('.pet'), composer = column.querySelector('.composer')
  column.note = column.querySelector('h2 span')
  for (const big of [true, false]) {
    const pet = { id: pets.length, kind, big, stage, box, composer, column, frame: document.createElement('iframe'), left: 0, lift: 0, ready: false }
    pet.frame.title = title + (big ? '放大' : '原尺寸')
    pets.push(pet)
    if (big) stage.append(pet.frame); else box.prepend(pet.frame)
  }
}
const chats = pets.filter(p => !p.big), width = () => chats[0].composer.clientWidth
let zoom = 4, morning, doing = 'idle'

window.fromPet = (id, message) => {
  const pet = pets[id], reply = result => pet.frame.contentWindow.deliver({ jsonrpc: '2.0', id: message.id, result })
  if (message.method === 'ui/initialize') reply({ protocolVersion: message.params.protocolVersion, hostInfo: { name: 'demo', version: '1' }, hostCapabilities: { serverTools: {} }, hostContext: context() })
  else if (message.method === 'ui/notifications/initialized') { pet.ready = true; setTimeout(() => layout(pet), 30) }
  else if (message.method === 'tools/call') {
    if (message.params.arguments.operation === 'morning') morning = new Date().toDateString()
    reply({ content: [{ type: 'text', text: JSON.stringify({ state: { value: cat, morning } }) }] })
  }
  else if (message.type === 'cindy:pet-position') {
    // Cindy moves the frame in its next animation frame.
    cancelAnimationFrame(pet.next)
    pet.next = requestAnimationFrame(() => {
      if (drag) return
      place(pet, message.left, message.lift ?? 0)
      if (message.settled) send(pet, { kind: 'land', left: message.left })
    })
  }
}
const context = () => ({ theme: dark ? 'dark' : 'light', locale: 'zh-CN', cindy: { window: { visible: true } } })
function send(pet, event) { if (pet.ready) pet.frame.contentWindow.deliver({ type: 'cindy:composer-pet', version: 1, event }) }
const all = event => pets.forEach(p => send(p, event))
function task(state) { doing = state; all({ kind: 'activity', state }) }
/** Work for so long, then this. */
function after(ms, state) { task('idle'); setTimeout(() => task('running'), 60); setTimeout(() => { pets.forEach(p => p.frame.contentWindow.skip(ms)); task(state) }, 1700) }
function layout(pet) {
  send(pet, { kind: 'layout', width: W, height: H, left: pet.left, lift: pet.lift, maxLeft: width() - W, minDragLeft: -30, maxDragLeft: width() - W + 30, minLift: -20, maxLift: 130, overhang: H - LEDGE, composerHeight: 76, activity: doing, reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches })
}
function place(pet, left, lift) {
  pet.left = left; pet.lift = lift
  // The large view is a camera that stays on the cat. The ledge moves instead.
  if (pet.big) pet.stage.querySelector('i').style.top = (LEDGE + lift + BIG_TOP) * zoom + 'px'
  else pet.box.style.transform = 'translate(' + left + 'px,' + -lift + 'px)'
}
const BIG_TOP = 4
function resize() {
  for (const p of pets) if (p.big) {
    const w = p.stage.clientWidth
    zoom = Math.min(4.4, w / W)
    p.stage.style.height = (H + BIG_TOP) * zoom + 'px'
    p.frame.style.transform = 'translate(' + (w - W * zoom) / 2 + 'px,' + BIG_TOP * zoom + 'px) scale(' + zoom + ')'
  }
  for (const p of pets) { place(p, clamp(p.left || width() * .3, 0, width() - W), p.lift); layout(p) }
}
function load() {
  for (const p of pets) {
    p.ready = false
    p.frame.srcdoc = data.pages[p.kind].replace('<head>', '<head><script>devicePixelRatio *= ' + (p.big ? Math.ceil(zoom) : 1) + ';(' + shim + ')(' + p.id + ')</' + 'script>').replace('@modelcontextprotocol/ext-apps', data.sdk)
  }
}

// ————— Pointer —————
let drag = null, press = null, inside = false, lastTap = 0, last = null
/** Where a pointer is, in the coordinates of the 88 × 84 page it is aiming at. */
function local(event) {
  for (const p of pets) {
    const zone = (p.big ? p.stage : p.composer.parentElement).getBoundingClientRect()
    if (event.clientX < zone.left || event.clientX > zone.right || event.clientY < zone.top || event.clientY > zone.bottom) continue
    const box = p.frame.getBoundingClientRect(), k = p.big ? zoom : 1
    return { x: (event.clientX - box.left) / k, y: (event.clientY - box.top) / k, k, p }
  }
  return null
}
addEventListener('pointermove', event => {
  if (press) { motion(event); return }
  if (script) return
  const at = local(event)
  if (!at) { if (inside) { inside = false; all({ kind: 'leave' }) } return }
  all({ kind: inside ? 'pointer' : 'enter', x: at.x, y: at.y }); inside = true
})
document.documentElement.addEventListener('pointerleave', () => { if (inside && !press) { inside = false; all({ kind: 'leave' }) } })
addEventListener('pointerdown', event => {
  const at = local(event)
  if (!at || event.button || event.target.closest('textarea') || at.x < 20 || at.x > 70 || at.y < 16 || at.y > 66) return
  event.preventDefault(); stopScript()
  press = { ...at, cx: event.clientX, cy: event.clientY, left: at.p.left, lift: at.p.lift }
  event.target.setPointerCapture?.(event.pointerId)
  all({ kind: 'down', x: at.x, y: at.y })
})
function motion(event) {
  const dx = (event.clientX - press.cx) / press.k, dy = (event.clientY - press.cy) / press.k
  if (!drag) {
    if (Math.hypot(dx, dy) * press.k < SLOP) return
    begin(press.x, press.y, press.left, press.lift)
  }
  drag.left = clamp(press.left + dx, -30, width() - W + 30); drag.lift = clamp(press.lift - dy, -20, 130)
}
function begin(x, y, left, lift) {
  drag = { x, y, left, lift, raf: 0 }
  all({ kind: 'dragstart', left, lift, x, y })
  const step = () => { if (!drag) return; follow(); drag.raf = requestAnimationFrame(step) }
  drag.raf = requestAnimationFrame(step)
}
function follow() { for (const p of pets) { place(p, drag.left, drag.lift); send(p, { kind: 'drag', left: drag.left, lift: drag.lift, x: drag.x, y: drag.y }) } }
function release() {
  follow(); cancelAnimationFrame(drag.raf)
  const { left, lift, x, y } = drag
  drag = null
  all({ kind: 'drop', left, lift, x, y })
}
function up() {
  if (!press) return
  const { x, y } = press, dragged = !!drag
  press = null
  if (dragged) { release(); return }
  tap(x, y)
}
function tap(x, y) {
  all({ kind: 'up', x, y })
  const now = performance.now()
  all({ kind: now - lastTap < 320 ? 'doubletap' : 'tap', x, y }); lastTap = now
}
addEventListener('pointerup', up); addEventListener('pointercancel', up)

// ————— Typing —————
const ruler = document.createElement('canvas').getContext('2d'), fields = $$('textarea')
function typed(field) {
  ruler.font = getComputedStyle(field).font
  const line = field.value.slice(0, field.selectionStart).split('\n').pop()
  all({ kind: 'typing', caret: 19 + ruler.measureText(line).width % (width() - 38) })
}
fields.forEach(f => f.addEventListener('input', () => { for (const o of fields) if (o !== f) o.value = f.value; typed(f) }))

// ————— Scripted demos —————
let script = 0
function stopScript() { cancelAnimationFrame(script); script = 0; if (drag && !press) release() }
function play(ms, step, done) {
  cancelAnimationFrame(script)
  const start = performance.now()
  const run = now => { const t = (now - start) / ms; if (t >= 1) { script = 0; done?.(); return } step(Math.max(0, t)); script = requestAnimationFrame(run) }
  script = requestAnimationFrame(run)
}
const roll = on => pets.forEach(p => p.frame.contentWindow.grab(on))
function carry(ms, path, grab) {
  const p = chats[0], left = p.left, room = width() - W, way = left > room / 2 ? -1 : 1
  roll(grab)
  all({ kind: 'down', x: 44, y: 34 }); begin(44, 34, left, 0)
  play(ms, t => { const [dx, lift] = path(t); drag.left = clamp(left + dx * way, 0, room); drag.lift = lift }, () => { release(); setTimeout(() => roll(), 50) })
}
const ease = t => t * t * (3 - 2 * t)
function hover(x, y, ms) { all({ kind: 'leave' }); all({ kind: 'enter', x, y }); setTimeout(() => all({ kind: 'leave' }), ms + 1800) }
const acts = {
  orbit() { inside = true; play(5200, t => { const a = t * Math.PI * 2; all({ kind: 'pointer', x: 44 + Math.sin(a) * 125, y: 44 + Math.cos(a) * 88 }) }, () => setTimeout(() => { if (!script) all({ kind: 'leave' }); inside = false }, 1600)) },
  tap() { all({ kind: 'enter', x: 30, y: 38 }); tap(30, 38) },
  double() { tap(40, 38); tap(40, 38) },
  tail() { tap(62, 62) },
  stretch() { hover(32, 60, 420) },
  wave() { all({ kind: 'enter', x: 44, y: 40 }); setTimeout(() => { all({ kind: 'leave' }); setTimeout(() => { all({ kind: 'enter', x: 50, y: 40 }); setTimeout(() => all({ kind: 'leave' }), 1400) }, 700) }, 60) },
  pat() { all({ kind: 'enter', x: 40, y: 20 }); tap(30, 22) },
  swing() { carry(2600, t => [Math.sin(t * Math.PI * 4) * 46 * (1 - t * .4) + 50 * t, 78 * ease(Math.min(1, t * 4))], false) },
  grip() { carry(900, t => [50 * ease(t), 120 * ease(Math.min(1, t * 1.6))], true) },
  nap() { all({ kind: 'leave' }); inside = false; pets.forEach(p => p.frame.contentWindow.nap()) },
  type() {
    const text = '今天想和你聊聊这只小猫'
    fields.forEach(f => { f.value = '' })
    let n = 0
    play(text.length * 130 + 60, t => { const k = Math.min(text.length, Math.floor(t * (text.length + .5))); if (k > n) { n = k; fields.forEach(f => { f.value = text.slice(0, k); f.selectionStart = k }); typed(fields[0]) } })
  },
  ponder() { pets.forEach(p => p.frame.contentWindow.skip(15000)); acts.type() },
  think() { const p = chats[0]; task('running'); all({ kind: 'status', status: { state: 'waiting', x: p.left - 60, y: -70 } }); setTimeout(() => { pets.forEach(p => send(p, { kind: 'status' })); task('idle') }, 4200) },
  chase() { for (let i = 0; i < 3; i++) setTimeout(() => tap(52, 56), i * 140) },
  belly() { all({ kind: 'down', x: 44, y: 45 }); play(14000, () => {}, () => tap(44, 45)) },
  begin() { task('idle'); setTimeout(() => task('running'), 60) },
  ask() { after(20000, 'waiting') },
  fail() { after(20000, 'failed') },
  noted() { after(0, 'idle') },
  done() { after(60000, 'idle') },
  triumph() { after(6 * 60000, 'idle') },
  morning() {
    const at = hour => pets.forEach(p => p.frame.contentWindow.oclock(hour))
    morning = undefined
    // The page reads what is saved at most once a second.
    setTimeout(() => all({ kind: 'enter', x: 80, y: 30 }), 1100)
    setTimeout(() => { at(8); all({ kind: 'pointer', x: 81, y: 30 }); at() }, 1300)
    setTimeout(() => all({ kind: 'leave' }), 3700)
  },
  groom() { all({ kind: 'enter', x: 40, y: 58 }); tap(38, 57) },
}
$('#acts').addEventListener('click', event => { const a = event.target.dataset.a; if (a) { stopScript(); acts[a]() } })
window.demo = { acts, pets, all, send, tap } // for the recording script

// ————— Looks —————
function dress() {
  $('#fur').value = cat.fur; $('#eyes').value = cat.eyes; $('#pattern').value = cat.pattern; $('#collar').value = cat.collar
  $$('.coat').forEach((b, i) => b.setAttribute('aria-pressed', String(Object.entries(data.presets[i]).every(([k, v]) => cat[k] === v))))
}
function changed() {
  dress()
  clearTimeout(changed.timer)
  // Pages read the profile again when the pointer enters, at most once a second.
  const poke = () => { if (drag || script) return; all({ kind: 'enter', x: 44, y: 44 }); if (!inside) all({ kind: 'leave' }) }
  poke(); changed.timer = setTimeout(poke, 1050)
}
data.presets.forEach((preset, i) => {
  const b = document.createElement('button')
  b.className = 'coat'; b.title = ['黑猫', '橘猫', '白猫', '奶牛猫', '三花猫'][i]; b.setAttribute('aria-label', b.title)
  b.style.setProperty('--a', preset.fur); b.style.setProperty('--b', preset.eyes)
  b.onclick = () => { cat = { ...cat, ...preset }; changed() }
  $('#coats').append(b)
})
for (const key of ['fur', 'eyes', 'pattern', 'collar']) $('#' + key).addEventListener('input', event => { cat = { ...cat, [key]: event.target.value }; changed() })
function theme(next) {
  dark = next; document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  $$('#theme button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.v === 'dark') === dark)))
  for (const p of pets) { p.frame.style.colorScheme = dark ? 'dark' : 'light'; if (p.ready) p.frame.contentWindow.deliver({ jsonrpc: '2.0', method: 'ui/notifications/host-context-changed', params: context() }) }
}
$('#theme').addEventListener('click', event => { if (event.target.dataset.v) theme(event.target.dataset.v === 'dark') })
$('#size').onclick = ({ currentTarget: button }) => {
  const on = button.getAttribute('aria-pressed') !== 'true'
  button.setAttribute('aria-pressed', String(on))
  for (const p of pets) if (p.kind === '3d') p.frame.contentDocument.documentElement.dataset.size = on ? '1.18' : ''
  all({ kind: 'pointer', x: 44, y: 44 }); if (!inside) all({ kind: 'leave' })
}

let before = 0
setInterval(() => {
  const n = chats[0].frame.contentWindow.painted ?? 0
  pets[0].column.note.textContent = '每秒重画 ' + Math.max(0, n - before) + ' 次'; before = n
}, 1000)
addEventListener('resize', resize)
theme(location.hash === '#dark' || (!location.hash && matchMedia('(prefers-color-scheme: dark)').matches))
dress(); resize(); load()
