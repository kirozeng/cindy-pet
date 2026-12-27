import { initial, type CatCoat, type Profile } from './profile.ts'

export const sameProfile = (a: Profile, b: Profile) => (Object.keys(initial) as (keyof Profile)[]).every(key => a[key] === b[key])
export function sameAppearance(a: CatCoat, b: CatCoat) {
  return a.fur === b.fur && a.eyes === b.eyes && a.pattern === b.pattern && a.collar === b.collar
}

export type EditStatus = 'loading' | 'ready' | 'saving' | 'saved' | 'readError' | 'writeError'

export function canReload(status: EditStatus, dirty: boolean) {
  return !dirty && (status === 'ready' || status === 'saved')
}

// A late response must neither update the page nor clear the next visible session's read.
export function createProfileReader<T=Profile>() {
  let pending: symbol | undefined
  function invalidate() { pending = undefined }
  async function refresh(read: () => Promise<T>, apply: (value: T) => void, failed?: () => void) {
    if (pending) return
    const request = Symbol()
    pending = request
    let value:T
    try {
      value = await read()
    } catch {
      if (pending !== request) return
      pending = undefined
      failed?.()
      return
    }
    if (pending !== request) return
    pending = undefined
    apply(value)
  }
  return { refresh, invalidate }
}
