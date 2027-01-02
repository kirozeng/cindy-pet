// The 3D wardrobe as the official package ships it, on an isolated origin. No host connection.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { spy } from './spy.mjs'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { lookOf } from '../cat3d/look.ts'
import { collars, presets, profile } from '../profile.ts'
const root = resolve(import.meta.dirname, '..'), dir = resolve(root, 'dist/official')
const locales = JSON.parse(await readFile(resolve(root, 'locales.json')))
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
const errors = []

async function open({ locale = 'zh-CN', width = 760, height = 620, webgl = true, data = {} } = {}) {
  const page = await browser.newPage({ viewport: { width, height } }), state = { data: { nickname: '', ...data }, writes: 0 }
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GL Driver Message/.test(m.text())) errors.push(m.text()) })
  await page.addInitScript(spy.replace(/<.?script>/g, ''))
  await page.addInitScript(() => { Date.prototype.getHours = () => 15 }) // at night it would soon sleep, and breathe
  await page.addInitScript(webgl => {
    window.contexts = 0
    const get = HTMLCanvasElement.prototype.getContext, known = new WeakSet()
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      if (type === 'webgl2' && !known.has(this)) { known.add(this); window.contexts++ }
      return get.call(this, type, ...rest)
    }
    if (!webgl) window.noWebGL(true)
  }, webgl)
  await page.route('http://pet.test/**', r => {
    const req = r.request(), path = new URL(req.url()).pathname
    if (path === '/app-context') return r.fulfill({ json: { context: { uiLocale: locale } } })
    if (path === '/kv') {
      if (req.method() === 'GET') return r.fulfill({ json: state.data })
      state.data = req.postDataJSON(); state.writes++; return r.fulfill({ status: 204 })
    }
    return ['/settings.html', '/settings.css', '/settings.js'].includes(path) ? r.fulfill({ path: resolve(dir, path.slice(1)) }) : r.abort()
  })
  await page.goto('http://pet.test/settings.html'); await page.waitForSelector('fieldset:enabled'); await page.waitForTimeout(500)
  return { page, state }
}
const draws = page => page.evaluate(() => window.draws)

// A white cow cat must not look like a plain white one. A dark one keeps its white bib.
const cow = fur => lookOf({ ...presets[3], fur }, false).coat.uPattern
assert.equal(cow('#f9eee0'), 4); assert.equal(cow('#ffffff'), 4); assert.equal(cow(presets[3].fur), 2)

