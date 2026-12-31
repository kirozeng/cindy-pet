// Every deed of the dog, frame by frame, see deeds.mjs. node tests/dogs.mjs [ears ...], after a build.
import { parts, watch } from './deeds.mjs'

const { dogEars: [ears], dogTail: [tails], dogHair: [hair] } = await parts()
await watch('dog', ears.map((dogEars, i) => ({ dogEars, dogTail: tails[i%5], dogHair: hair[i%3] })))
