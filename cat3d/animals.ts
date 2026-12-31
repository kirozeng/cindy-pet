// Which body goes with a profile. A dog or a lizard is only made once somebody asks for it.
import type { Profile } from '../profile.ts'
import { dogOf } from './dog.ts'
import { lizardOf } from './lizard.ts'
import { cat, type Animal } from './rig.ts'

/** Those with legs. A fish has a stage of its own, see stages.ts. */
type Legged = Exclude<Profile['pet'], 'fish'>
const bodies: Record<Legged, (profile: Profile) => Animal> = { cat: () => cat, dog: dogOf, lizard: lizardOf }
export const bodyOf = (profile: Profile) => bodies[profile.pet as Legged](profile)
