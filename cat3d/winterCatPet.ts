import type { Greeting } from './clips.ts'
import { stageOf } from './stages.ts'

export function winterCatPet(el: HTMLElement) {
  const stage = stageOf(el)
  function stop() { delete el.dataset.greeting; stage.stopGreeting() }
  return {
    stop,
    play(side: number, greeting: Greeting) {
      stop()
      el.dataset.greeting = greeting
      stage.greet(greeting, side, () => { if (el.dataset.greeting === greeting) delete el.dataset.greeting })
    },
  }
}
