import { chromium } from 'playwright-core'
import { PNG } from 'pngjs'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const dist = resolve(import.meta.dirname, 'dist')
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: process.argv[2]==='compare'?1072:960, height: process.argv[2]==='compare'?436:580 }, reducedMotion: 'no-preference' })
  const errors = []
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message.slice(0,300)) })
  // Provide an HTTP origin for postMessage without listening on any network port.
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.origin !== 'http://pet.test' || !/^\/cindy-pet-(preview|check|compare)\.html$/.test(url.pathname)) return route.abort()
    return route.fulfill({ contentType: 'text/html; charset=utf-8', body: await readFile(resolve(dist, url.pathname.slice(1))) })
  })
  if (process.argv[2] === 'smoke') {
    await page.goto('http://pet.test/cindy-pet-check.html')
    await page.waitForFunction(() => /通过|失败/.test(document.querySelector('output').textContent), null, { timeout: 16000 })
    const result = await page.locator('output').textContent()
    console.log(result)
    assert.match(result, /^通过/)
    for (const colorScheme of ['light','dark']) {
      await page.emulateMedia({colorScheme})
      await page.goto('http://pet.test/cindy-pet-preview.html')
      await page.waitForSelector('fieldset:enabled')
      await page.screenshot({ path: resolve(dist,'preview-'+colorScheme+'.png'), fullPage:true })
    }
    assert.equal(await page.locator('.actions,input[type=color]').count(),0)
    const cat = await page.locator('.portrait').boundingBox()
    await page.mouse.click(cat.x+cat.width*.5,cat.y+cat.height*.5)
    await page.waitForSelector('.portrait[data-feather]')
    for (const preset of ['橘猫','白猫','奶牛猫','三花猫','黑猫']) await page.getByText(preset, {exact:true}).click()
    await page.fill('#nickname','小麦')
    await page.getByText('虎斑',{exact:true}).click()
    await page.getByText('围巾',{exact:true}).click()
    for (const [i,value] of ['#418afa','#fff077'].entries()) {
      await page.locator('.picker').nth(i).click()
      await page.fill('.hex-row input',value);await page.keyboard.press('Enter')
    }
    await page.click('[type=submit]')
    await page.getByText('已保存').waitFor()
    await page.setViewportSize({width:320,height:860})
    await page.goto('http://pet.test/cindy-pet-preview.html#en')
    await page.reload()
    await page.waitForSelector('fieldset:enabled')
    assert.equal(await page.inputValue('#nickname'),'小麦')
    assert.deepEqual(await page.locator('.options [aria-pressed=true]').allTextContents(), ['Tabby','Scarf'])
    assert.deepEqual(await page.locator('.picker').evaluateAll(els=>els.map(e=>e.dataset.color)),['#418afa','#fff077'])
    assert(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth))
    await page.screenshot({ path: resolve(dist,'preview-mobile.png'), fullPage:true })
    console.log('通过 · 五预设、点击互动、Cindy 选色、装扮、保存、英文窄屏回读')
  } else {
    const report = {}, unchanged = {}
    for (const colorScheme of ['light','dark']) {
      await page.emulateMedia({colorScheme})
      await page.goto('http://pet.test/cindy-pet-compare.html')
      await page.waitForFunction(()=>document.body.dataset.ready, null, {timeout:10000})
      assert.equal(await page.getAttribute('body','data-ready'),'yes')
      const frames = page.locator('iframe')
      const count = await frames.count()/2
      const path = resolve(dist,'compare-'+colorScheme+'.png')
      const png = PNG.sync.read(await page.screenshot({ path, fullPage:true }))
      const boxes = await frames.evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()))
      function differences(image) {
        return boxes.slice(0,count).map((a,i)=>{
          const b=boxes[i+count]
          let different = 0
          for(let y=0; y<a.height; y++) for(let x=0; x<a.width; x++) {
            const offset = box => ((box.y+y)*image.width+box.x+x)*4
            if(image.data.readUInt32BE(offset(a)) !== image.data.readUInt32BE(offset(b))) different++
          }
          return different
        })
      }
      report[colorScheme] = differences(png)
      // Keep the complete comparison above. In a second pass isolate the
      // unchanged layers, including the paws and moving feather. Check the thinner tail’s swing separately.
      const heads = await frames.evaluateAll(nodes=>nodes.map(n=>{
        const doc=n.contentDocument, head=doc.querySelector('.winter-head')
        const pose=[head,doc.querySelector('.winter-tail-sweep')].map(el=>doc.defaultView.getComputedStyle(el).transform)
        doc.querySelector('.winter-tail-sweep').style.display='none'
        // Compare the unfiltered limbs: the expanded gradient changes edge
        // sampling. The complete rendered rim is checked by tests/edges.mjs.
        doc.querySelector('.winter-cat-art > g[filter]').style.filter='none'
        head.style.display='none'
        doc.querySelector('.winter-cat-flank').style.display='none'
        return pose
      }))
      assert.deepEqual(heads.slice(0,5),heads.slice(count,count+5),'原有头部或尾部动作变化')
      unchanged[colorScheme] = differences(PNG.sync.read(await page.screenshot({fullPage:true})))
      console.log(colorScheme, '完整画面差异',report[colorScheme], '未改图层差异',unchanged[colorScheme])
    }
    await writeFile(resolve(dist,'comparison.json'),JSON.stringify({chrome:browser.version(),differences:report,unchanged},null,2))
    assert(Object.values(report).every(row=>row.length===6 && row.every(n=>n>0)),'应能看到 F 造型和无雪熟睡与原件的差别')
    assert(Object.values(unchanged).every(row=>row.slice(0,5).every(n=>n===0)),'原猫四肢或玩具出现像素差异')
  }
  assert.deepEqual(errors,[])
} finally { await browser.close() }