try {
  const { page, state } = await open()
  assert.equal(await page.evaluate(() => window.contexts), 2, 'one context for the cat, one for all the pictures')
  assert.equal(await page.locator('canvas.cat3d').count(), 1); assert.equal(await page.locator('[data-absent], .portrait *').count(), 0)
  assert.equal(await page.locator('canvas.still').count(), 9)

  // Turning changes the picture, is not a tap, and hides the hint.
  const stage = page.locator('.landscape'), box = await stage.boundingBox(), x = box.x+box.width/2, y = box.y+box.height*.55
  const before = await stage.screenshot()
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x+110, y+3, { steps: 10 }); await page.waitForTimeout(120); await page.mouse.up()
  await page.waitForTimeout(700)
  assert(!before.equals(await stage.screenshot()))
  assert.equal(await page.locator('.hint').isVisible(), false)

  // Upwards it is lifted, and comes back down.
  const lift = () => page.locator('.portrait').evaluate(el => parseFloat(el.style.marginBottom) || 0)
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y-90, { steps: 10 }); await page.waitForTimeout(200)
  assert(await lift() > 30)
  await page.mouse.up()
  await page.waitForFunction(() => !parseFloat(document.querySelector('.portrait').style.marginBottom), null, { timeout: 4000 })

  // Held still it shows its belly, a turn or a lift only ever is one, and three quick clicks set it after its tail.
  const reacts = name => page.waitForSelector(`.winter-mascot[data-reaction=${name}]`, { timeout: 1200, state: 'attached' }), lies = () => page.locator('[data-reaction=belly]').count()
  await page.waitForTimeout(1500); await page.mouse.move(x, y); await page.mouse.down(); await reacts('belly'); await page.waitForTimeout(700)
  await page.screenshot({ path: resolve(root, 'dist/cat3d/wardrobe-belly.png') }); await page.mouse.up(); await reacts('upright'); await page.waitForTimeout(1700)
  assert.equal(await page.locator('.winter-mascot[data-reaction], .winter-mascot[data-greeting]').count(), 0, 'the click after a long press counted')
  for (const [dx, dy] of [[60, 2], [0, -60]]) {
    await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(150); await page.mouse.move(x+dx, y+dy, { steps: 6 }); await page.waitForTimeout(600)
    assert.equal(await lies(), 0); await page.mouse.up(); await page.waitForTimeout(1800)
  }
  const fresh = (await open()).page, cat = await fresh.locator('.portrait').boundingBox()
  for (let i = 0; i < 3; i++) { await fresh.mouse.click(cat.x+cat.width*27/38, cat.y+cat.height*33/37, { clickCount: i+1 }); await fresh.waitForTimeout(110) }
  await fresh.waitForSelector('.winter-mascot[data-reaction=chase]', { timeout: 800, state: 'attached' }); await fresh.close()

  // The samples stay as they are, the cat changes, and only saving writes it.
  const face = () => page.locator('.card canvas').nth(5).evaluate(c => c.toDataURL()), was = await face()
  await page.locator('.cards.whole .card').nth(1).click(); await page.waitForTimeout(100)
  assert.equal(await face(), was)
  assert.equal(await page.locator('.cards.whole [aria-pressed=true]').count(), 1)
  await page.fill('#nickname', 'Mai'); assert.equal(state.writes, 0)
  await page.locator('[type=submit]').click(); await page.waitForTimeout(300)
  assert.equal(state.writes, 1); assert.equal(state.data.nickname, 'Mai')

  // Between its idle antics it stands still and paints nothing. In a hidden page it never paints.
  await page.mouse.move(1, 1)
  let still = false
  for (let i = 0; i < 40 && !still; i++) { const n = await draws(page); await page.waitForTimeout(400); still = await draws(page) === n }
  assert(still, 'never comes to rest')
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden' }); Object.defineProperty(document, 'hidden', { value: true }); document.dispatchEvent(new Event('visibilitychange')) })
  await page.waitForTimeout(100)
  const n = await draws(page); await page.waitForTimeout(5000); assert.equal(await draws(page), n, 'paints while hidden')
  await page.close(); console.log('stage OK')

  // The dog has its own cards and its own name. Going back and forth loses nothing and leaves no pictures or contexts behind.
  const both = await open(), pick = name => both.page.getByRole('button', { name, exact: true }).click()
  await both.page.fill('#nickname', 'Mai')
  for (const [ears, name] of [['小立耳', ''], ['长垂耳', '豆豆']]) {
    await pick('小狗'); assert.equal(await both.page.inputValue('#nickname'), name)
    for (const part of [ears, '卷尾', '白鼻梁', '呆毛']) await pick(part)
    await both.page.waitForTimeout(150); assert.equal(await both.page.locator('canvas.still').count(), 24)
    assert.deepEqual(await both.page.locator('.card[aria-pressed=true]').allTextContents(), [ears, '卷尾', '白鼻梁', '呆毛', '不戴'])
    await both.page.fill('#nickname', '豆豆'); await both.page.screenshot({ path: resolve(root, 'dist/cat3d/wardrobe-dog.png') })
    await pick('小猫'); assert.equal(await both.page.inputValue('#nickname'), 'Mai'); assert.equal(await both.page.locator('canvas.still').count(), 9)
  }
  assert.equal(await both.page.locator('canvas.cat3d').count(), 1); assert.equal(await both.page.locator('[data-absent]').count(), 0)
  await pick('小狗'); assert.equal(both.state.writes, 0); await both.page.locator('[type=submit]').click(); await both.page.waitForTimeout(300)
  assert.deepEqual([both.state.data.pet, both.state.data.nickname, both.state.data.dogName, both.state.data.dogEars, both.state.data.dogTail, both.state.data.dogPattern, both.state.data.dogHair], ['dog', 'Mai', '豆豆', 'long', 'curl', 'blaze', 'tuft'])
  await both.page.reload(); await both.page.waitForSelector('.eight'); assert.equal(await both.page.inputValue('#nickname'), '豆豆')
  await both.page.close(); console.log('dog OK')

  // So has the fish, and no collar. The whale is one of the ready-made ones.
  const sea = await open(), choose = name => sea.page.getByRole('button', { name, exact: true }).click(), chosen = () => sea.page.locator('.card[aria-pressed=true]').allTextContents()
  await sea.page.fill('#nickname', 'Mai')
  for (const [name, now] of [['', ['金鱼', '圆滚滚', '大圆眼', '双层裙尾', '小圆鳍', '没有', '肚皮']], ['大蓝', ['蓝鲸', '鲸鱼', '大圆眼', '鲸尾', '没有', '喷水', '肚皮']]]) {
    await choose('小鱼'); assert.equal(await sea.page.inputValue('#nickname'), name); assert.deepEqual(await chosen(), now)
    assert.equal(await sea.page.locator('canvas.still').count(), 37); assert.equal(await sea.page.getByText('铃铛').count(), 0)
    await choose('蓝鲸'); assert.deepEqual(await chosen(), ['蓝鲸', '鲸鱼', '大圆眼', '鲸尾', '没有', '喷水', '肚皮'])
    await sea.page.fill('#nickname', '大蓝'); await sea.page.waitForTimeout(300); await sea.page.screenshot({ path: resolve(root, 'dist/cat3d/wardrobe-fish.png') })
    await choose('小狗'); await choose('小猫'); assert.equal(await sea.page.inputValue('#nickname'), 'Mai'); assert.equal(await sea.page.locator('canvas.still').count(), 9)
  }
  await choose('小鱼'); await sea.page.waitForTimeout(500)
  assert.equal(await sea.page.locator('canvas.cat3d').count(), 1); assert.equal(await sea.page.locator('[data-absent]').count(), 0)
  // It is lifted and turned like the others, and the draft shows at once.
  const pool = await sea.page.locator('.landscape').boundingBox(), px = pool.x+pool.width/2, py = pool.y+pool.height*.52
  await sea.page.mouse.move(px, py); await sea.page.mouse.down(); await sea.page.mouse.move(px, py-70, { steps: 10 }); await sea.page.waitForTimeout(200)
  assert(await sea.page.locator('.portrait').evaluate(el => parseFloat(el.style.marginBottom) > 20)); await sea.page.mouse.up()
  await sea.page.waitForFunction(() => !parseFloat(document.querySelector('.portrait').style.marginBottom), null, { timeout: 4000 })
  await choose('分叉尾'); assert.deepEqual(await chosen(), ['鲸鱼', '大圆眼', '分叉尾', '没有', '喷水', '肚皮']); await choose('鲸尾')
  await choose('慵懒眼'); assert.deepEqual(await chosen(), ['鲸鱼', '慵懒眼', '鲸尾', '没有', '喷水', '肚皮'])
  for (let i = 0; i < 20; i++) { await choose('随机搭配'); const [body, , tail] = (await chosen()).slice(-6); assert.equal(body === '鲸鱼', tail === '鲸尾') }
  await choose('蓝鲸'); assert.equal(sea.state.writes, 0); await sea.page.locator('[type=submit]').click(); await sea.page.waitForTimeout(300)
  assert.deepEqual([sea.state.data.pet, sea.state.data.nickname, sea.state.data.fishName, sea.state.data.fishBody, sea.state.data.fishExtra, sea.state.data.fishColor], ['fish', 'Mai', '大蓝', 'whale', 'spout', '#4d6bfe'])
  await sea.page.reload(); await sea.page.waitForSelector('.seven'); assert.equal(await sea.page.inputValue('#nickname'), '大蓝')
  await sea.page.close(); console.log('fish OK')
  // The lizard keeps its own name and clothes next to the others.
  const third = await open({ data: { ...both.state.data, pet: 'cat' } }), select = name => third.page.getByRole('button', { name, exact: true }).click()
  await select('小蜥蜴'); assert.equal(await third.page.inputValue('#nickname'), '')
  await select('鬃狮蜥'); assert.deepEqual(await third.page.locator('.card[aria-pressed=true]').allTextContents(), ['鬃狮蜥', '鬃狮刺须', '圆瞳', '背刺', '长尖尾', '环纹', '不戴'])
  for (const part of ['竖瞳', '豹纹', '铃铛', '斑纹颜色 #3b3f6e', '眼睛颜色 #77c6ff', '瞳孔颜色 #1f3566']) await select(part)
  await third.page.waitForTimeout(150); assert.equal(await third.page.locator('canvas.still').count(), 18)
  assert.deepEqual(await third.page.locator('.card[aria-pressed=true]').allTextContents(), ['鬃狮刺须', '竖瞳', '背刺', '长尖尾', '豹纹', '铃铛'])
  await third.page.fill('#nickname', '阿绿'); await third.page.screenshot({ path: resolve(root, 'dist/cat3d/wardrobe-lizard.png') })
  await third.page.locator('[type=submit]').click(); await third.page.waitForTimeout(300)
  assert.deepEqual(['pet', 'lizardName', 'lizardHead', 'lizardEyes', 'lizardBack', 'lizardTail', 'lizardPattern', 'lizardSkin', 'lizardMark', 'lizardIris', 'lizardPupil', 'lizardCollar', 'dogName'].map(key => third.state.data[key]), ['lizard', '阿绿', 'dragon', 'slit', 'spikes', 'long', 'leopard', '#e8743a', '#3b3f6e', '#77c6ff', '#1f3566', 'bell', '豆豆'])
  await select('小狗'); assert.equal(await third.page.inputValue('#nickname'), '豆豆')
  await select('小蜥蜴'); assert.equal(await third.page.inputValue('#nickname'), '阿绿')
  assert.equal(await third.page.locator('canvas.cat3d').count(), 1); assert.equal(await third.page.locator('[data-absent]').count(), 0)
  await third.page.close(); console.log('lizard OK')
  // So does the owl, which has no collar.
  const night = await open({ data: { ...third.state.data, pet: 'cat' } }), take = name => night.page.getByRole('button', { name, exact: true }).click(), pressed = () => night.page.locator('.card[aria-pressed=true]').allTextContents()
  await take('小猫头鹰'); assert.equal(await night.page.inputValue('#nickname'), ''); assert.deepEqual(await pressed(), ['角鸮', '长耳羽', '双圆脸', '水滴'])
  await night.page.screenshot({ path: resolve(root, 'dist/cat3d/wardrobe-owl.png') })
  await take('仓鸮'); assert.deepEqual(await pressed(), ['仓鸮', '没有', '圆脸', '小点'])
  for (const part of ['短耳羽', '月牙', '羽毛颜色 #6f86ad', '肚皮颜色 #eef1f5', '斑纹颜色 #3f527c', '眼睛颜色 #77c6ff', '喙和脚的颜色 #d9694f']) await take(part)
  await night.page.waitForTimeout(150); assert.equal(await night.page.locator('canvas.still').count(), 12); assert.deepEqual(await pressed(), ['短耳羽', '圆脸', '月牙'])
  await night.page.fill('#nickname', '咕咕'); await night.page.locator('[type=submit]').click(); await night.page.waitForTimeout(300)
  assert.deepEqual(['pet', 'owlName', 'owlEars', 'owlFace', 'owlPattern', 'owlFeather', 'owlBelly', 'owlMark', 'owlIris', 'owlBeak', 'lizardName', 'dogName'].map(key => night.state.data[key]), ['owl', '咕咕', 'tufts', 'round', 'bars', '#6f86ad', '#eef1f5', '#3f527c', '#77c6ff', '#d9694f', '阿绿', '豆豆'])
  for (let i = 0; i < 12; i++) { await take('随机搭配'); assert([3, 4].includes((await pressed()).length)) }
  await take('小蜥蜴'); assert.equal(await night.page.inputValue('#nickname'), '阿绿'); await take('小猫头鹰'); assert.equal(await night.page.inputValue('#nickname'), '咕咕')
  assert.equal(await night.page.locator('canvas.cat3d').count(), 1); assert.equal(await night.page.locator('[data-absent]').count(), 0)
  await night.page.close(); console.log('owl OK')
  // And the turtle: its kinds are only a start, every part and colour can be had with every other.
  const fourth = await open({ data: { ...both.state.data, pet: 'cat' } }), wear = name => fourth.page.getByRole('button', { name, exact: true }).click(), picked = () => fourth.page.locator('.card[aria-pressed=true]').allTextContents()
  await wear('小乌龟'); assert.equal(await fourth.page.inputValue('#nickname'), ''); assert.deepEqual(await picked(), ['小乌龟', '圆头', '圆壳', '短尾', '格纹', '不戴'])
  assert.equal(await fourth.page.getByRole('button', { name: /^角和头鳍颜色 / }).count(), 0, 'nothing on it has that colour')
  await fourth.page.locator('.card', { hasText: '海浪龟' }).click(); assert.deepEqual(await picked(), ['海浪龟', '浪尖鳍', '扇贝壳', '浪花尾', '波浪', '不戴'])
  for (const part of ['圆头', '圆壳', '格纹', '龟壳颜色 #a9653f', '壳纹颜色 #cf9157', '壳边颜色 #f3e0b4', '铃铛']) await wear(part)
  await fourth.page.waitForTimeout(150); assert.equal(await fourth.page.locator('canvas.still').count(), 17)
  assert.deepEqual(await picked(), ['圆头', '圆壳', '浪花尾', '格纹', '铃铛'])
  await fourth.page.fill('#nickname', '阿慢'); await fourth.page.screenshot({ path: resolve(root, 'dist/cat3d/wardrobe-turtle.png') })
  await fourth.page.locator('[type=submit]').click(); await fourth.page.waitForTimeout(300)
  assert.deepEqual(['pet', 'turtleName', 'turtleHead', 'turtleBack', 'turtleTail', 'turtlePattern', 'turtleSkin', 'turtleShell', 'turtleMark', 'turtleRim', 'turtleCollar', 'dogName'].map(key => profile(fourth.state.data)[key]), ['turtle', '阿慢', 'round', 'dome', 'splash', 'plates', '#a9dde0', '#a9653f', '#cf9157', '#f3e0b4', 'bell', '豆豆'])
  await wear('小狗'); assert.equal(await fourth.page.inputValue('#nickname'), '豆豆')
  await fourth.page.locator('[role=group] >> nth=0').getByRole('button', { name: '小乌龟' }).click(); assert.equal(await fourth.page.inputValue('#nickname'), '阿慢')
  assert.equal(await fourth.page.locator('canvas.cat3d').count(), 1); assert.equal(await fourth.page.locator('[data-absent]').count(), 0)
  await fourth.page.close(); console.log('turtle OK')
  // And so does the sheep.
  const meadow = await open({ data: { ...night.state.data, pet: 'cat' } }), push = name => meadow.page.getByRole('button', { name, exact: true }).click(), worn = () => meadow.page.locator('.card[aria-pressed=true]').allTextContents()
  await push('小羊'); assert.equal(await meadow.page.inputValue('#nickname'), ''); assert.deepEqual(await worn(), ['奶油', '没有', '不戴'])
  await meadow.page.waitForTimeout(150); assert.equal(await meadow.page.locator('canvas.still').count(), 9); await meadow.page.screenshot({ path: resolve(root, 'dist/cat3d/wardrobe-sheep.png') })
  await push('小黑羊'); assert.deepEqual(await worn(), ['小黑羊', '小角', '不戴'])
  for (const part of ['盘角', '铃铛', '毛色 #a9c4e0', '脸和腿的颜色 #2f2a30']) await push(part)
  assert.deepEqual(await worn(), ['盘角', '铃铛']); await meadow.page.fill('#nickname', '棉花')
  await meadow.page.locator('[type=submit]').click(); await meadow.page.waitForTimeout(300)
  assert.deepEqual(['pet', 'sheepName', 'sheepHorns', 'sheepWool', 'sheepFace', 'sheepCollar', 'dogName'].map(key => meadow.state.data[key]), ['sheep', '棉花', 'curled', '#a9c4e0', '#2f2a30', 'bell', '豆豆'])
  for (let i = 0; i < 5; i++) await push('随机搭配')
  await push('小狗'); assert.equal(await meadow.page.inputValue('#nickname'), '豆豆'); await push('小羊'); assert.equal(await meadow.page.inputValue('#nickname'), '棉花')
  assert.equal(await meadow.page.locator('canvas.cat3d').count(), 1); assert.equal(await meadow.page.locator('[data-absent]').count(), 0)
  await meadow.page.close(); console.log('sheep OK')

  // So does the duck, which wears no collar either. Ready to wear first, then everything by itself.
  const pond = await open({ data: { ...third.state.data, pet: 'cat' } }), don = name => pond.page.getByRole('button', { name, exact: true }).click(), taken = () => pond.page.locator('.card[aria-pressed=true]').allTextContents()
  await don('小鸭'); assert.equal(await pond.page.inputValue('#nickname'), ''); assert.deepEqual(await taken(), ['小黄团', '弯毛', '小圆嘴', '圆眼', '纯色'])
  assert.equal(await pond.page.locator('canvas.still').count(), 21); assert.equal(await pond.page.getByText('铃铛').count(), 0)
  for (const [kind, parts] of [['池塘绅士', ['光头', '宽扁嘴', '慵懒眼', '白颈环']], ['雪球', ['光头', '小圆嘴', '豆豆眼', '纯色']], ['晴天懵懵', ['竖毛', '宽扁嘴', '呆眼', '浅肚皮']], ['可可栗', ['弯毛', '小圆嘴', '豆豆眼', '深头顶']], ['夜航员', ['竖毛', '宽扁嘴', '圆眼', '白颈环']], ['蜜桃', ['弯毛', '小圆嘴', '圆眼', '浅肚皮']], ['葡萄', ['光头', '宽扁嘴', '慵懒眼', '深头顶']]]) { await don(kind); assert.deepEqual(await taken(), [kind, ...parts]) }
  // No two cards of a row look alike, and the two bills and the four pairs of eyes least of all.
  await don('晴天懵懵'); await pond.page.waitForTimeout(200)
  for (const [row, count, least] of [[2, 2, .035], [3, 4, .03], [1, 3, .01], [4, 4, .03]]) {
    const apart = await pond.page.locator('.cards').nth(row).evaluate(cards => { const all = [...cards.querySelectorAll('canvas')].map(from => { const to = document.createElement('canvas'), pen = to.getContext('2d'); to.width = from.width; to.height = from.height; pen.drawImage(from, 0, 0); return pen.getImageData(0, 0, to.width, to.height).data })
      return all.flatMap((a, i) => all.slice(i+1).map(b => { let n = 0, seen = 0; for (let k = 0; k < a.length; k += 4) { if (a[k+3] > 40 || b[k+3] > 40) seen++; if (Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])+Math.abs(a[k+3]-b[k+3]) > 90) n++ } return n/seen })) })
    assert.equal(apart.length, count*(count-1)/2); console.log('     row', row, 'differs by', apart.map(n => n.toFixed(3)).join(' ')); assert(Math.min(...apart) > least, 'cards too much alike in row '+row)
  }
  for (const part of ['豆豆眼', '小圆嘴', '光头', '身体颜色 #ffd451', '嘴和脚颜色 #e8694a', '花纹和头顶毛颜色 #1f7f62']) await don(part)
  await don('纯色'); assert.equal(await pond.page.getByText('花纹和头顶毛颜色').count(), 0, 'nothing has that colour now'); await don('深头顶')
  await pond.page.fill('#nickname', '阿呆'); await pond.page.screenshot({ path: resolve(root, 'dist/cat3d/wardrobe-duck.png') }); assert.equal(pond.state.writes, 0)
  for (let i = 0; i < 20; i++) await don('随机搭配')
  for (const part of ['豆豆眼', '小圆嘴', '光头', '深头顶', '身体颜色 #ffd451', '嘴和脚颜色 #e8694a', '花纹和头顶毛颜色 #1f7f62']) await don(part)
  await pond.page.locator('[type=submit]').click(); await pond.page.waitForTimeout(300)
  assert.deepEqual(['pet', 'duckName', 'duckHair', 'duckBill', 'duckEyes', 'duckPattern', 'duckFeather', 'duckMark', 'duckBeak', 'lizardName', 'dogName'].map(key => pond.state.data[key]), ['duck', '阿呆', 'none', undefined, 'beads', 'cap', undefined, '#1f7f62', '#e8694a', '阿绿', '豆豆']) // what is as it was from the start is not written
  for (const [name, called] of [['小蜥蜴', '阿绿'], ['小狗', '豆豆'], ['小鱼', ''], ['小鸭', '阿呆']]) { await don(name); assert.equal(await pond.page.inputValue('#nickname'), called) }
  assert.equal(await pond.page.locator('canvas.cat3d').count(), 1); assert.equal(await pond.page.locator('[data-absent]').count(), 0)
  await pond.page.reload(); await pond.page.waitForSelector('.eight'); assert.equal(await pond.page.inputValue('#nickname'), '阿呆')
  await pond.page.close(); console.log('duck OK')
  // And so does the pony, which a horn makes a unicorn and stripes a zebra.
  const herd = await open({ data: { ...both.state.data, pet: 'cat' } }), ride = name => herd.page.getByRole('button', { name, exact: true }).click(), wears = () => herd.page.locator('.card[aria-pressed=true]').allTextContents()
  await ride('小马'); assert.equal(await herd.page.inputValue('#nickname'), ''); assert.deepEqual(await wears(), ['焦糖小马', '没有', '长鬃', '纯色', '直尾', '不戴'])
  await herd.page.waitForTimeout(150); assert.equal(await herd.page.locator('canvas.still').count(), 18); await herd.page.screenshot({ path: resolve(root, 'dist/cat3d/wardrobe-pony.png') })
  await ride('粉紫独角兽'); assert.deepEqual(await wears(), ['粉紫独角兽', '独角', '长鬃', '纯色', '卷尾', '不戴'])
  // Ends of their own colour stay when the mane gets another, and otherwise go with it.
  const ends = () => herd.page.getByRole('group', { name: '发尾的颜色', exact: true }).locator('.swatch[aria-pressed=true]').first().getAttribute('title')
  await ride('鬃毛和尾巴的颜色 #8fd8cf'); assert.equal(await ends(), '#a99be8')
  await ride('黑白斑马'); assert.deepEqual(await wears(), ['黑白斑马', '没有', '短鬃', '条纹', '直尾', '不戴'])
  await ride('鬃毛和尾巴的颜色 #f5a9c4'); assert.equal(await ends(), '#f5a9c4')
  for (const part of ['独角', '卷鬃', '铃铛', '发尾的颜色 #8fb2ee']) await ride(part)
  assert.deepEqual(await wears(), ['独角', '卷鬃', '条纹', '直尾', '铃铛']); await herd.page.fill('#nickname', '棉花糖')
  await herd.page.locator('[type=submit]').click(); await herd.page.waitForTimeout(300)
  assert.deepEqual(['pet', 'ponyName', 'ponyHorn', 'ponyMane', 'ponyPattern', 'ponyHair', 'ponyTip', 'ponyCollar', 'dogName'].map(key => herd.state.data[key]), ['pony', '棉花糖', 'horn', 'curly', 'stripes', '#f5a9c4', '#8fb2ee', 'bell', '豆豆'])
  for (let i = 0; i < 5; i++) await ride('随机搭配')
  await ride('小狗'); assert.equal(await herd.page.inputValue('#nickname'), '豆豆'); await ride('小马'); assert.equal(await herd.page.inputValue('#nickname'), '棉花糖')
  assert.equal(await herd.page.locator('canvas.cat3d').count(), 1); assert.equal(await herd.page.locator('[data-absent]').count(), 0)
  await herd.page.close(); console.log('pony OK')
  // And so does the rabbit. Of one colour it has no use for a second.
  const burrow = await open({ data: { ...both.state.data, pet: 'cat' } }), hop = name => burrow.page.getByRole('button', { name, exact: true }).click(), dressed = () => burrow.page.locator('.card[aria-pressed=true]').allTextContents()
  await hop('小兔子'); assert.equal(await burrow.page.inputValue('#nickname'), ''); assert.deepEqual(await dressed(), ['奶茶', '竖耳', '浅肚皮', '不戴'])
  await burrow.page.waitForTimeout(150); assert.equal(await burrow.page.locator('canvas.still').count(), 13); await burrow.page.screenshot({ path: resolve(root, 'dist/cat3d/wardrobe-rabbit.png') })
  await hop('雪团'); assert.deepEqual(await dressed(), ['雪团', '折一只', '纯色', '不戴']); assert.equal(await burrow.page.getByText('花纹颜色', { exact: true }).count(), 0, 'nothing has that colour now')
  for (const part of ['灰蓝', '铃铛', '白爪子', '花纹颜色 #ecd3b4']) await hop(part)
  assert.deepEqual(await dressed(), ['垂耳', '白爪子', '铃铛']); await burrow.page.fill('#nickname', '麻薯')
  await burrow.page.locator('[type=submit]').click(); await burrow.page.waitForTimeout(300)
  assert.deepEqual(['pet', 'rabbitName', 'rabbitEars', 'rabbitPattern', 'rabbitFur', 'rabbitAccent', 'rabbitCollar', 'dogName'].map(key => burrow.state.data[key]), ['rabbit', '麻薯', 'lop', 'tips', '#8797ab', '#ecd3b4', 'bell', '豆豆'])
  for (let i = 0; i < 5; i++) await hop('随机搭配')
  await hop('小狗'); assert.equal(await burrow.page.inputValue('#nickname'), '豆豆'); await hop('小兔子'); assert.equal(await burrow.page.inputValue('#nickname'), '麻薯')
  assert.equal(await burrow.page.locator('canvas.cat3d').count(), 1); assert.equal(await burrow.page.locator('[data-absent]').count(), 0)
  await burrow.page.close(); console.log('rabbit OK')

  // The graphics process restarts: the cat comes back in the coat of the draft, and new pictures can be drawn.
  const reset = await open()
  await reset.page.evaluate(() => window.lose()); await reset.page.locator('.cards.whole .card').nth(4).click(); await reset.page.waitForTimeout(300)
  await reset.page.evaluate(() => window.restore()); await reset.page.waitForTimeout(400)
  assert.equal(await reset.page.evaluate(() => window.drawn.uPattern[0]), 3); assert.equal(await reset.page.locator('[data-absent]').count(), 0)
  await reset.page.close(); console.log('reset OK')

  // Without WebGL there is no cat, but it can still be named, dressed and saved.
  for (const width of [760, 320]) {
    const { page, state } = await open({ webgl: false, width, height: 800 })
    assert.equal(await page.locator('canvas.cat3d').count(), 0)
    assert.equal(await page.locator('.hint, .landscape, .still').locator('visible=true').count(), 0)
    await page.fill('#nickname', 'Mai'); await page.locator('.cards.whole .card').nth(1).click(); await page.locator('.cards').nth(2).locator('.card').nth(3).click()
    await page.locator('[type=submit]').click(); await page.waitForTimeout(300)
    assert.deepEqual([state.writes, state.data.nickname, state.data.pattern, state.data.collar], [1, 'Mai', 'tabby', collars[3]])
    await page.screenshot({ path: resolve(root, `dist/cat3d/wardrobe-absent-${width}.png`) }); await page.close()
  }
  console.log('no WebGL OK')

  // The view behind the chat's right-click menu: the same page, talking to an MCP Apps host.
  const sdk = await readFile(createRequire(import.meta.url).resolve('@modelcontextprotocol/ext-apps/app-with-deps'), 'base64')
  const html = (await readFile(resolve(dir, 'wardrobe.html'), 'utf8')).replace('@modelcontextprotocol/ext-apps', () => 'data:text/javascript;base64,'+sdk) // Cindy supplies the SDK
  const host = await browser.newPage({ viewport: { width: 760, height: 660 } })
  host.on('pageerror', e => errors.push(e.message))
  await host.route('http://pet.test/**', r => new URL(r.request().url()).pathname === '/wardrobe.html' ? r.fulfill({ contentType: 'text/html', body: html })
    : r.fulfill({ contentType: 'text/html', body: `<body style="margin:0"><script>
      let value = { nickname: '' }; window.calls = []
      addEventListener('message', ({ data, source }) => {
        if (data?.method === 'ui/notifications/size-changed') window.size = data.params
        if (data?.id === undefined || !data.method) return
        let result = {}
        if (data.method === 'ui/initialize') result = { protocolVersion: data.params.protocolVersion, hostInfo: { name: 'test', version: '1' }, hostCapabilities: { serverTools: {} }, hostContext: { theme: 'dark', locale: 'zh-CN' } }
        if (data.method === 'tools/call') {
          const args = data.params.arguments; window.calls.push(args)
          if (args.operation === 'update') value = { ...value, ...args.patch }
          result = { content: [], structuredContent: { ok: true, state: { value } } }
        }
        source.postMessage({ jsonrpc: '2.0', id: data.id, result }, '*')
      })</script><iframe src="/wardrobe.html" style="border:0;width:100%;height:650px"></iframe>` }))
  await host.goto('http://pet.test/'); const view = host.frameLocator('iframe')
  await view.locator('fieldset:enabled').waitFor({ timeout: 5000 })
  await view.locator('canvas.cat3d').waitFor()
  await view.locator('.cards.whole .card').nth(4).click(); await view.locator('[type=submit]').click(); await host.waitForTimeout(400)
  assert.equal((await host.evaluate(() => window.calls)).filter(c => c.operation === 'update').length, 1)
  assert.equal((await host.evaluate(() => window.calls)).at(-1).patch.pattern, 'calico')
  console.log('view OK', await host.evaluate(() => window.size))
  await host.screenshot({ path: resolve(root, 'dist/cat3d/wardrobe-view.png') }); await host.close()

  for (const locale of Object.keys(locales)) for (const [width, height, pet] of [[656, 620, 'cat'], [320, 900, 'cat'], [656, 620, 'dog'], [320, 900, 'dog'], [656, 620, 'fish'], [320, 900, 'fish'], [656, 620, 'lizard'], [320, 900, 'lizard'], [656, 620, 'owl'], [320, 900, 'owl'], [656, 620, 'turtle'], [320, 900, 'turtle'], [656, 620, 'sheep'], [390, 900, 'sheep'], [320, 900, 'sheep'], [656, 620, 'duck'], [390, 900, 'duck'], [320, 900, 'duck'], [656, 620, 'pony'], [390, 900, 'pony'], [320, 900, 'pony'], [656, 620, 'rabbit'], [390, 900, 'rabbit'], [320, 900, 'rabbit']]) {
    const { page } = await open({ locale, width, height, data: { pet } })
    assert.equal(await page.locator('h1').textContent(), locales[locale].ui.pageTitle)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), locale+' overflows')
    const cut = await page.evaluate(() => [...document.querySelectorAll('.card > span:last-child, .studio-page h2, .options button')].filter(e => e.scrollWidth > e.clientWidth).map(e => e.textContent))
    if (cut.length) console.log(locale, width, pet, 'shortened:', cut.join(' | '))
    if (locale === 'de' || locale === 'zh-CN' && pet === 'owl') await page.screenshot({ path: resolve(root, `dist/cat3d/wardrobe-${locale}-${pet}-${width}.png`) })
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log('PASS')
} finally { await browser.close() }
