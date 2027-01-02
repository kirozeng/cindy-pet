// Which body goes with a profile. All but the cat are only made once somebody asks for it.
import type { Profile } from '../profile.ts'
import { dogOf } from './dog.ts'
import { duckOf } from './duck.ts'
import { lizardOf } from './lizard.ts'
import { owlOf } from './owl.ts'
import { ponyOf } from './pony.ts'
import { rabbitOf } from './rabbit.ts'
import { cat, type Animal } from './rig.ts'
import { turtleOf } from './turtle.ts'
import { sheepOf } from './sheep.ts'

/** Those with legs. A fish has a stage of its own, see stages.ts. */
type Legged = Exclude<Profile['pet'], 'fish'>
const bodies: Record<Legged, (profile: Profile) => Animal> = { cat: () => cat, dog: dogOf, lizard: lizardOf, owl: owlOf, turtle: turtleOf, sheep: sheepOf, duck: duckOf, pony: ponyOf, rabbit: rabbitOf }
export const bodyOf = (profile: Profile) => bodies[profile.pet as Legged](profile)
