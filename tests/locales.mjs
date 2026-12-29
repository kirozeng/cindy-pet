import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const root=resolve(import.meta.dirname,'..')
const dist=resolve(root,'dist')
const locales=['zh-CN','zh-TW','en','ja','ko','es','fr','de','pt-PT','pt-BR','id']
const browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
try {
  const page=await browser.newPage({viewport:{width:760,height:700}})
  let active='en', data={}
  await page.route('http://pet.test/**',async route=>{
    const request=route.request(), path=new URL(request.url()).pathname
    if(path==='/app-context') return route.fulfill({json:{context:{uiLocale:active}}})
    if(path==='/kv') {
      if(request.method()==='GET') return route.fulfill({json:data})
      return route.fulfill({status:500})
    }
    if(!['/settings.html','/settings.js','/settings.css'].includes(path)) return route.abort()
    return route.fulfill({path:resolve(dist,'official',path.slice(1))})
  })
  for(const scheme of ['light','dark']) {
    await page.emulateMedia({colorScheme:scheme})
    for(const [index,locale] of locales.entries()) {
      active=locale; data={}
      await page.goto('http://pet.test/settings.html')
      await page.waitForSelector('fieldset:enabled')
      assert.equal(await page.locator('html').getAttribute('lang'),locale)
      assert.equal(await page.locator('main').getAttribute('lang'),locale)
      assert((await page.locator('h1').textContent()).trim())
      assert((await page.locator('#nickname').getAttribute('placeholder')).trim())
      const picker=page.locator('.picker').first()
      assert((await picker.getAttribute('aria-label')).trim())
      await picker.click(); await page.getByRole('dialog').waitFor()
      assert.equal(await page.getByRole('slider').count(),3)
      for(const el of await page.getByRole('slider').all()) assert((await el.getAttribute('aria-label')).trim())
      await page.keyboard.press('Escape')
      await page.fill('#nickname','locale-'+index)
      await page.locator('[type=submit]').click()
      await page.locator('span.error').waitFor()
      assert((await page.locator('span.error').textContent()).trim())
    }
  }

  console.log('PASS locales',locales.join(', '),'wardrobe, error and ARIA in light/dark')
} finally { await browser.close() }
