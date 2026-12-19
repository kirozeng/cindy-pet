// 开发用双 iframe。复用发行包的页面与真实 MCP Apps SDK，只模拟父窗口的回执。
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'

const output = resolve(import.meta.dirname, 'dist')
const requireSdk = createRequire(import.meta.url)
const sdk = readFileSync(requireSdk.resolve('@modelcontextprotocol/ext-apps/app-with-deps')).toString('base64')
const page = name => readFileSync(resolve(output, 'composer', name + '.html')).toString('base64')
const defaults = {}

async function check(sdk, petHtml, wardrobeHtml, settings) {
  const editor = document.querySelector('#editor'), cat = document.querySelector('#pet')
  const out = document.querySelector('output')
  const doc = () => editor.contentDocument
  let reads = 0, writes = 0, opened = 0, landed = false, closed = false
  const log = message => { out.textContent = message }
  const send = (event, version = 1) => cat.contentWindow.postMessage({ type: 'cindy:composer-pet', version, event }, '*')
  const pause = ms => new Promise(done => setTimeout(done, ms))
  async function expect(fn, label) {
    for (let tries = 0; tries < 80; tries++) {
      if (fn()) return
      await pause(25)
    }
    throw new Error(label)
  }
  function mount(frame, html) {
    frame.srcdoc = new TextDecoder().decode(Uint8Array.from(atob(html), ch => ch.charCodeAt(0)))
      .replace('@modelcontextprotocol/ext-apps', 'data:text/javascript;base64,' + sdk)
  }
  window.addEventListener('message', ({ source, data }) => {
    if (source !== editor.contentWindow && source !== cat.contentWindow) return
    const reply = result => source.postMessage({ jsonrpc: '2.0', id: data.id, result }, '*')
    if (data.method === 'ui/initialize') {
      reply({ protocolVersion: data.params.protocolVersion, hostInfo: { name: 'Pet fixture', version: '1.0.0' },
        hostCapabilities: { serverTools: {} }, hostContext: { theme: 'light', locale: 'zh-CN', cindy: { window: { visible: true } } } })
    } else if (data.method === 'tools/call') {
      const { name, arguments: args } = data.params
      if (name === 'cindy.ui.open' && args.viewId === 'wardrobe') opened++
      if (name === 'pet_profile') {
        if (args.operation === 'get') reads++
        if (args.operation === 'update') {
          writes++
          if (writes === 1) return reply({ content: [{ type: 'text', text: '{"ok":false,"errorCode":"INVALID_ARGS"}' }] })
          Object.assign(settings, args.patch)
        }
      }
      reply({ content: [{ type: 'text', text: JSON.stringify({ state: { value: settings } }) }] })
    } else if (data.type === 'cindy:pet-position' && data.settled && data.lift === 0) {
      landed = true
      send({ kind: 'land', left: data.left })
    } else if (data.id === 'teardown' && data.result) closed = true
  })
  try {
    mount(editor, wardrobeHtml)
    mount(cat, petHtml)
    await expect(() => reads === 2 && doc().querySelector('fieldset:enabled'), 'SDK 初始化和读设置')
    const get = s => doc().querySelector(s)
    const noName = () => !cat.contentDocument.body.innerText.includes('小麦') && !cat.contentDocument.querySelector('[title=小麦],#name')
    const pupil = () => Number(cat.contentDocument.querySelector('.winter-pupil').getAttribute('cx'))
    const mascot = () => cat.contentDocument.querySelector('.winter-mascot')
    const menu = { kind: 'menu', id: 'wardrobe' }
    send(menu)
    send({ kind: 'layout', width: 88, height: 84, left: 20, maxLeft: 375, overhang: 24, reducedMotion: true })
    send(menu, 2)
    send(menu)
    await expect(() => opened === 1, '菜单、版本和布局门控')
    send({kind:'menu',id:'pat'});send({kind:'menu',id:'play'});await pause(40)
    if(mascot().dataset.greeting||mascot().dataset.feather)throw new Error('旧菜单仍有效')
    send({ kind: 'pointer', x: 150, y: 32 })
    await pause(50)
    if (pupil() !== 0) throw new Error('减弱动态效果')
    send({ kind: 'layout', width: 88, height: 84, left: 20, maxLeft: 375, overhang: 24, reducedMotion: false })
    send({ kind: 'pointer', x: 150, y: 32 })
    await expect(() => pupil() > 1, '眼神跟随')
    send({ kind: 'leave' })
    await expect(() => pupil() === 0, '视线复位')
    send({ kind: 'tap', x: 42, y: 40 })
    await expect(() => mascot().dataset.greeting === 'playful' && mascot().dataset.feather, '点按互动')
    send({ kind: 'doubletap', x: 42, y: 40 })
    await expect(() => mascot().dataset.greeting === 'delighted', '双击')
    send({ kind: 'cancel' })
    send({ kind: 'typing', caret: 230 })
    await expect(() => mascot().hasAttribute('data-typing'), '打字')
    send({ kind: 'activity', state: 'running' })
    send({ kind: 'status', status: {state:'waiting', x:10, y:-12} })
    await expect(() => mascot().hasAttribute('data-thinking') && pupil() < 0, '任务状态')
    send({ kind: 'status', status: null })
    send({ kind: 'activity', state: 'idle' })
    get('.presets button:nth-child(2)').click()
    await pause(40)
    const input = get('#nickname')
    Object.getOwnPropertyDescriptor(editor.contentWindow.HTMLInputElement.prototype, 'value').set.call(input, '小麦')
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await expect(() => get('.landscape b')?.textContent === '小麦', '输入姓名')
    get('[type=submit]').click()
    await expect(() => get('footer .error') && get('#nickname').value === '小麦' && writes === 1 && !settings.nickname, '失败后保留草稿')
    get('[type=submit]').click()
    await expect(() => settings.nickname === '小麦' && settings.pattern === 'tabby' && writes === 2, '重试写入姓名及外观')
    mount(editor, wardrobeHtml)
    await expect(() => reads > 2 && get('#nickname')?.value === '小麦' && get('.presets button:nth-child(2)')?.ariaPressed === 'true', '重开后回读')
    send({ kind: 'layout', width: 88, height: 84, left: 20, maxLeft: 375, overhang: 24, reducedMotion: false })
    send({ kind: 'dragstart', x: 35, y: 20 })
    send({ kind: 'drag', x: 35, y: 40, lift: 30, left: 25 })
    await expect(() => mascot().hasAttribute('data-held') && parseFloat(mascot().style.getPropertyValue('--body-y')) > 1.1, '拎起伸展')
    send({ kind: 'drop', left: 25, lift: 30 })
    await expect(() => landed, '拖放落地')
    await pause(1050)
    send({ kind: 'enter', x: 36, y: 44 })
    await expect(() => mascot().querySelector('[data-pattern=tabby]'), '宠物同步')
    await pause(120);if(!noName())throw new Error('悬停时显示了名字')
    cat.contentWindow.postMessage({ jsonrpc: '2.0', id: 'teardown', method: 'ui/resource-teardown', params: {} }, '*')
    await expect(() => closed && !cat.contentDocument.querySelector('svg.winter-cat-art'), '释放视图')
    send(menu)
    await pause(100)
    if (opened !== 1) throw new Error('释放后仍接收菜单')
    mount(cat, petHtml)
    await expect(() => reads >= 5 && cat.contentDocument.querySelector('svg.winter-cat-art'), '重新挂载')
    send({ kind: 'layout', width: 88, height: 84, left: 20, maxLeft: 375, overhang: 24, reducedMotion: true })
    send({ kind: 'enter', x: 36, y: 44 })
    await expect(() => mascot().querySelector('[data-pattern=tabby]'), '重新挂载后恢复装扮')
    await pause(120);if(!noName())throw new Error('重新挂载后悬停显示了名字')
    log('通过 · SDK、视线、点按、菜单、保存重试、回读、拖放、释放与重新挂载')
  } catch (error) { log('失败 · ' + error.message + ' · 读取 ' + reads + ' 次') }
}

writeFileSync(resolve(output, 'cindy-pet-check.html'), '<!doctype html><meta charset="utf-8"><style>'
  + 'body{font:14px system-ui;margin:12px}iframe{display:block;border:0}#pet{margin:0 0 -24px 20%;position:relative}section{border:1px solid #aaa6;border-radius:18px;padding:16px;color:#555}output{font-weight:600}</style>'
  + '<output>正在验证…</output><iframe id="editor" width="100%" height="550"></iframe><iframe id="pet" width="88" height="84"></iframe><section>模拟聊天输入框</section>'
  + '<script>(' + check.toString() + ')(...' + JSON.stringify([sdk, page('pet'), page('wardrobe'), defaults]) + ')</script>')
