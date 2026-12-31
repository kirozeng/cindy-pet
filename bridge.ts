import { parsePerch, type Perch } from './perch.ts'
import { App } from '@modelcontextprotocol/ext-apps'
import { profile, type Profile } from './profile.ts'
import { resolveLocale, type LocaleCode } from './locale.ts'
import { version } from './ghost.json'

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
    morning:typeof data.state?.morning==='string' ? data.state.morning as string : null,
    // An older main.js knows of no lease. Then every page shows its pet, as before.
    leased:data.state?.lease?.active!==false}
}

const randomId = () => crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2,'0')).join('')

/** SDK、工具调用和生命周期共用同一个 App，挂载完成前先装好事件监听。 */
export function bridge(pet: boolean, changed: (visible: boolean, locale: LocaleCode, focused: boolean) => void, dispose: () => void | Promise<unknown>) {
  const app = new App({ name: 'Cindy Pet', version }, {}, { autoResize: !pet })
  const abort = new AbortController()
  const options = { ...limits, signal: abort.signal }
  const clientId = randomId()
  let connected = false
  let refreshQueued = false
  let lastVisible: boolean | undefined
  let lastFocused: boolean | undefined
  let lastLocale: LocaleCode | undefined
  let lastTheme: string | undefined
  function refresh() {
    if (abort.signal.aborted || !connected || refreshQueued) return
    refreshQueued = true
    queueMicrotask(() => {
      refreshQueued = false
      if (abort.signal.aborted || !connected) return
      const context = app.getHostContext()
      const host = context?.cindy as { window?: { visible?: boolean, focused?: boolean } } | undefined
      if (context?.theme && context.theme !== lastTheme) {
        document.documentElement.style.colorScheme = context.theme
        lastTheme = context.theme
      }
      const visible = !document.hidden && host?.window?.visible !== false
      const focused = pet && visible && host?.window?.focused === true // only the pets compete
      const locale = resolveLocale(context?.uiLocale ?? context?.locale)
      if (visible !== lastVisible || locale !== lastLocale || focused !== lastFocused) {
        lastVisible = visible
        lastFocused = focused
        lastLocale = locale
        changed(visible,locale,focused)
      }
    })
  }
  function stop() {
    if (abort.signal.aborted) return
    const done = dispose()
    abort.abort()
    return done
  }
  app.onhostcontextchanged = refresh
  // The host may take the page away as soon as this answers. Let go of the lease first, but do not hold things up.
  app.onteardown = async () => { await Promise.race([stop(), new Promise(done => setTimeout(done,200))]); return {} }
  document.addEventListener('visibilitychange', refresh, { signal: abort.signal })
  window.addEventListener('pagehide', () => { void stop() }, { signal: abort.signal })
  async function settings(args:Record<string,unknown>) {
    return settingsResult(await app.callServerTool({ name: 'pet_profile', arguments: args }, options))
  }
  /** With `focused` it also asks for the lease, or keeps it. */
  const snapshot=(focused?:boolean)=>settings({operation:'get',...focused!==undefined && {clientId,focused}})
  return {
    snapshot,
    async release() {
      if (connected) await app.callServerTool({ name: 'pet_profile', arguments: { operation: 'release', clientId } }, { timeout: 1000, maxTotalTimeout: 1000 }).catch(() => {})
    },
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
