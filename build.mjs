import { copyFile, cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { resolve } from 'node:path'

const root = import.meta.dirname
import manifest from './ghost.json' with { type: 'json' }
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
  if (!script || !css || script.includes(sdk) === (entry === 'preview.tsx')) throw new Error('入口或 SDK 缺失 ' + entry)
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark">'
    + '<title>Cindy Pet</title><style>' + css.replace(/<\/style/gi, '<\\/style') + '</style></head><body>'
    + '<div id="app"></div><script type="module">' + script.replace(/<\/script/gi, '<\\/script') + '</script></body></html>'
}
// settingsHtml is a same-origin webview. The host forbids inline JavaScript here.
const settings = output => build({ entryPoints: [resolve(root, 'settings.tsx')], outfile: resolve(output, 'settings.js'),
  bundle: true, minify: true, target: 'es2022', jsx: 'automatic', format: 'iife' })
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
// 官方仓库要求插件自己的第三方署名放在这份文件里，小蜥蜴的取自 NOTICE。Apache 2.0 全文由打包脚本随 LICENSE 加入。
const lizard = (await readFile(resolve(root, 'NOTICE'), 'utf8')).split('\n\n').find(part => part.startsWith('The lizard ('))
if (!lizard) throw new Error('NOTICE no longer credits the lizard')
licenses.push('Little Lizard\n' + lizard + '\nLicensed under the Apache License, Version 2.0. See LICENSE.\n')
// 正式包，目录内容即官方仓库的 cindy-pet/。那里只收四种清单语言，界面文案仍有 11 种。
// LICENSE 和 NOTICE 由官方仓库的打包脚本加入。
const official = resolve(dist, 'official')
await rm(official, { recursive: true, force: true })
await mkdir(resolve(official, 'locales'), { recursive: true })
const listed = Object.fromEntries(['en', 'zh-CN', 'ja', 'ko'].map(locale => [locale, 'locales/' + locale + '.json']))
for (const [locale, file] of Object.entries(listed)) await writeFile(resolve(official, file), JSON.stringify(locales[locale].manifest, null, 2) + '\n')
await mkdir(resolve(official, 'assets'), { recursive: true })
await copyFile(resolve(root, manifest.icon), resolve(official, manifest.icon))
await writeFile(resolve(official, 'ghost.json'), JSON.stringify({ ...manifest, locales: listed }, null, 2) + '\n')
await writeFile(resolve(official, 'THIRD-PARTY-LICENSES.txt'), licenses.join('\n'))
await build({ entryPoints: [resolve(root, 'composer-main.ts')], outfile: resolve(official, 'main.js'), bundle: true, minify: true, target: 'es2022', format: 'iife' })
await settings(official)
await writeFile(resolve(official, 'settings.html'), '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'
  + '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark">'
  + '<title>Cindy Pet</title><link rel="stylesheet" href="settings.css"><script defer src="settings.js"></script></head>'
  + '<body class="detail" data-mode="composer"><div id="app"></div></body></html>')
await writeFile(resolve(official, 'pet.html'), await page('pet.tsx'))
await writeFile(resolve(official, 'wardrobe.html'), await page('editor.tsx'))
console.log('Cindy Pet', manifest.version, official)
// 开发用的离线页面，不进包。
await mkdir(resolve(dist, 'cat3d'), { recursive: true })
await writeFile(resolve(dist, 'cat3d', 'wardrobe.html'), await page('preview.tsx'))
// 开发页，不进包：猫狗并排，鱼和猫狗放在一起。
for (const [entry, name] of [['pets', 'pets'], ['fishActs', 'fish']]) {
  const { outputFiles: [{ text }] } = await build({ entryPoints: [resolve(root, `cat3d/${entry}.ts`)], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false })
  await writeFile(resolve(dist, 'cat3d', name + '.html'), (await readFile(resolve(root, `cat3d/${entry}.html`), 'utf8')).replace('__SCRIPT__', () => text.replace(/<\/script/gi, '<\\/script')))
}
