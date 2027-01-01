// Pictures and moving pictures of the cat and the dog, from the development page with a clock of its own. PET=sheep does the sheep.
// node tests/pets.mjs [out] [name...], after a build. Needs ffmpeg.
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const pet = process.env.PET ?? 'dog', dist = resolve(import.meta.dirname, '../dist'), [to, ...only] = process.argv.slice(2), out = resolve(to ?? resolve(dist, pet)), wanted = name => !only.length || only.includes(name)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 700, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'no-preference' }), errors = []
page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
await page.addInitScript(() => {
  let now = 1000, id = 0, seed = 7, frames = new Map()
  const timers = new Map()
  performance.now = () => now; Math.random = () => (seed = seed*16807%2147483647)/2147483647
  window.requestAnimationFrame = fn => { frames.set(++id, fn); return id }; window.cancelAnimationFrame = key => frames.delete(key)
  window.setTimeout = (fn, ms = 0, ...args) => { timers.set(++id, [now+ms, () => fn(...args)]); return id }; window.clearTimeout = key => timers.delete(key)
  window.reseed = () => { seed = 7 }
  // The stage hears of tasks and naps from an observer, which needs a moment of its own.
  window.step = async ms => {
    now += ms
    for (const [key, [at, fn]] of [...timers]) if (at <= now) { timers.delete(key); fn() }
    const due = [...frames.values()]; frames = new Map(); for (const fn of due) fn(now)
    await Promise.resolve()
  }
})
await page.goto(pathToFileURL(resolve(dist, 'cat3d/pets.html')).href)
await page.evaluate(() => {
  const size = document.createElement('style'); document.head.append(size)
  const LEDGE = 17 // CSS pixels of the chat below the ledge
  window.shades = dark => dark ? ['#1f2028', '#282931', '#3b3c46', '#a5a3ae'] : ['#f6f5f2', '#ebeae6', '#deddd8', '#6b6972']
  /** One pet alone, at exactly `scale` device pixels per CSS pixel of the chat. */
  window.pose = (kind, scale, dog, dark) => {
    show(kind); look({ dog, dark }); const w = 38*scale/devicePixelRatio
    size.textContent = `.big{--size:${w}px !important;width:${w*2.9}px;height:${w*3}px}`; dispatchEvent(new Event('resize'))
  }
  /** Quiet again after whatever it did last, then `deed`, a deed of the page or `task-` and the state of a task. */
  window.play = async deed => {
    const { el, stage } = pets.find(p => !p.box.hidden)
    reseed(); work('idle'); act('noted'); for (let n = 0; n < 480; n++) await step(16)
    if (/^(dream|shake|rouse|keyWake|sleep)$/.test(deed)) { act('sleep'); for (let n = 0; n < 260; n++) await step(16) }
    stage.leave()
    if (deed.startsWith('task-')) work(deed.slice(5)); else if (deed !== 'sleep') act(deed)
    await Promise.resolve(); return el
  }
  window.photo = (pen, dark, x, y, w, h, scale, title) => {
    const { el } = pets.find(p => !p.box.hidden), canvas = el.parentElement.querySelector('canvas'), box = el.getBoundingClientRect(), room = canvas.getBoundingClientRect(), k = devicePixelRatio
    const [page, floor, line, ink] = shades(dark), ledge = y+h-LEDGE*scale
    for (const [color, top, tall] of [[page, y, h], [floor, ledge, y+h-ledge], [line, ledge, Math.max(1, scale/3)]]) { pen.fillStyle = color; pen.fillRect(x, top, w, tall) }
    pen.save(); pen.beginPath(); pen.rect(x, y, w, h); pen.clip()
    pen.drawImage(canvas, Math.round(x+w/2-20*scale-(box.x-room.x)*k), Math.round(ledge-(box.bottom-room.y)*k)); pen.restore()
    if (title) { pen.fillStyle = ink; pen.font = '500 24px -apple-system, "PingFang SC"'; pen.fillText(title, x+18, y+38) }
  }
})
const save = (name, url) => writeFileSync(resolve(out, name+'.png'), Buffer.from(url.split(',')[1], 'base64'))

