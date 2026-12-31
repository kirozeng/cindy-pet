// node promo/render.mjs zh|en|dog|fish|fish-zh [seconds,seconds,…]   With times it only takes stills.
import { chromium } from 'playwright-core'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
const root = resolve(import.meta.dirname, '..'), out = resolve(root, 'dist/promo'), [film = 'en', stills] = process.argv.slice(2)
await mkdir(out, { recursive: true })
const { presets } = await import('../profile.ts'), { species, wornBy } = await import('../cat3d/fish.ts')
// In the chat a fish has half the detail. Eight times as large its edges would show.
const fine = page => { const [half, ...more] = page.match(/>1\.5\?1:\.55/g) ?? []; if (!half || more.length) throw new Error('the detail of the fish is somewhere else now'); return page.replace(half, '>0?1:1') }
const scenes = ['dog', 'fish'].find(name => film.startsWith(name)) ?? 'cat'
const data = JSON.stringify({ film, presets, species: Object.fromEntries(Object.entries(species).map(([name, outfit]) => [name, wornBy(outfit)])), copy: JSON.parse(await readFile(resolve(import.meta.dirname, 'copy.json'))), page: fine(await readFile(resolve(root, 'dist/official/pet.html'), 'utf8')),
  sdk: 'data:text/javascript;base64,' + await readFile(resolve(root, 'node_modules/@modelcontextprotocol/ext-apps/dist/src/app-with-deps.js'), 'base64') }).replaceAll('<', '\\u003c')
const html = (await readFile(resolve(import.meta.dirname, 'stage.html'), 'utf8')).replace('__DATA__', () => data)
  .replace('__SCRIPT__', await Promise.all(['film.js', scenes + '.js'].map(name => readFile(resolve(import.meta.dirname, name), 'utf8'))).then(list => () => list.join('\n').replace(/<\/script/gi, '<\\/script')))
await writeFile(resolve(out, 'film.html'), html)
const browser = await chromium.launch({ channel: 'chrome', args: ['--force-color-profile=srgb', '--max-active-webgl-contexts=32'] }), page = await browser.newPage({ viewport: { width: 1080, height: 1080 } })
page.on('pageerror', e => console.log('ERR', e.message))
await page.goto('file://' + resolve(out, 'film.html')); await page.waitForTimeout(1500)
await page.evaluate(() => film.warm(1500))
if (!await page.evaluate(() => film.ready())) throw new Error('a pet did not connect')
const total = Math.round(await page.evaluate(() => film.duration) * 60), wanted = stills?.split(',').map(s => Math.round(s * 60))
const encoder = wanted ? null : spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', '60', '-i', '-',
  '-vf', 'scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', resolve(out, `picture-${film}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] })
for (let n = 0; n < total; n++) {
  await page.evaluate(n => film.frame(n), n)
  if (wanted) { if (wanted.includes(n)) await page.screenshot({ path: resolve(out, `still-${film}-${String(n).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 80 }); if (n >= Math.max(...wanted)) break; continue }
  if (!encoder.stdin.write(await page.screenshot({ type: 'jpeg', quality: 97 }))) await new Promise(r => encoder.stdin.once('drain', r))
}
const { bar, marks } = await page.evaluate(() => ({ bar: film.bar, marks: film.marks }))
if (wanted) console.log(JSON.stringify(marks.filter(m => !["key","paddle"].includes(m[0])).map(([n, t]) => n+" "+t.toFixed(2)).join(", ")))
await browser.close()
if (encoder) {
  const closed = new Promise(r => encoder.on('close', r)); encoder.stdin.end(); await closed
  await writeFile(resolve(out, `marks-${film}.json`), JSON.stringify({ bar, seconds: total / 60, marks }))
  await import('./music.mjs')
}
