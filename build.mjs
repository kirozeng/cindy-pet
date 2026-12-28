import { copyFile, cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { resolve } from 'node:path'

const root = import.meta.dirname
import local from './ghost.json' with { type: 'json' }
import composer from './composer.json' with { type: 'json' }
import locales from './locales.json' with { type: 'json' }
const dist = resolve(root, 'dist')
const sdk = '@modelcontextprotocol/ext-apps'

// 每个 MCP App 都是独立内联文档。SDK 由宿主注入，离线预览不包含宿主代码。
// 3D 版与 SVG 版共用 pet.tsx。只替换外观和动作模块，宿主通信、计时与落点代码原样编入。
const cat3d = { name: 'cat3d', setup(b) {
  b.onResolve({ filter: /^\.\/(WinterCatArt\.tsx|outfit\.tsx|winter\.css|figure\.ts|mascot\.ts|reactions\.ts|winterCatPet\.ts|winterCatCarry\.ts|bridge\.ts|Wardrobe\.tsx)$/ }, args =>
    args.resolveDir === root ? { path: resolve(root, 'cat3d', args.path) } : undefined)
} }
async function page(entry, plugins = []) {
  const { outputFiles } = await build({
    entryPoints: [resolve(root, entry)], outfile: 'app.js', bundle: true, minify: true,
    format: 'esm', target: 'es2022', write: false, jsx: 'automatic', external: [sdk], plugins,
  })
  const script = outputFiles.find(item => item.path.endsWith('.js'))?.text
  const css = outputFiles.find(item => item.path.endsWith('.css'))?.text
  if (!script || !css || script.includes(sdk) === (entry === 'preview.tsx' || entry === 'playground.tsx')) throw new Error('入口或 SDK 缺失 ' + entry)
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark">'
    + '<title>Cindy Pet</title><style>' + css.replace(/<\/style/gi, '<\\/style') + '</style></head><body>'
    + '<div id="app"></div><script type="module">' + script.replace(/<\/script/gi, '<\\/script') + '</script></body></html>'
}
// settingsHtml is a same-origin webview. The host forbids inline JavaScript here.
const settings = (output, plugins = []) => build({ entryPoints: [resolve(root, 'settings.tsx')], outfile: resolve(output, 'settings.js'),
  bundle: true, minify: true, target: 'es2022', jsx: 'automatic', format: 'iife', plugins })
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
  await settings(output)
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
// 正式包：聊天版清单和后台，配 3D 的猫与装扮页。SVG 猫只留作本地对照，不进包。
// 目录内容即官方仓库的 cindy-pet/。那里只收四种清单语言，LICENSE 和 NOTICE 由其打包脚本加入。
const official = resolve(dist, 'official'), chat = resolve(dist, 'composer')
const pet3d = await page('pet.tsx', [cat3d])
await rm(official, { recursive: true, force: true })
await mkdir(resolve(official, 'locales'), { recursive: true })
for (const file of ['assets', 'main.js', 'settings.html']) await cp(resolve(chat, file), resolve(official, file), { recursive: true })
const listed = Object.fromEntries(['en', 'zh-CN', 'ja', 'ko'].map(locale => [locale, 'locales/' + locale + '.json']))
for (const file of Object.values(listed)) await copyFile(resolve(chat, file), resolve(official, file))
await writeFile(resolve(official, 'ghost.json'), JSON.stringify({ ...local, ...composer, locales: listed }, null, 2) + '\n')
await writeFile(resolve(official, 'THIRD-PARTY-LICENSES.txt'), licenses.join('\n'))
await writeFile(resolve(official, 'pet.html'), pet3d)
await writeFile(resolve(official, 'wardrobe.html'), await page('editor.tsx', [cat3d]))
await settings(official, [cat3d])
// 开发用的离线页面，不进包。
await mkdir(resolve(dist, 'cat3d'), { recursive: true })
await writeFile(resolve(dist, 'cat3d', 'wardrobe.html'), await page('preview.tsx', [cat3d]))
// 对照演示页。两种聊天页和 SDK 都内嵌，双击即可打开。
const { outputFiles: [{ text: presets }] } = await build({ stdin: { contents: "export { presets as default } from './profile.ts'", resolveDir: root }, bundle: true, format: 'cjs', write: false })
const demoData = JSON.stringify({ pages: { '3d': pet3d, svg: pet }, presets: new Function('module', presets + ';return module.exports.default')({}),
  sdk: 'data:text/javascript;base64,' + (await readFile(resolve(root, 'node_modules', sdk, 'dist/src/app-with-deps.js'))).toString('base64') }).replaceAll('<', '\\u003c')
const demoScript = await readFile(resolve(root, 'cat3d/demo.js'), 'utf8'), demoPage = await readFile(resolve(root, 'cat3d/demo.html'), 'utf8')
await writeFile(resolve(dist, 'cat3d', 'demo.html'), demoPage.replace('__DATA__', () => demoData).replace('__SCRIPT__', () => demoScript.replace(/<\/script/gi, '<\\/script')))
// 猫狗并排的开发页，不进包。
const { outputFiles: [{ text: pets }] } = await build({ entryPoints: [resolve(root, 'cat3d/pets.ts')], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false })
await writeFile(resolve(dist, 'cat3d', 'pets.html'), (await readFile(resolve(root, 'cat3d/pets.html'), 'utf8')).replace('__SCRIPT__', () => pets.replace(/<\/script/gi, '<\\/script')))

await writeFile(resolve(dist, 'cindy-pet-playground.html'), await page('playground.tsx'))
