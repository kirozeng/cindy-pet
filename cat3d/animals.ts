// Which body goes with a profile. A dog or a lizard is only made once somebody asks for it.
import type { Profile } from '../profile.ts'
import { dogOf } from './dog.ts'
import { lizardOf } from './lizard.ts'
import { cat, type Animal } from './rig.ts'

const bodies: Record<Profile['pet'], (profile: Profile) => Animal> = { cat: () => cat, dog: dogOf, lizard: lizardOf }
export const bodyOf = (profile: Profile) => bodies[profile.pet](profile)
