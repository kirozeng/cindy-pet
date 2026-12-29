import { createRoot } from 'react-dom/client'
import { Wardrobe } from './cat3d/Wardrobe.tsx'
import { storage } from './storage.ts'
import { copyFor, resolveLocale, type LocaleCode } from './locale.ts'

const root = createRoot(document.getElementById('app')!)
let locale: LocaleCode = 'en'
function render() {
  const copy=copyFor(locale)
  document.documentElement.lang = locale
  document.title = copy.pageTitle
  root.render(<Wardrobe store={storage} visible={!document.hidden} locale={locale}
    detail={document.body.dataset.mode === 'composer' ? 'composer' : 'local'}/>)
}
render()
document.addEventListener('visibilitychange', render)
void fetch('/app-context', { signal: AbortSignal.timeout(4000) }).then(r=>r.json()).then(({context})=>{
  locale = resolveLocale(context.uiLocale ?? context.locale)
  render()
}).catch(()=>{})
