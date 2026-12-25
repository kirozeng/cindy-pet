// What the task in this chat is doing, as the host tells it, and how much of an
// ending it deserves. Knows nothing about cats, clocks or the page.
export type Activity = 'idle' | 'running' | 'waiting' | 'failed'
export const activityOf = (raw: unknown): Activity => raw === 'running' || raw === 'waiting' || raw === 'failed' ? raw : 'idle'

/** Work shorter than this only gets a nod. */
export const BRIEF_MS = 10_000
/** Work longer than this gets the big party. */
export const LONG_MS = 5*60_000
/** The end has to last this long. A plan that asks for approval ends its turn first. */
export const SETTLE_MS = 300
/** It keeps you company after a failure for this long, then gets up by itself. */
export const COMFORT_MS = 3*60_000

export type Ending = 'noted' | 'done' | 'triumph'
export type Change = 'begin' | 'end' | null

export function createTask() {
  let activity: Activity = 'idle'
  // One job runs from the first `running` to the last, questions in between included.
  let job: { worked: number, since: number, whole: boolean } | null = null
  return {
    get activity() { return activity },
    /** `whole` is false when nobody saw it begin. Then its length is only a lower bound. */
    change(next: Activity, now: number, whole = true): Change {
      const was = activity
      if (next === was) return null
      activity = next
      if (was === 'running' && job) { job.worked += now-job.since; job.since = now }
      if (next === 'running') {
        if (job) { job.since = now; return null }
        job = { worked: 0, since: now, whole }
        return 'begin'
      }
      if (next === 'waiting') return null
      if (next === 'idle' && was === 'running') return 'end' // still its job, until settled
      job = null
      return null
    },
    /** Nobody was looking. Whatever happens meanwhile is neither counted nor known. */
    unseen(now: number) {
      if (activity === 'idle') job = null // its end never settled
      if (!job) return
      if (activity === 'running') { job.worked += now-job.since; job.since = now }
      job.whole = false
    },
    seen(now: number) { if (job) job.since = now },
    /** The end has settled. Says how to mark it. */
    settle(): Ending {
      const { worked, whole } = job ?? { worked: 0, whole: false }
      job = null
      return worked >= LONG_MS ? 'triumph' : whole && worked < BRIEF_MS ? 'noted' : 'done'
    },
    forget() { job = null },
  }
}
