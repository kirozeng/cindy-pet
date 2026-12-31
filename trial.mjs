// Trial package next to the published one: node trial.mjs [first settings as JSON]
// Same files as dist/official under its own id, so neither its data nor its updates get mixed up with
// the published plugin. The host shows one pet only, and a local one goes first.
import { cp, readFile, rm, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { profile } from './profile.ts'
import { parsePerch } from './perch.ts'

const from = resolve(import.meta.dirname, 'dist/official'), to = resolve(import.meta.dirname, 'dist/trial')
const version = '0.5.0-trial.6', suffix = { en: ' Trial', 'zh-CN': ' 试用版', ja: ' 試用版', ko: ' 체험판' }
const notes = '可以养小鱼和蓝鲸了：在装扮页标题右侧换到小鱼，先挑现成的，再换体型、眼睛、尾巴、背鳍、特征、花纹和颜色。\n它们在输入框上方游，看你的鼠标，能摸能拎，干活、等你确认、出错、做完和睡觉都有自己的样子。蓝鲸会喷水。\n鱼没人理时、等你确认时会游一会儿、停一会儿，睡着后更省电。斗鱼整体小了一圈。蓝鲸的眼睛和鱼一样大了，喜欢小眼睛可以在「眼睛」里换。\n小猫和小狗和原来一样。'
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
