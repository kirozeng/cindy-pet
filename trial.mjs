// Trial package next to the published one: node trial.mjs [first settings as JSON]
// Same files as dist/official under its own id, so neither its data nor its updates get mixed up with
// the published plugin. The host shows one pet only, and a local one goes first.
import { cp, readFile, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { profile } from './profile.ts'
import { parsePerch } from './perch.ts'

const from = resolve(import.meta.dirname, 'dist/official'), to = resolve(import.meta.dirname, 'dist/trial')
const version = '0.3.0-trial.2', suffix = { en: ' Trial', 'zh-CN': ' 试用版', ja: ' 試用版', ko: ' 체험판' }
const notes = '瞄一眼小猫就知道任务怎样了：干活时竖起尾巴，等你确认时低头拍卡片，出错时耷着耳朵陪你，做完按时长点头或庆祝。\n庆祝有了八种样子，每次随机。开始任务时会挺直身子点一下头。一直按着肚皮，它蹬几轮会歇一会儿。\n还能陪你想、追尾巴、早上伸懒腰。侧面的背更圆，项圈不再断开。'
await rm(to, { recursive: true, force: true })
await cp(from, to, { recursive: true })
for (const file of ['LICENSE', 'NOTICE']) await cp(resolve(import.meta.dirname, file), resolve(to, file))
const json = async (file, change) => { const data = JSON.parse(await readFile(resolve(to, file), 'utf8')); change(data); await writeFile(resolve(to, file), JSON.stringify(data, null, 2)+'\n') }
await json('ghost.json', m => { m.id = 'cindy-pet-trial'; m.name += suffix.en; m.version = version; m.releaseNotes = notes; for (const v of m.mcpApps.host.views) v.title = m.name; for (const item of m.mcpApps.host.composerPet.menu) item.title = m.name })
for (const [locale, text] of Object.entries(suffix)) await json(`locales/${locale}.json`, l => { l.name += text })
if (process.argv[2]) {
  // The cat begins as it looked and sat in the published plugin. Only while nothing is saved yet.
  const raw = JSON.parse(process.argv[2]), clean = profile(raw), seed = Object.fromEntries(Object.entries(clean).filter(([key]) => key in raw)), petPerch = parsePerch(raw.petPerch)
  if (petPerch) seed.petPerch = petPerch
  const main = resolve(to, 'main.js')
  await writeFile(main, `(()=>{const get=fetch,first=(async()=>{const r=await get('/kv',{cache:'no-store'});if(r.ok&&!Object.keys(await r.json()).length)await get('/kv',{method:'PUT',body:${JSON.stringify(JSON.stringify(seed))}})})().catch(()=>{});globalThis.fetch=(...a)=>first.then(()=>get(...a))})();\n`+await readFile(main, 'utf8'))
}
console.log('Cindy Pet trial', version, to)
