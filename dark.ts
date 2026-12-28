const media = matchMedia('(prefers-color-scheme: dark)')
/** 优先跟随沙箱内注入的主题，独立预览跟随系统。 */
export function isDark() {
  const scheme = getComputedStyle(document.documentElement).colorScheme
  return scheme === 'dark' || (scheme !== 'light' && media.matches)
}
/** Reports every change of theme until the returned function is called. */
export function watchDark(changed: (dark: boolean) => void) {
  let last = isDark()
  const sync = () => { const dark = isDark(); if (dark !== last) changed(last = dark) }
  const observer = new MutationObserver(sync)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] })
  media.addEventListener('change', sync)
  // Electron insertCSS changes the computed scheme without a DOM mutation.
  const watch = document.body.classList.contains('detail') ? window.setInterval(sync, 750) : undefined
  return () => { window.clearInterval(watch); observer.disconnect(); media.removeEventListener('change', sync) }
}
