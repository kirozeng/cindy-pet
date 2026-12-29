import { createRoot } from 'react-dom/client'
import { bridge } from './cat3d/bridge.ts'
import { Wardrobe } from './cat3d/Wardrobe.tsx'
import { copyFor, type LocaleCode } from './locale.ts'

const root = createRoot(document.getElementById('app')!)
let locale: LocaleCode = 'en'
function render(visible: boolean) {
  const copy=copyFor(locale)
  document.documentElement.lang=locale
  document.title=copy.pageTitle
  root.render(<Wardrobe store={host.store} visible={visible} locale={locale}/>)
}
const host = bridge(false, (visible, nextLocale) => {
  locale=nextLocale
  render(visible)
}, () => root.unmount())
void host.connect().catch(() => {
  const copy=copyFor(locale)
  root.render(<main role="alert">{copy.connectionError}<button onClick={() => location.reload()}>{copy.retry}</button></main>)
})
