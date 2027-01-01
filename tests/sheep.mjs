// Every deed of the sheep, frame by frame, see deeds.mjs. node tests/sheep.mjs [0-3 ...], after a build.
import { watch } from './deeds.mjs'

const sheep = (sheepHorns, sheepWool, sheepFace) => ({ sheepHorns, sheepWool, sheepFace })
await watch('sheep', [sheep('none', '#f6ead8', '#5b4643'), sheep('curled', '#d9a772', '#fbeede'), sheep('buds', '#3d3943', '#dcb497'), sheep('curled', '#a9c4e0', '#3f4257')], { restless: true, pop: 400 }) // its edge is so curly that half a pixel up and down, at the bottom of a bounce, already changes 370
