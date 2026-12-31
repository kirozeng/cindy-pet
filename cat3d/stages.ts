// The build swaps a few modules of the chat page for the ones in this folder.
// They find each other through the mascot element, so pet.tsx stays untouched.
import { initial, type Profile } from '../profile.ts'
import { bodyOf } from './animals.ts'
import { outfitOf } from './fish.ts'
import { createFishStage } from './fishStage.ts'
import { createStage, type Stage } from './stage.ts'

/** What the controller asks of a stage, whoever is on it. */
const calls = ['front', 'turn', 'visible', 'motion', 'react', 'stopReaction', 'greet', 'stopGreeting', 'touched', 'earAt', 'hangs', 'climbs', 'swims', 'tailAt',
  'point', 'leave', 'typed', 'carryLook', 'carry', 'drop', 'dispose'] as const
type Shared = Pick<Stage, typeof calls[number]>

/** The place of one mascot. The controller holds on to it while the pet there changes between a fish and one with legs. */
function createPlace(el: HTMLElement, first: Profile) {
  let stage: Shared, wear: (profile: Profile, dark: boolean) => void, fish = false, visible = false, reduced = false
  function enter(pet: Profile) {
    fish = pet.pet === 'fish'
    if (fish) { const s = createFishStage(el, outfitOf(pet)); stage = s; wear = (profile, dark) => s.dress(outfitOf(profile), dark) }
    else { const s = createStage(el, bodyOf(pet)); stage = s; wear = (profile, dark) => s.wear(bodyOf(profile), profile, dark) }
  }
  enter(first)
  const shared = Object.fromEntries(calls.map(name => [name, (...args: unknown[]) => (stage[name] as (...args: unknown[]) => unknown)(...args)])) as Shared
  return {
    ...shared,
    visible(next: boolean) { visible = next; stage.visible(next) },
    motion(value: boolean) { reduced = value; stage.motion(value) },
    dress(profile: Profile, dark: boolean) {
      if (fish === (profile.pet === 'fish')) return wear(profile, dark)
      // One leaves and the other comes in. A nap and an unfinished task go on, a gesture does not.
      const absent = el.hasAttribute('data-absent')
      stage.dispose()
      for (const name of ['reaction', 'greeting', 'absent']) el.removeAttribute('data-'+name)
      enter(profile); wear(profile, dark); stage.motion(reduced); stage.visible(visible)
      // Attributes only tell of a change, so this one is said again.
      if (el.dataset.thinking !== undefined) el.dataset.thinking = el.dataset.thinking
      if (absent && !el.hasAttribute('data-absent')) el.dispatchEvent(new Event('presence'))
    },
  }
}
type Place = ReturnType<typeof createPlace>

const places = new Map<HTMLElement, Place>()
let worn: [Profile, boolean] | null = null

export function open(el: HTMLElement) {
  const place = createPlace(el, worn?.[0] ?? initial)
  places.set(el, place)
  if (worn) place.dress(...worn)
  return place
}
/** The place of a mascot. mascot.ts opens it before anything else asks. */
export const stageOf = (el: HTMLElement) => places.get(el)!
export function dress(profile: Profile, dark: boolean) {
  worn = [profile, dark]
  for (const place of places.values()) place.dress(...worn)
}
export function closeAll() {
  for (const place of places.values()) place.dispose()
  places.clear()
}
