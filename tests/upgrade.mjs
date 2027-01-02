// Upgrade check: node tests/upgrade.mjs <directory of a published package, 0.1.4 or later>
// The old package saves a cat and drops it somewhere. The new one must show the same cat in the same place.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { createRequire } from 'node:module'
import { spy, coat } from './spy.mjs'

const old = resolve(process.argv[2]), next = resolve(import.meta.dirname, '../dist/official')
const sdk = 'data:text/javascript;base64,' + readFileSync(createRequire(import.meta.url).resolve('@modelcontextprotocol/ext-apps/app-with-deps')).toString('base64')
let kv = { other: 'untouched' }

/** The plugin's own main.js on the shared data. */
function plugin(dir) {
  let handle, reply
  runInNewContext(readFileSync(resolve(dir, 'main.js'), 'utf8'), {
    cindy: { onHostMessage: fn => handle = fn, send: r => reply = r }, AbortSignal,
    fetch: async (_, init) => init?.method === 'PUT' ? (kv = JSON.parse(init.body), new Response(null, { status: 204 })) : Response.json(kv),
  })
  return async args => { await handle({ type: 'tool-call', tool: 'pet_profile', callId: '1', args }); return reply }
}
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
const errors = []
async function open(dir) {
  const page = await browser.newPage({ viewport: { width: 760, height: 800 } }), call = plugin(dir)
  page.on('pageerror', e => errors.push(e.message))
  await page.exposeFunction('pet_profile', call)
  await page.route('http://pet.test/**', r => {
    const path = new URL(r.request().url()).pathname
    if (path === '/app-context') return r.fulfill({ json: { context: { uiLocale: 'zh-CN' } } })
    if (path === '/kv') return r.request().method() === 'GET' ? r.fulfill({ json: kv }) : (kv = r.request().postDataJSON(), r.fulfill({ status: 204 }))
    if (path === '/pet') return r.fulfill({ contentType: 'text/html', body: readFileSync(resolve(dir, 'pet.html'), 'utf8').replace('@modelcontextprotocol/ext-apps', sdk).replace('<head>', '<head>'+spy) })
    if (path === '/chat') return r.fulfill({ contentType: 'text/html', body: `<iframe src="/pet" style="border:0;width:88px;height:84px"></iframe><script>
      addEventListener('message', async ({ source, data }) => {
        const reply = result => source.postMessage({ jsonrpc: '2.0', id: data.id, result }, '*')
        if (data.type === 'cindy:pet-position') window.left = data.left
        if (data.method === 'ui/initialize') reply({ protocolVersion: data.params.protocolVersion, hostInfo: { name: 'test', version: '1' }, hostCapabilities: { serverTools: {} }, hostContext: { theme: 'light', locale: 'en', cindy: { window: { visible: true } } } })
        if (data.method === 'ui/notifications/initialized') source.postMessage({ type: 'cindy:composer-pet', version: 1, event: { kind: 'layout', width: 88, height: 84, left: 100, maxLeft: 600, overhang: 24, composerHeight: 100, activity: 'idle' } }, '*')
        if (data.method === 'tools/call') reply((await pet_profile(data.params.arguments)).result)
      })</script>` })
    return r.fulfill({ path: resolve(dir, path.slice(1)) })
  })
  const settings = async () => { await page.goto('http://pet.test/settings.html'); await page.waitForSelector('fieldset:enabled') }
  const chat = async () => {
    await page.goto('http://pet.test/chat')
    const cat = page.frameLocator('iframe').locator('.winter-mascot'); await cat.waitFor({ state: 'attached' })
    await page.waitForFunction(() => window.left !== undefined); await page.waitForTimeout(600)
    // The old cat carries its pattern as an attribute, the new one hands it to the graphics card.
    const look = await cat.evaluate(el => ({ flat: el.querySelector('.winter-cat-art')?.dataset.pattern, solid: window.drawn.uPattern?.[0], fur: window.drawn.uPal?.slice(0, 3).map(c => Math.round(c*255).toString(16)).join('') }))
    return { left: await page.evaluate(() => window.left), ...look }
  }
  return { page, call, settings, chat }
}
try {
  const before = await open(old), after = await open(next)
  await before.settings()
  await before.page.getByText('橘猫').click()
  await before.page.fill('#nickname', 'Mai')
  await before.page.locator('.picker').first().click(); await before.page.getByRole('dialog').locator('input[type=text]').fill('#82c7a9'); await before.page.keyboard.press('Tab'); await before.page.keyboard.press('Escape')
  await before.page.locator('[type=submit]').click(); await before.page.waitForTimeout(300)
  assert.equal((await before.call({ operation: 'land', ratio: .73, at: Date.now() })).ok, true)
  const saved = structuredClone(kv), was = await before.chat()
  assert.deepEqual([saved.nickname, saved.fur, saved.pattern, saved.other, saved.petPerch.ratio], ['Mai', '#82c7a9', 'tabby', 'untouched', .73])

  const now = await after.chat()
  const solid = { left: was.left, flat: undefined, solid: coat.tabby, fur: '82c7a9' }
  if (was.flat) assert.equal(was.flat, 'tabby'); else assert.deepEqual(was, solid)
  assert.deepEqual(now, solid)
  // The new fields only have their defaults, and nothing asks for another pet.
  const get = async plugin => JSON.parse(JSON.stringify((await plugin.call({ operation: 'get' })).result.structuredContent.state))
  const { value: { pet, dogName, dogEars, dogTail, dogHair, dogPattern, dogFur, dogAccent, dogCollar, ...others }, ...rest } = await get(after)
  const value = Object.fromEntries(Object.entries(others).filter(([key]) => !/^(fish|lizard|owl|turtle|sheep|duck|pony|rabbit)/.test(key))), known = await get(before)
  known.value = Object.fromEntries(Object.entries(known.value).filter(([key]) => key in value))
  assert.deepEqual({ value, ...rest }, known); assert.deepEqual([pet, dogName], ['cat', ''])
  await after.settings()
  assert.equal(await after.page.inputValue('#nickname'), 'Mai')
  assert.equal(await after.page.locator('.picker').first().getAttribute('data-color'), '#82c7a9')
  assert.deepEqual(kv, saved, 'opening the new version writes nothing')
  await after.page.fill('#nickname', 'Mia'); await after.page.locator('[type=submit]').click(); await after.page.waitForTimeout(300)
  assert.deepEqual(kv, { ...saved, nickname: 'Mia' })
  // To the dog and back: both keep their names and clothes, and the place stays.
  const { page } = after, save = async () => { await page.locator('[type=submit]').click(); await page.waitForTimeout(300) }, pick = name => page.getByRole('button', { name, exact: true }).click()
  await pick('小狗'); assert.equal(await page.inputValue('#nickname'), ''); for (const part of ['长垂耳', '大蓬尾', '花背', '蓬蓬头', '毛色 #dc8a48', '耳朵和花斑的颜色 #64402e', '围巾']) await pick(part); await page.fill('#nickname', '豆豆'); await save()
  const dog = { pet: 'dog', dogName: '豆豆', dogEars: 'long', dogTail: 'plume', dogHair: 'curls', dogPattern: 'saddle', dogFur: '#dc8a48', dogAccent: '#64402e', dogCollar: 'scarf' }
  assert.deepEqual(kv, { ...saved, nickname: 'Mia', ...dog })
  const there = await after.chat()
  assert.equal(there.left, was.left); assert.equal(there.fur, 'dc8a48')
  await after.settings(); await pick('小猫'); assert.equal(await page.inputValue('#nickname'), 'Mia'); await save()
  assert.deepEqual(kv, { ...saved, nickname: 'Mia', ...dog, pet: 'cat' }); assert.deepEqual(await after.chat(), solid)
  // The same for the fish, a whale here.
  await after.settings(); await pick('小鱼'); assert.equal(await page.inputValue('#nickname'), ''); await pick('蓝鲸'); await page.fill('#nickname', '大蓝'); await save()
  const whale = { pet: 'fish', fishName: '大蓝', fishExtra: 'spout', fishBody: 'whale', fishTail: 'fluke', fishFin: 'none', fishAccent: '#fbf9f4', fishColor: '#4d6bfe', fishTrim: '#4d6bfe' }
  assert.deepEqual(kv, { ...saved, nickname: 'Mia', ...dog, ...whale })
  const afloat = await after.chat(); assert.equal(afloat.left, was.left); assert.equal(afloat.fur, '4d6bfe')
  await after.settings(); await pick('小猫'); assert.equal(await page.inputValue('#nickname'), 'Mia'); await save()
  assert.deepEqual(kv, { ...saved, nickname: 'Mia', ...dog, ...whale, pet: 'cat' }); assert.deepEqual(await after.chat(), solid)
  // And for the duck. Until it is chosen and dressed nothing of it is stored.
  assert(!Object.keys(kv).some(key => key.startsWith('duck')))
  await after.settings(); await pick('小鸭'); assert.equal(await page.inputValue('#nickname'), ''); for (const part of ['晴天懵懵', '慵懒眼', '弯毛', '身体颜色 #f7b3b8']) await pick(part); await page.fill('#nickname', '阿呆'); await save()
  const duck = { pet: 'duck', duckName: '阿呆', duckBill: 'wide', duckEyes: 'calm', duckPattern: 'belly', duckFeather: '#f7b3b8', duckMark: '#3d5f96', duckBeak: '#f6a548' }
  assert.deepEqual(kv, { ...saved, nickname: 'Mia', ...dog, ...whale, ...duck })
  const ashore = await after.chat(); assert.equal(ashore.left, was.left); assert.equal(ashore.fur, 'f7b3b8')
  await after.settings(); await pick('小猫'); assert.equal(await page.inputValue('#nickname'), 'Mia'); await save()
  assert.deepEqual(kv, { ...saved, nickname: 'Mia', ...dog, ...whale, ...duck, pet: 'cat' }); assert.deepEqual(await after.chat(), solid)
  // Nonsense that got into the store falls back to the defaults, field by field.
  const good = kv; kv = { ...good, pet: 'duck', duckHair: 'mohawk', duckEyes: 7, duckFeather: 'yellow' }
  const mended = (await get(after)).value; assert.deepEqual([mended.pet, mended.duckHair, mended.duckEyes, mended.duckFeather, mended.duckBill, mended.duckName, mended.nickname], ['duck', 'tuft', 'round', '#ffd451', 'wide', '阿呆', 'Mia']); kv = good
  // The older version still finds its cat.
  assert.deepEqual(await before.chat(), was)
  assert.equal((await after.call({ operation: 'update', patch: { pet: 'dog' } })).ok, true); assert.equal(kv.pet, 'dog')
  assert.equal((await after.call({ operation: 'update', patch: { pet: 'bird' } })).ok, false); assert.equal((await after.call({ operation: 'update', patch: { dogPattern: 'plaid' } })).ok, false); assert.equal((await after.call({ operation: 'update', patch: { fishBody: 'shark' } })).ok, false)
  assert.equal((await after.call({ operation: 'update', patch: { pet: 'lizard', lizardHead: 'gecko', lizardSkin: '#6d79bd' } })).ok, true); assert.deepEqual([kv.pet, kv.lizardHead, kv.lizardSkin], ['lizard', 'gecko', '#6d79bd'])
  assert.equal((await after.call({ operation: 'update', patch: { lizardHead: 'iguana' } })).ok, false)
  assert.equal((await after.call({ operation: 'update', patch: { pet: 'owl', owlEars: 'horns', owlFeather: '#6f86ad' } })).ok, true); assert.deepEqual([kv.pet, kv.owlEars, kv.owlFeather, kv.lizardHead], ['owl', 'horns', '#6f86ad', 'gecko'])
  assert.equal((await after.call({ operation: 'update', patch: { owlFace: 'flat' } })).ok, false)
  assert.equal((await after.call({ operation: 'update', patch: { pet: 'turtle', turtleHead: 'finned', turtleShell: '#a9653f' } })).ok, true); assert.deepEqual([kv.pet, kv.turtleHead, kv.turtleShell], ['turtle', 'finned', '#a9653f'])
  assert.equal((await after.call({ operation: 'update', patch: { turtleBack: 'box' } })).ok, false)
  assert.equal((await after.call({ operation: 'update', patch: { pet: 'sheep', sheepHorns: 'curled', sheepWool: '#a9c4e0' } })).ok, true); assert.deepEqual([kv.pet, kv.sheepHorns, kv.sheepWool], ['sheep', 'curled', '#a9c4e0'])
  assert.equal((await after.call({ operation: 'update', patch: { sheepHorns: 'antlers' } })).ok, false)
  assert.equal((await after.call({ operation: 'update', patch: { pet: 'duck', duckHair: 'sprigs', duckMark: '#1f7f62' } })).ok, true); assert.deepEqual([kv.pet, kv.duckHair, kv.duckMark], ['duck', 'sprigs', '#1f7f62'])
  for (const patch of [{ duckBill: 'hooked' }, { duckEyes: 'laser' }, { duckBeak: 'orange' }]) assert.equal((await after.call({ operation: 'update', patch })).ok, false)
  assert.equal((await after.call({ operation: 'update', patch: { pet: 'pony', ponyHorn: 'horn', ponyTip: '#a99be8' } })).ok, true); assert.deepEqual([kv.pet, kv.ponyHorn, kv.ponyTip], ['pony', 'horn', '#a99be8'])
  assert.equal((await after.call({ operation: 'update', patch: { ponyPattern: 'plaid' } })).ok, false)
  assert.equal((await after.call({ operation: 'update', patch: { pet: 'rabbit', rabbitEars: 'lop', rabbitFur: '#8797ab' } })).ok, true); assert.deepEqual([kv.pet, kv.rabbitEars, kv.rabbitFur], ['rabbit', 'lop', '#8797ab'])
  assert.equal((await after.call({ operation: 'update', patch: { rabbitEars: 'hanging' } })).ok, false)
  assert.deepEqual(errors, [])
  console.log('PASS upgrade', JSON.stringify(saved), JSON.stringify(now))
} finally { await browser.close() }
