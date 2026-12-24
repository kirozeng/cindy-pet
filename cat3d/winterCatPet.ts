import { winterCatPet as flat } from '../winterCatPet.ts'
import { stageOf } from './stages.ts'

export function winterCatPet(el: HTMLElement): ReturnType<typeof flat> {
  const svg = flat(el)
  function stop() { svg.stop(); delete el.dataset.greeting; stageOf(el)?.stopGreeting() }
  return {
    stop,
    play(side, greeting) {
      const stage = stageOf(el)
      if (!stage) { svg.play(side, greeting); return }
      stop()
      // mascot.ts looks for ears in the hidden SVG. Ask the skull instead.
      const ear = stage.tappedEar()
      if (ear) { side = ear; greeting = 'nuzzle' }
      el.dataset.greeting = greeting
      stage.greet(greeting, side, () => { if (el.dataset.greeting === greeting) delete el.dataset.greeting })
    },
  }
}
