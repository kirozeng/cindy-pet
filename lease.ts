// Several chats may be open at once, each with a page of its own. Only the one that holds the lease shows the pet.
// It lives in the plugin's own process, so it covers side chats, split panes and every window.
const TTL = 8000, KEPT = 64, CLIENT = /^[A-Za-z0-9._:-]{1,64}$/
export const clientOf = (raw: unknown) => typeof raw === 'string' && CLIENT.test(raw) ? raw : null

export function createLease() {
  let owner: { id: string, focused: boolean, seenAt: number } | null = null
  // A page that has let go must not get it back through a read that was still under way.
  const latest = new Map<string, number>()
  function remember(id: string, sequence: number) {
    latest.delete(id); latest.set(id, sequence)
    if (latest.size > KEPT) latest.delete(latest.keys().next().value!)
  }
  return {
    claim(id: string, focused: boolean, sequence: number) {
      if ((latest.get(id) ?? 0) > sequence) return { active: false }
      remember(id, sequence)
      const now = Date.now()
      if (owner && now < owner.seenAt) owner.seenAt = now // the clock was set back
      const free = !owner || now-owner.seenAt >= TTL || owner.id === id || focused && !owner.focused
      if (free) owner = { id, focused, seenAt: now }
      return { active: free }
    },
    release(id: string, sequence: number) {
      remember(id, sequence)
      const released = owner?.id === id
      if (released) owner = null
      return { active: false, released }
    },
  }
}
