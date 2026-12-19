import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { resolve } from 'node:path'

const root = import.meta.dirname
import local from './ghost.json' with { type: 'json' }
import composer from './composer.json' with { type: 'json' }
import locales from './locales.json' with { type: 'json' }
const dist = resolve(root, 'dist')
const sdk = '@modelcontextprotocol/ext-apps'

// 每个 MCP App 都是独立内联文档。SDK 由宿主注入，离线预览不包含宿主代码。
async function page(entry) {
  const { outputFiles } = await build({
    entryPoints: [resolve(root, entry)], outfile: 'app.js', bundle: true, minify: true,
    format: 'esm', target: 'es2022', write: false, jsx: 'automatic', external: [sdk],
  })
  const script = outputFiles.find(item => item.path.endsWith('.js'))?.text
  const css = outputFiles.find(item => item.path.endsWith('.css'))?.text
  if (!script || !css || script.includes(sdk) === (entry === 'preview.tsx' || entry === 'playground.tsx')) throw new Error('入口或 SDK 缺失 ' + entry)
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark">'
    + '<title>Cindy Pet</title><style>' + css.replace(/<\/style/gi, '<\\/style') + '</style></head><body>'
    + '<div id="app"></div><script type="module">' + script.replace(/<\/script/gi, '<\\/script') + '</script></body></html>'
}
const pet = await page('pet.tsx')
const editor = await page('editor.tsx')
const preview = await page('preview.tsx')
// Include the runtime dependencies of the standalone Cindy controls. Some
// smaller Radix packages declare MIT but omit the shared license file.
const lock = JSON.parse(await readFile(resolve(root, 'package-lock.json'),'utf8'))
const licenses = await Promise.all(Object.entries(lock.packages)
  .filter(([path,info])=>path && !info.dev && !path.startsWith('node_modules/@types/') && path!=='node_modules/csstype')
  .map(async ([path, info])=>{
    const dir = resolve(root,path)
    const file = (await readdir(dir)).find(name=>/^license(?:\.|$)/i.test(name))
    const license = !file && path.startsWith('node_modules/@radix-ui/') && info.license==='MIT'
      ? resolve(root,'node_modules/@radix-ui/react-slider/LICENSE') : resolve(dir,file)
    return path.slice(13)+' '+info.version+'\n'+await readFile(license,'utf8')
  }))
for (const mode of ['local', 'composer']) {
  const output = resolve(dist, mode)
  const localeDir = resolve(output, 'locales')
  await mkdir(localeDir, { recursive: true })
  for (const [locale, value] of Object.entries(locales)) {
    await writeFile(resolve(localeDir, locale + '.json'), JSON.stringify(value.manifest, null, 2) + '\n')
  }
  const manifest = { ...(mode === 'local' ? local : { ...local, ...composer }),
    locales: Object.fromEntries(Object.keys(locales).map(locale => [locale, 'locales/' + locale + '.json'])) }
  await mkdir(resolve(output, 'assets'), { recursive: true })
  await copyFile(resolve(root, manifest.icon), resolve(output, manifest.icon))
  for (const name of ['LICENSE','NOTICE']) await copyFile(resolve(root,name), resolve(output,name))
  await writeFile(resolve(output, 'THIRD_PARTY_LICENSES.txt'), licenses.join('\n'))
  await writeFile(resolve(output, 'ghost.json'), JSON.stringify(manifest,null,2)+'\n')
  // settingsHtml is a same-origin webview. The host forbids inline JavaScript here.
  await build({entryPoints:[resolve(root,'settings.tsx')], outfile:resolve(output,'settings.js'),
    bundle:true, minify:true, target:'es2022', jsx:'automatic', format:'iife'})
  await writeFile(resolve(output,'settings.html'), '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark">'
    + '<title>Cindy Pet</title><link rel="stylesheet" href="settings.css"><script defer src="settings.js"></script></head>'
    + '<body class="detail" data-mode="'+mode+'"><div id="app"></div></body></html>')
  if (mode === 'local') await copyFile(resolve(root,'main.js'), resolve(output,'main.js'))
  else {
    await build({entryPoints:[resolve(root,'composer-main.ts')],outfile:resolve(output,'main.js'),
      bundle:true,minify:true,target:'es2022',format:'iife'})
    await writeFile(resolve(output, 'pet.html'), pet)
    await writeFile(resolve(output, 'wardrobe.html'), editor)
  }
  console.log('Cindy Pet',manifest.version,output)
}
await writeFile(resolve(dist, 'cindy-pet-preview.html'), preview)

await writeFile(resolve(dist, 'cindy-pet-playground.html'), await page('playground.tsx'))
