import { createRoot } from 'react-dom/client'
import { Wardrobe } from './cat3d/Wardrobe.tsx'
import { initial, profile } from './profile.ts'
import type { Store } from './bridge.ts'
import { copyFor, resolveLocale, type LocaleCode } from './locale.ts'

// 单独生成的离线预览，不进插件包，不访问真实插件设置。
const key = 'cindy-pet.preview.winter'
const store: Store = {
  async read() {
    const data = localStorage.getItem(key)
    return data ? profile(JSON.parse(data)) : initial
  },
  async write(patch) {
    const updated = profile({ ...await store.read(), ...patch })
    localStorage.setItem(key, JSON.stringify(updated))
    return updated
  },
}
const root = createRoot(document.getElementById('app')!)
function previewLocale(): LocaleCode {
  const query=new URLSearchParams(location.search).get('locale')
  if (query) return resolveLocale(query)
  if (location.hash.length>1) return resolveLocale(location.hash.slice(1))
  return 'zh-CN'
}
function render() {
  const locale=previewLocale()
  document.documentElement.lang=locale
  document.title=copyFor(locale).pageTitle
  root.render(<Wardrobe store={store} visible={!document.hidden} locale={locale} preview/>)
}
document.addEventListener('visibilitychange', render)
render()
