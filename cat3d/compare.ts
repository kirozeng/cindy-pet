// Page to look at the released look and the vinyl one next to each other: the same pet does the same thing at the same time.
// tests/compare.mjs bundles this file twice, against the released sources and against these.
import { bodyOf } from './animals.ts'
import { outfitOf } from './fish.ts'
import { createFishStage } from './fishStage.ts'
import { createStage } from './stage.ts'
import { idles } from './lizardClips.ts'
import { initial, type Profile } from '../profile.ts'

export type Deed = [name: string, script: string, ms: number]
/** One pet in a room. */
export function side(room: HTMLElement, more: Partial<Profile>, dark: boolean) {
  const el = document.createElement('span'), profile = { ...initial, ...more }
  el.className = 'winter-mascot'; el.dataset.show = ''; room.append(el)
  const stage = profile.pet === 'fish' ? createFishStage(el, outfitOf(profile)) : createStage(el, bodyOf(profile))
  if ('dress' in stage) stage.dress(outfitOf(profile), dark); else stage.wear(bodyOf(profile), profile, dark)
  stage.motion(false)
  let timers: number[] = []
  const later = (run: () => void, ms: number) => timers.push(window.setTimeout(run, ms)), none = () => {}
  const calm = () => { timers.forEach(clearTimeout); timers = []; for (const name of ['napping', 'task', 'knock', 'held', 'falling', 'grip', 'bored', 'yawn']) el.removeAttribute('data-'+name); el.style.removeProperty('--body-y') }
  /** `a+b=900>c`: `a` and `b` at once, `c` 900 ms later. `!` is a greeting, `:` a passing state and its time. */
  function play(script: string) {
    calm()
    const next = ([first, ...rest]: string[]) => {
      const [names, ms] = first.split('=')
      el.removeAttribute('data-held')
      for (const name of names.split('+')) {
        const [, id, sign, time] = /^([\w-]+)([!:])?(\d+)?$/.exec(name)!
        if (id === 'nap') el.toggleAttribute('data-napping')
        else if (id === 'task') el.dataset.task = ['', 'running', 'waiting', 'failed'][+time]
        else if (id.startsWith('idle-')) { if ('act' in stage) stage.act(idles[id.slice(5)]) }
        else if (sign === '!') stage.greet(id as Parameters<typeof stage.greet>[0], 1, none)
        else if (sign === ':' || id === 'held') { el.setAttribute('data-'+id, ''); if (id === 'held') el.style.setProperty('--body-y', '1.4'); if (time) later(() => el.removeAttribute('data-'+id), +time) }
        else stage.react(id as Parameters<typeof stage.react>[0], 1, undefined, none)
      }
      if (rest.length) later(() => next(rest), +(ms ?? /:(\d+)/.exec(names)![1]))
    }
    next(script.split('>'))
  }
  return { play, calm, turn: stage.turn, visible: stage.visible, remove() { calm(); stage.dispose(); el.remove() } }
}
export type Side = typeof side