/** Cells: { kind, dog, dark, title, deed, at }. Without `at` it is the moment that looks least like sitting still. */
async function sheet(name, cells, { columns = 4, w = 270, h = 280, scale = 4 } = {}) {
  cells = cells.map(cell => ({ kind: pet, ...cell }))
  if (!wanted(name)) return
  save(name, await page.evaluate(async ([cells, columns, w, h, scale]) => {
    const canvas = () => { const it = document.createElement('canvas'); it.width = w; it.height = h; return it.getContext('2d', { willReadFrequently: true }) }
    const to = document.createElement('canvas'), pen = to.getContext('2d'); to.width = columns*w; to.height = Math.ceil(cells.length/columns)*h
    for (const [i, { kind, dog = {}, dark = false, title, deed, at }] of cells.entries()) {
      const x = i%columns*w, y = Math.floor(i/columns)*h
      pose(kind, scale, dog, dark)
      if (!deed) { await play('noted'); for (let n = 0; n < 240; n++) await step(16); photo(pen, dark, x, y, w, h, scale, title); continue }
      const probe = canvas(), rest = (photo(probe, dark, 0, 0, w, h, scale), probe.getImageData(0, 0, w, h).data)
      await play(deed); let most = -1
      for (let t = 0; t < (at ?? 3000); t += 16) {
        await step(16)
        if (at || t % 96) continue
        photo(probe, dark, 0, 0, w, h, scale); const data = probe.getImageData(0, 0, w, h).data
        let differ = 0; for (let p = 0; p < data.length; p += 16) differ += Math.abs(data[p]-rest[p]) > 24
        if (differ > most) { most = differ; photo(pen, dark, x, y, w, h, scale, title) }
      }
      if (at) photo(pen, dark, x, y, w, h, scale, title)
    }
    return to.toDataURL()
  }, [cells, columns, w, h, scale]))
}
// Where the biggest change is not the telling one.
const telling = { 舔鼻子: 850, 哈欠: 600, 追尾巴: 900, 落下: 500 }
const all = (await page.evaluate(() => groups)).map(([, deeds]) => deeds.map(([title, deed]) => ({ title, deed, at: telling[title] })))
const states = [['干活中', 'task-running', 700], ['等确认', 'task-waiting', 1150], ['失败', 'task-failed', 2600], ['完成', 'task-done', 700]]
await sheet('actions-1', [...all[0], ...all[1]])
await sheet('actions-2', all[2])
await sheet('actions-3', [...all[3], { title: '睡着', deed: 'sleep', at: 1500 }, ...all[4], ...all[5], ...states.map(([title, deed, at]) => ({ title, deed, at }))])
for (const dark of [false, true]) await sheet(dark ? 'states-dark' : 'states', ['cat', pet].flatMap(kind => states.map(([title, deed, at]) => ({ kind, dark, title: kind === 'cat' ? title : '', deed, at }))))
if (pet === 'sheep') {
  const wool = [['#f6ead8', '#5b4643'], ['#f6ead8', '#e8bb9a'], ['#d9a772', '#fbeede'], ['#a9c4e0', '#3f4257']], names = { none: '没有角', buds: '小角', curled: '盘角' }
  for (const dark of [false, true]) await sheet(dark ? 'parts-dark' : 'parts', Object.entries(names).flatMap(([sheepHorns, title]) => wool.map(([sheepWool, sheepFace]) => ({ title, dark, dog: { sheepHorns, sheepWool, sheepFace } }))))
} else {
const parts = await page.evaluate(() => Object.entries(parts).map(([key, [kinds, names]]) => kinds.map((kind, i) => ({ title: names[i], dog: { [key]: kind } }))))
await sheet('parts', parts.flat())
// What comes out of putting them together.
const mixed = [
  ['大垂耳 + 眼圈', {}], ['小立耳 + 白脸', { dogEars: 'small', dogTail: 'curl', dogPattern: 'mask', dogFur: '#dc8a48', dogAccent: '#dc8a48' }],
  ['卷毛耳 + 蓬蓬头', { dogEars: 'woolly', dogTail: 'pompon', dogHair: 'curls', dogPattern: 'solid', dogFur: '#f9eee0', dogAccent: '#fdf4e6' }], ['大垂耳 + 斑点', { dogPattern: 'spots', dogFur: '#f9eee0', dogAccent: '#2f2a30' }],
  ['半折耳 + 花嘴', { dogEars: 'button', dogTail: 'plume', dogPattern: 'muzzle', dogFur: '#e3c79c', dogAccent: '#2f2a30' }], ['长垂耳 + 花背', { dogEars: 'long', dogTail: 'thin', dogPattern: 'saddle', dogFur: '#dc8a48', dogAccent: '#2f2a30' }],
  ['小立耳 + 呆毛 + 白脸', { dogEars: 'small', dogTail: 'curl', dogHair: 'tuft', dogPattern: 'mask', dogFur: '#2f2a30', dogAccent: '#d9995a' }], ['大立耳 + 大花', { dogEars: 'tall', dogTail: 'plume', dogPattern: 'patches', dogFur: '#fdf4e6', dogAccent: '#5d6675' }],
  ['圆耳 + 白鼻梁', { dogEars: 'round', dogTail: 'short', dogPattern: 'blaze', dogFur: '#8a8f9d', dogAccent: '#5d6675' }], ['小折耳 + 白鼻梁', { dogEars: 'short', dogTail: 'curl', dogPattern: 'blaze', dogFur: '#a9714a', dogAccent: '#64402e' }],
  ['大垂耳 + 蓬蓬头', { dogHair: 'curls', dogPattern: 'solid', dogFur: '#d9995a', dogAccent: '#a9592f' }], ['半折耳 + 呆毛 + 大花', { dogEars: 'button', dogTail: 'plume', dogHair: 'tuft', dogPattern: 'patches', dogFur: '#fdf4e6', dogAccent: '#a9592f' }],
].map(([title, dog]) => ({ title, dog }))
for (const dark of [false, true]) await sheet(dark ? 'mixed-dark' : 'mixed', mixed.map(cell => ({ ...cell, dark })))
}

