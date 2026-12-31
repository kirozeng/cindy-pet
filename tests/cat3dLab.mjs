// Shared bench for the 3D cat: real pet pages in iframes behind a minimal v1 host.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
import { chromium } from 'playwright-core'
import { spy } from './spy.mjs'
export const dist = resolve(import.meta.dirname, '../dist')
const sdk = readFileSync(createRequire(import.meta.url).resolve('@modelcontextprotocol/ext-apps/app-with-deps')).toString('base64')
export const pages = {
  '3d': () => readFileSync(resolve(dist, 'official/pet.html'), 'utf8'),
}
/** cells: [{kind, zoom, profile, dark}] laid out in columns. The cat believes it is `hour` o’clock. */
export async function lab(cells, { columns = 4, cell = 88, dpr = 2, headless = true, clock = false, live = false, webgl = true, hour = 15 } = {}) {
  const browser = await chromium.launch({ headless, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }) })
  const rows = Math.ceil(cells.length / columns), zoom = cell / 88
  const page = await browser.newPage({ deviceScaleFactor: dpr, viewport: live ? { width: 700, height: 420 } : { width: columns * cell, height: Math.max(60, Math.round(rows * cell * 84 / 88)) }, reducedMotion: 'no-preference' })
  const errors = []
  page.on('pageerror', e => { errors.push(e.message); console.error('page', e.message.slice(0, 400)) })
  const noise = [] // anything the console would show a user
  page.on('console', m => { if ((['error', 'warning'].includes(m.type()) || m.text().startsWith('Ignoring non-JSON-RPC')) && !/GL Driver Message/.test(m.text())) { noise.push(m.text()); console.error('console', m.text().slice(0, 1200)) } })
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><style>body{margin:0;background:#888}#grid{display:grid;grid-template-columns:repeat(' + columns + ',' + cell + 'px)}.c{position:relative;height:' + cell * 84 / 88 + 'px;' + (live ? '' : 'overflow:hidden') + '}#grid{' + (live ? 'padding:200px 0 0 260px' : '') + '}.c.dark{background:#20222b}.c.light{background:#f6f5f2}.c i{position:absolute;left:0;right:0;bottom:0;height:' + 24 * zoom + 'px;border-top:1px solid #8886;background:#8882}iframe{border:0;position:absolute;left:0;top:0;width:88px;height:84px;transform-origin:0 0;transform:scale(' + zoom + ')}</style><div id=grid></div>' })
    const cellOf = cells[Number(url.searchParams.get('i'))]
    const html = pages[cellOf.kind ?? '3d']().replace('@modelcontextprotocol/ext-apps', 'data:text/javascript;base64,' + sdk)
      .replace('<head>', '<head><script>devicePixelRatio *= ' + (cellOf.zoom === 0 ? 1 : zoom) + ';Date.prototype.getHours = () => ' + hour + '</script>' + spy + (webgl ? '' : '<script>noWebGL(true)</script>')) // sharp when scaled up
    return route.fulfill({ contentType: 'text/html; charset=utf-8', body: html })
  })
  if (clock) await page.clock.install({ time: 1_800_000_000_000 })
  await page.goto('http://pet.test/')
  await page.evaluate(([cells, zoom_]) => {
    const frames = window.frames_ = cells.map((c, i) => {
      const box = document.createElement('div'); box.className = 'c ' + (c.dark ? 'dark' : 'light')
      box.append(document.createElement('i'))
      const f = document.createElement('iframe'); f.src = '/pet?i=' + i; f.style.colorScheme = c.dark ? 'dark' : 'light'
      box.append(f); document.querySelector('#grid').append(box); return f
    })
    window.cells_ = cells; window.calls = []; window.posts = cells.map(() => []); window.shown = cells.map(() => [])
    window.state = cells.map(() => ({ left: 100, lift: 0 }))
    const last = cells.map(() => ({}))
    window.send = (i, event) => { if (event.kind === 'layout') last[i] = event; if (event.kind === 'activity') last[i].activity = event.state; frames[i].contentWindow.postMessage({ type: 'cindy:composer-pet', version: 1, event }, '*') }
    window.layout = (i, more = {}) => window.send(i, { kind: 'layout', width: 88, height: 84, left: 100, maxLeft: 600, minDragLeft: -200, maxDragLeft: 900, minLift: -40, maxLift: 500, overhang: 24, composerHeight: 100, activity: 'idle', reducedMotion: false, ...more })
    window.addEventListener('message', ({ source, data }) => {
      const i = frames.findIndex(f => f.contentWindow === source); if (i < 0) return
      const c = cells[i], reply = result => source.postMessage({ jsonrpc: '2.0', id: data.id, result }, '*')
      if (data.method === 'ui/initialize') reply({ protocolVersion: data.params.protocolVersion, hostInfo: { name: 'lab', version: '1' }, hostCapabilities: { serverTools: {} }, hostContext: { theme: c.dark ? 'dark' : 'light', locale: 'zh-CN', cindy: { window: { visible: true } } } })
      else if (data.method === 'tools/call') {
        const { operation } = data.params.arguments; window.calls.push(data.params.arguments)
        if (operation === 'morning') c.morning = new Date().toDateString()
        reply({ content: [{ type: 'text', text: JSON.stringify({ state: { value: c.profile ?? {}, morning: c.morning } }) }] })
      }
      else if (data.type === 'cindy:pet-visibility') {
        // Cindy sends a pet that shows itself again a layout.
        if (data.visible && window.shown[i].at(-1) === false) window.send(i, { ...last[i], ...window.state[i] })
        window.shown[i].push(data.visible)
      }
      else if (data.type === 'cindy:pet-position') {
        window.posts[i].push({ at: performance.now(), ...data })
        const s = window.state[i]; s.left = data.left; s.lift = data.lift ?? 0
        if (c.travel !== false && !window.fixed) frames[i].style.translate = (s.left - 100) * zoom_ + 'px ' + -s.lift * zoom_ + 'px'
        if (data.settled) window.send(i, { kind: 'land', left: data.left })
      }
    })
  }, [cells, zoom])
  await page.waitForFunction(() => window.frames_.every(f => f.contentDocument?.querySelector('.winter-mascot')))
  if (clock) await page.clock.pauseAt(1_800_000_060_000)
  const pass = ms => clock ? page.clock.runFor(ms) : page.waitForTimeout(ms)
  await page.waitForTimeout(250); if (clock) await pass(250)
  for (let i = 0; i < cells.length; i++) await page.evaluate(i => window.layout(i), i)
  await page.waitForTimeout(150); await pass(700)
  return { pass, page, browser, errors, noise,
    send: (i, event) => page.evaluate(([i, e]) => window.send(i, e), [i, event]),
    all: event => page.evaluate(e => window.frames_.forEach((_, i) => window.send(i, e)), event),
    inside: (i, fn, arg) => page.frames().find(f => f.url().endsWith('/pet?i=' + i)).evaluate(fn, arg),
    /** Screen point for cat units relative to the ledge origin. */
    at: (x, y) => ({ x: 25 + 18.1 + x * 38 / 86, y: 60 - y * 38 / 86 }) }
}
