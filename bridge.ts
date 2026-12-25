import { parsePerch, type Perch } from './perch.ts'
import { App } from '@modelcontextprotocol/ext-apps'
import { profile, type Profile } from './profile.ts'
import { resolveLocale, type LocaleCode } from './locale.ts'
import { version } from './composer.json'

const limits = { timeout: 10_000, maxTotalTimeout: 10_000 }
export interface Store {
  read(): Promise<Profile>
  write(patch: Partial<Profile>): Promise<Profile>
}

function settingsResult(reply: Awaited<ReturnType<App['callServerTool']>>) {
  if (reply.isError) throw new Error('Cindy rejected the request')
  const text = reply.content?.find(block => block.type === 'text')?.text
  const data = reply.structuredContent ?? (typeof text === 'string' ? JSON.parse(text) : null)
  if (!data || data.ok === false || data.errorCode) throw new Error('Settings unavailable')
  return {value:profile(data.state?.value),perch:parsePerch(data.state?.perch),
    morning:typeof data.state?.morning==='string' ? data.state.morning as string : null}
}

/** SDK、工具调用和生命周期共用同一个 App，挂载完成前先装好事件监听。 */
export function bridge(pet: boolean, changed: (visible: boolean, locale: LocaleCode) => void, dispose: () => void) {
  const app = new App({ name: 'Cindy Pet', version }, {}, { autoResize: !pet })
  const abort = new AbortController()
  const options = { ...limits, signal: abort.signal }
  let connected = false
  let refreshQueued = false
  let lastVisible: boolean | undefined
  let lastLocale: LocaleCode | undefined
  let lastTheme: string | undefined
  function refresh() {
    if (abort.signal.aborted || !connected || refreshQueued) return
    refreshQueued = true
    queueMicrotask(() => {
      refreshQueued = false
      if (abort.signal.aborted || !connected) return
      const context = app.getHostContext()
      const host = context?.cindy as { window?: { visible?: boolean } } | undefined
      if (context?.theme && context.theme !== lastTheme) {
        document.documentElement.style.colorScheme = context.theme
        lastTheme = context.theme
      }
      const visible = !document.hidden && host?.window?.visible !== false
      const locale = resolveLocale(context?.uiLocale ?? context?.locale)
      if (visible !== lastVisible || locale !== lastLocale) {
        lastVisible = visible
        lastLocale = locale
        changed(visible,locale)
      }
    })
  }
  function stop() {
    if (abort.signal.aborted) return
    abort.abort()
    dispose()
  }
  app.onhostcontextchanged = refresh
  app.onteardown = () => { stop(); return {} }
  document.addEventListener('visibilitychange', refresh, { signal: abort.signal })
  window.addEventListener('pagehide', stop, { signal: abort.signal })
  async function settings(args:Record<string,unknown>) {
    return settingsResult(await app.callServerTool({ name: 'pet_profile', arguments: args }, options))
  }
  const snapshot=()=>settings({operation:'get'})
  return {
    snapshot,
    async morning(){await settings({operation:'morning'})},
    async land(value:Perch){await settings({operation:'land',...value})},
    store: { read: async () => (await snapshot()).value,
      write: async patch => (await settings({operation:'update',patch})).value } as Store,
    async open() {
      const result = await app.callServerTool({ name: 'cindy.ui.open', arguments: { viewId: 'wardrobe' } }, options)
      if (result.isError) throw new Error('Wardrobe unavailable')
    },
    async connect() {
      try {
        await app.connect(undefined, options)
        connected = true
        refresh()
      } catch (error) {
        if (abort.signal.aborted) return
        await app.close().catch(() => {})
        throw error
      }
    },
    signal: abort.signal,
  }
}
