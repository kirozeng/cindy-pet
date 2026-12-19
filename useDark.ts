import { useEffect, useState } from 'react'

/** 优先跟随沙箱内注入的主题，独立预览跟随系统。 */
export function useDark(): boolean {
  const read = () => {
    const scheme = getComputedStyle(document.documentElement).colorScheme
    return scheme === 'dark' || (scheme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)
  }
  const [dark, set] = useState(read)
  useEffect(() => {
    const sync = () => set(read())
    const observer = new MutationObserver(sync)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] })
    const media = matchMedia('(prefers-color-scheme: dark)')
    media.addEventListener('change', sync)
    // Electron insertCSS changes the computed scheme without a DOM mutation.
    const watch = document.body.classList.contains('detail') ? window.setInterval(sync, 750) : undefined
    sync()
    return () => { window.clearInterval(watch); observer.disconnect(); media.removeEventListener('change', sync) }
  }, [])
  return dark
}
