import { bridge as flat } from '../bridge.ts'

/**
 * The SDK checks every window message against its JSON-RPC schema and logs the
 * ones that fail, 2 ms for each pointer event. pet.tsx listens before it
 * connects and the SDK only from then on, so pet events can end in between.
 */
export function bridge(...args: Parameters<typeof flat>): ReturnType<typeof flat> {
  const host = flat(...args)
  return {
    ...host,
    connect() {
      window.addEventListener('message', event => { if (event.data?.type === 'cindy:composer-pet') event.stopImmediatePropagation() }, { signal: host.signal })
      return host.connect()
    },
  }
}