// ————— Moving pictures —————
const MS = 30
async function film(name, deed, ms, { dark = false, dog = {}, scale = 8, w = 74, h = 66 } = {}) {
  if (!wanted(name)) return
  const frames = resolve(out, 'frames'); rmSync(frames, { recursive: true, force: true }); mkdirSync(frames)
  const shots = await page.evaluate(async ([pet, deed, ms, dark, dog, scale, w, h, MS]) => {
    const list = [], to = document.createElement('canvas'), pen = to.getContext('2d'); to.width = w*scale; to.height = h*scale
    pose(pet, scale, dog, dark); await play(deed)
    for (let t = 0; t < ms; t += MS) { await step(MS); photo(pen, dark, 0, 0, to.width, to.height, scale); list.push(to.toDataURL()) }
    return list
  }, [pet, deed, ms, dark, dog, scale, w, h, MS])
  shots.forEach((url, i) => writeFileSync(resolve(frames, String(i).padStart(3, '0')+'.png'), Buffer.from(url.split(',')[1], 'base64')))
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-framerate', '100/3', '-i', resolve(frames, '%03d.png'), '-vf', 'split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=none', '-loop', '0', resolve(out, name+'.gif')])
  rmSync(frames, { recursive: true })
}
const [belly] = all[0].filter(({ title }) => title === '长按翻肚皮'), [held] = all[1]
await film('wag', 'cheek!', 2600)
await film('wag-actual-size', 'cheek!', 2600, { scale: 2, w: 120 })
await film('running', 'task-running', 9000)
await film('waiting', 'task-waiting', 4200)
await film('failed', 'task-failed', 4200)
await film('party', 'triumph', 5600)
await film('party-dark', 'triumph', 5600, { dog: pet === 'sheep' ? { sheepHorns: 'buds', sheepWool: '#3d3943', sheepFace: '#dcb497' } : { dogEars: 'small', dogTail: 'curl', dogHair: 'tuft', dogPattern: 'mask', dogFur: '#2f2a30', dogAccent: '#d9995a' }, dark: true })
await film('chase', 'chase', 2700)
await film('lick', 'lick', 1800)
await film('belly', belly.deed, 11500)
await film('held', held.deed, 5600, { h: 76 })
await browser.close()
if (errors.length) throw new Error(errors.join('\n'))
console.log('PASS', out)
