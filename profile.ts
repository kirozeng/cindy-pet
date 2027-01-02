export const patterns = ['solid', 'tabby', 'bib', 'calico'] as const
export const collars = ['none', 'bell', 'bow', 'scarf'] as const
export const pets = ['cat', 'dog', 'fish', 'lizard', 'owl', 'turtle', 'sheep', 'duck', 'pony', 'rabbit'] as const
/** What a dog is put together from. */
export const dogEars = ['hanging', 'long', 'short', 'woolly', 'button', 'small', 'tall', 'round'] as const
export const dogTails = ['short', 'thin', 'curl', 'pompon', 'plume'] as const
export const dogPatterns = ['solid', 'patch', 'mask', 'blaze', 'muzzle', 'saddle', 'spots', 'patches'] as const
export const dogHairs = ['none', 'curls', 'tuft'] as const
/** What a fish is put together from, the whale among them. */
export const fishBodies = ['round', 'oval', 'tall', 'slim', 'whale'] as const
export const fishEyes = ['big', 'small', 'lazy'] as const
export const fishTails = ['round', 'fork', 'skirt', 'veil', 'fluke'] as const
export const fishFins = ['small', 'sail', 'wavy', 'spiky', 'none'] as const
export const fishExtras = ['none', 'whiskers', 'spines', 'spout'] as const
export const fishPatterns = ['solid', 'belly', 'bands', 'mask', 'patches', 'spots', 'halves', 'back'] as const
/** What a lizard is put together from: a gecko, a chameleon, a bearded dragon, or anything in between. */
export const lizardHeads = ['gecko', 'chameleon', 'dragon'] as const
/** Big eyes all of them, with a round pupil or a slit. How wide it is open is up to its mood, not to the settings. */
export const lizardEyes = ['round', 'slit'] as const
export const lizardBacks = ['smooth', 'spikes', 'crest'] as const
export const lizardTails = ['curl', 'fat', 'long'] as const
export const lizardPatterns = ['plain', 'spots', 'bands', 'leopard'] as const
export const lizardSkins = ['#7ccfae', '#a2ab74', '#f2c35a', '#e8743a', '#dd8fab', '#6d79bd', '#8a8f9d']
export const lizardBellies = ['#f3ead0', '#fbf3ea', '#f6dfa0', '#cfe8d6', '#f4b48e', '#e9c2d2', '#dcd8d0']
export const lizardMarks = ['#2f7d69', '#6a4a2c', '#8c3b22', '#8d4a63', '#3b3f6e', '#35323c', '#fbf3ea']
export const lizardIrises = ['#f0b45a', '#f3ead2', '#fffdf6', '#9cdd85', '#77c6ff', '#f08a7a', '#bb9aff']
export const lizardPupils = ['#17151a', '#4a2a1a', '#7a2424', '#1d4a3c', '#1f3566', '#4b2a66', '#8a5a12']
/** What an owl is put together from. */
export const owlEars = ['tufts', 'horns', 'none'] as const
export const owlFaces = ['twin', 'round'] as const
export const owlPatterns = ['plain', 'drops', 'bars', 'flecks'] as const
/** Colours that go together: back and wings, face and belly, markings, eyes, beak and feet. */
export const owlPaints = [
  ['#a9714a', '#f6dfb8', '#6b442c', '#ffbe3d', '#f0a23c'], ['#e2ab66', '#fdf4e6', '#b1743f', '#a5693a', '#f2b79a'], ['#f4efe6', '#fffdf8', '#6c7283', '#ffc933', '#55586a'], ['#6f86ad', '#eef1f5', '#3f527c', '#ff8a3d', '#f6c27e'],
  ['#e79aab', '#fff3f0', '#c0667c', '#a8566b', '#f6c27e'], ['#8fa77c', '#f3efd8', '#4f6a48', '#ffc933', '#f0a23c'], ['#35323c', '#cfc8d6', '#6f6380', '#77c6ff', '#f0a23c']]
export const [owlFeathers, owlBellies, owlMarks] = [0, 1, 2].map(i => owlPaints.map(paint => paint[i]))
export const owlIrises = ['#ffbe3d', '#a5693a', '#ffc933', '#ff8a3d', '#a8566b', '#9cdd85', '#77c6ff']
export const owlBeaks = ['#f0a23c', '#f2b79a', '#55586a', '#f6c27e', '#d9694f', '#8a8f9d', '#4a3a34']
/** What a turtle is put together from. Any head goes with any shell and any tail. */
export const turtleHeads = ['round', 'horned', 'finned'] as const
export const turtleBacks = ['dome', 'studded', 'scallop'] as const
export const turtleTails = ['stub', 'club', 'splash'] as const
export const turtlePatterns = ['plain', 'plates', 'petals', 'rings', 'waves'] as const
export const turtleSkins = ['#b9d08c', '#a9dde0', '#b7a6cb', '#f8dcbb', '#eadbe8', '#9aa0ae', '#fbf1e2']
export const turtleBellies = ['#f3e0b4', '#fbf3ea', '#f0e2d2', '#fbd9b8', '#d5e6d0', '#f6cfc4', '#dcd8e4']
export const turtleShells = ['#a9653f', '#e98a7d', '#56788a', '#e3b55e', '#7d64a8', '#5f8a5f', '#33323c']
export const turtleMarks = ['#cf9157', '#f6b3a3', '#7c9dab', '#f4d690', '#ab92cf', '#8fb67f', '#5b5b6c']
export const turtleRims = ['#f3e0b4', '#fdeee0', '#9dbcc2', '#cfae6e', '#d9c3e6', '#bcd6a4', '#8a5a3c']
export const turtleHorns = ['#f3e0b4', '#4fa9bd', '#f2d8ae', '#e98a7d', '#7d64a8', '#fbf3ea', '#5b5b6c']
/** What a sheep is put together from. */
export const sheepHorns = ['none', 'buds', 'curled'] as const
export const sheepWools = ['#f6ead8', '#fffaf2', '#d9a772', '#f2b8bf', '#a9c4e0', '#b8b2bf', '#3d3943']
export const sheepFaces = ['#5b4643', '#e8bb9a', '#fbeede', '#dcb497', '#a9714a', '#3f4257', '#2f2a30']
/** What a duck is put together from. */
export const duckHairs = ['none', 'tuft', 'sprigs'] as const
export const duckBills = ['small', 'wide'] as const
export const duckEyes = ['round', 'daze', 'calm', 'beads'] as const
export const duckPatterns = ['plain', 'belly', 'cap', 'ring'] as const
export const duckFeathers = ['#ffd451', '#fbf5ea', '#8cc4ea', '#f3e3c4', '#f7b3b8', '#b98d68', '#9aa5b8']
export const duckMarks = ['#f6b32c', '#f1dfbe', '#3d5f96', '#1f7f62', '#8a5a3c', '#dd6f7f', '#31405f']
export const duckBeaks = ['#f5832f', '#f3b13a', '#f6a548', '#e8694a', '#f2a7a0', '#8a8f9d', '#4a4650']
/** What a pony is put together from. With a horn it is a unicorn, with stripes a zebra. */
export const ponyHorns = ['none', 'horn'] as const
export const ponyManes = ['long', 'short', 'curly'] as const
export const ponyTails = ['straight', 'curly'] as const
export const ponyPatterns = ['plain', 'star', 'socks', 'spots', 'stripes'] as const
export const ponyCoats = ['#cd8a53', '#fbf4f1', '#9a5b3c', '#a9aeb9', '#3b3842', '#f9d9d3', '#f3d9a4']
/** For mane and tail, and for their ends. */
export const ponyHairs = ['#f1b973', '#f5a9c4', '#a99be8', '#8fd8cf', '#8fb2ee', '#f7f3ee', '#37323b']
/** What a rabbit is put together from. */
export const rabbitEars = ['up', 'half', 'lop'] as const
export const rabbitPatterns = ['plain', 'belly', 'dutch', 'tips'] as const
export const rabbitFurs = ['#d9b48f', '#fbf3ea', '#8797ab', '#d98545', '#4f3d3c', '#f0b4b4', '#b7aea6']
export const rabbitAccents = ['#fff4e4', '#fdf7ee', '#ecd3b4', '#d9a37c', '#8a6350', '#4f3d3c', '#f6c6c4']
/** The fields of the cat are the ones it has always had. The others keep their own next to them. */
export type Profile = {
  nickname: string
  fur: string
  eyes: string
  pattern: typeof patterns[number]
  collar: typeof collars[number]
  pet: typeof pets[number]
  dogName: string
  dogEars: typeof dogEars[number]
  dogTail: typeof dogTails[number]
  dogHair: typeof dogHairs[number]
  dogPattern: typeof dogPatterns[number]
  dogFur: string
  /** Ears, hair and markings. */
  dogAccent: string
  dogCollar: typeof collars[number]
  fishName: string
  fishBody: typeof fishBodies[number]
  fishEyes: typeof fishEyes[number]
  fishTail: typeof fishTails[number]
  /** The one on its back. */
  fishFin: typeof fishFins[number]
  fishExtra: typeof fishExtras[number]
  fishPattern: typeof fishPatterns[number]
  fishColor: string
  /** The markings. */
  fishAccent: string
  /** The edge of the fins. */
  fishTrim: string
  lizardName: string
  lizardHead: typeof lizardHeads[number]
  lizardEyes: typeof lizardEyes[number]
  lizardBack: typeof lizardBacks[number]
  lizardTail: typeof lizardTails[number]
  lizardPattern: typeof lizardPatterns[number]
  lizardSkin: string
  lizardBelly: string
  /** Spots, bands and rosettes. */
  lizardMark: string
  lizardIris: string
  lizardPupil: string
  lizardCollar: typeof collars[number]
  owlName: string
  owlEars: typeof owlEars[number]
  owlFace: typeof owlFaces[number]
  owlPattern: typeof owlPatterns[number]
  /** Back, head and wings. */
  owlFeather: string
  /** Face and belly. */
  owlBelly: string
  /** Markings and the ends of the wings. */
  owlMark: string
  owlIris: string
  /** Beak and feet. */
  owlBeak: string
  turtleName: string
  turtleHead: typeof turtleHeads[number]
  turtleBack: typeof turtleBacks[number]
  turtleTail: typeof turtleTails[number]
  turtlePattern: typeof turtlePatterns[number]
  turtleSkin: string
  /** The plate it lies on. */
  turtleBelly: string
  turtleShell: string
  /** What is drawn on the shell. */
  turtleMark: string
  /** The roll along the edge of the shell. */
  turtleRim: string
  /** Horns, knobs and the fin on its head. */
  turtleHorn: string
  turtleCollar: typeof collars[number]
  sheepName: string
  sheepHorns: typeof sheepHorns[number]
  sheepWool: string
  /** Face, ears and legs. */
  sheepFace: string
  sheepCollar: typeof collars[number]
  duckName: string
  duckHair: typeof duckHairs[number]
  duckBill: typeof duckBills[number]
  duckEyes: typeof duckEyes[number]
  duckPattern: typeof duckPatterns[number]
  duckFeather: string
  /** Markings and whatever stands up on its head. */
  duckMark: string
  /** Bill and feet. */
  duckBeak: string
  ponyName: string
  ponyHorn: typeof ponyHorns[number]
  ponyMane: typeof ponyManes[number]
  ponyTail: typeof ponyTails[number]
  ponyPattern: typeof ponyPatterns[number]
  ponyCoat: string
  /** Mane and tail. */
  ponyHair: string
  /** The ends of mane and tail. */
  ponyTip: string
  ponyCollar: typeof collars[number]
  rabbitName: string
  rabbitEars: typeof rabbitEars[number]
  rabbitPattern: typeof rabbitPatterns[number]
  rabbitFur: string
  /** Belly, face and paws, whichever the pattern has. */
  rabbitAccent: string
  rabbitCollar: typeof collars[number]
}
/** What a coat of the cat is made of. */
export type CatCoat = Pick<Profile, 'fur' | 'eyes' | 'pattern' | 'collar'>

export const furs = ['#1c1b21', '#858fa4', '#f9eee0', '#e69a50', '#b27655', '#e6c29a', '#a496c9']
export const irises = ['#fbf9f4', '#9cdd85', '#64dbc4', '#77c6ff', '#bb9aff', '#ffcf63', '#bc7c50']
export const dogFurs = ['#f0c078', '#dc8a48', '#a9714a', '#f9eee0', '#e3c79c', '#8a8f9d', '#2f2a30']
export const dogAccents = ['#a9592f', '#d9995a', '#64402e', '#fdf4e6', '#5d6675', '#2f2a30', '#f0c078']
export const fishColors = ['#ee7a35', '#f4cf4e', '#fbf4e8', '#f09aae', '#4fb8a0', '#4d6bfe', '#35313c']
export const fishAccents = ['#fbf9f4', '#ffe3bd', '#e8863a', '#e2512f', '#a9713a', '#2c4a96', '#3a3542']
export const fishTrims = ['#ffd9a6', '#f0c65a', '#ffd3da', '#a884e0', '#7fb1ea', '#4d6bfe', '#2a252c']
/** Colours that go together: body, markings and edge of the fins. */
export const fishPaints = [['#ee7a35', '#ffe3bd', '#ffd9a6'], ['#4fb8a0', '#e8f6d8', '#c4ecd0'], ['#f09aae', '#fff1ec', '#ffd3da'], ['#34508f', '#f2c95c', '#7fb1ea'], ['#f4cf4e', '#e8863a', '#fff0b0'], ['#8b6cc9', '#f3d8f4', '#d3a7ea'], ['#f7efe2', '#e2512f', '#f3b79a'], ['#35313c', '#e58a3c', '#8a8494']]
export const presets: CatCoat[] = [
  { fur: furs[0], eyes: irises[0], pattern: 'solid', collar: 'bell' },
  { fur: furs[3], eyes: irises[1], pattern: 'tabby', collar: 'scarf' },
  { fur: furs[2], eyes: irises[3], pattern: 'solid', collar: 'bow' },
  { fur: furs[0], eyes: irises[2], pattern: 'bib', collar: 'none' },
  { fur: furs[2], eyes: irises[6], pattern: 'calico', collar: 'bell' },
]
/** One of each kind, ready to wear. Everything stays free to mix afterwards. */
export const lizardKinds = {
  chameleon: { lizardHead: 'chameleon', lizardEyes: 'round', lizardBack: 'crest', lizardTail: 'curl', lizardPattern: 'plain', lizardSkin: lizardSkins[0], lizardBelly: lizardBellies[0], lizardMark: lizardMarks[0], lizardIris: lizardIrises[0], lizardPupil: lizardPupils[0] },
  gecko: { lizardHead: 'gecko', lizardEyes: 'slit', lizardBack: 'smooth', lizardTail: 'fat', lizardPattern: 'leopard', lizardSkin: lizardSkins[2], lizardBelly: lizardBellies[1], lizardMark: lizardMarks[1], lizardIris: lizardIrises[1], lizardPupil: lizardPupils[0] },
  dragon: { lizardHead: 'dragon', lizardEyes: 'round', lizardBack: 'spikes', lizardTail: 'long', lizardPattern: 'bands', lizardSkin: lizardSkins[3], lizardBelly: lizardBellies[1], lizardMark: lizardMarks[2], lizardIris: lizardIrises[2], lizardPupil: lizardPupils[0] },
} satisfies Record<string, Partial<Profile>>
export const owlKinds = {
  horned: { owlEars: 'horns', owlFace: 'twin', owlPattern: 'drops', owlFeather: owlFeathers[0], owlBelly: owlBellies[0], owlMark: owlMarks[0], owlIris: owlIrises[0], owlBeak: owlBeaks[0] },
  barn: { owlEars: 'none', owlFace: 'round', owlPattern: 'flecks', owlFeather: owlFeathers[1], owlBelly: owlBellies[1], owlMark: owlMarks[1], owlIris: owlIrises[1], owlBeak: owlBeaks[1] },
  snowy: { owlEars: 'none', owlFace: 'twin', owlPattern: 'bars', owlFeather: owlFeathers[2], owlBelly: owlBellies[2], owlMark: owlMarks[2], owlIris: owlIrises[2], owlBeak: owlBeaks[2] },
} satisfies Record<string, Partial<Profile>>
/** The three it comes as. Every part and colour of one goes with those of the others. */
export const turtleKinds = {
  pond: { turtleHead: 'round', turtleBack: 'dome', turtleTail: 'stub', turtlePattern: 'plates',
    turtleSkin: turtleSkins[0], turtleBelly: turtleBellies[0], turtleShell: turtleShells[0], turtleMark: turtleMarks[0], turtleRim: turtleRims[0], turtleHorn: turtleHorns[0] },
  // After the ankylosaurs: horns at the back of the head, rows of blunt knobs, a club for a tail.
  armored: { turtleHead: 'horned', turtleBack: 'studded', turtleTail: 'club', turtlePattern: 'plain',
    turtleSkin: turtleSkins[2], turtleBelly: turtleBellies[2], turtleShell: turtleShells[2], turtleMark: turtleMarks[2], turtleRim: turtleRims[2], turtleHorn: turtleHorns[2] },
  // After the sea: a shell like a scallop's, a breaking wave on its head and another for a tail.
  tide: { turtleHead: 'finned', turtleBack: 'scallop', turtleTail: 'splash', turtlePattern: 'waves',
    turtleSkin: turtleSkins[1], turtleBelly: turtleBellies[1], turtleShell: turtleShells[1], turtleMark: turtleMarks[1], turtleRim: turtleRims[1], turtleHorn: turtleHorns[1] },
} satisfies Record<string, Partial<Profile>>
/** Wool, face and horns that go together. */
export const sheepKinds = {
  cream: { sheepHorns: 'none', sheepWool: sheepWools[0], sheepFace: sheepFaces[0] },
  peach: { sheepHorns: 'none', sheepWool: sheepWools[0], sheepFace: sheepFaces[1] },
  caramel: { sheepHorns: 'curled', sheepWool: sheepWools[2], sheepFace: sheepFaces[2] },
  rose: { sheepHorns: 'none', sheepWool: sheepWools[3], sheepFace: sheepFaces[2] },
  mist: { sheepHorns: 'curled', sheepWool: sheepWools[4], sheepFace: sheepFaces[5] },
  black: { sheepHorns: 'buds', sheepWool: sheepWools[6], sheepFace: sheepFaces[3] },
} satisfies Record<string, Partial<Profile>>
/** What a duck looks like, without its name. */
export type Plumage = Pick<Profile, 'duckHair' | 'duckBill' | 'duckEyes' | 'duckPattern' | 'duckFeather' | 'duckMark' | 'duckBeak'>
const plumage = (duckHair: Plumage['duckHair'], duckBill: Plumage['duckBill'], eyes: Plumage['duckEyes'], duckPattern: Plumage['duckPattern'], duckFeather: string, duckMark: string, duckBeak: string): Plumage => ({ duckHair, duckBill, duckEyes: eyes, duckPattern, duckFeather, duckMark, duckBeak })
/** Ready to wear, everything free to mix afterwards. */
export const duckKinds = {
  duckling: plumage('tuft', 'small', 'round', 'plain', '#ffd451', '#f6b32c', '#f5832f'),
  mallard: plumage('none', 'wide', 'calm', 'ring', '#b98d68', '#1f7f62', '#f3b13a'),
  white: plumage('none', 'small', 'beads', 'plain', '#fbf5ea', '#f1dfbe', '#f59436'),
  dazed: plumage('sprigs', 'wide', 'daze', 'belly', '#8cc4ea', '#3d5f96', '#f6a548'),
  cocoa: plumage('tuft', 'small', 'beads', 'cap', '#f3e3c4', '#8a5a3c', '#f0973c'),
  night: plumage('sprigs', 'wide', 'round', 'ring', '#9aa5b8', '#31405f', '#f2b134'),
  peach: plumage('tuft', 'small', 'round', 'belly', '#f7b3b8', '#dd6f7f', '#f08a3e'),
  grape: plumage('none', 'wide', 'calm', 'cap', '#ece2f5', '#7a62ad', '#f3b13a'),
}
/** Ponies, unicorns and a zebra, each a whole set. */
export const ponyKinds = {
  pony: { ponyHorn: 'none', ponyMane: 'long', ponyTail: 'straight', ponyPattern: 'plain', ponyCoat: ponyCoats[0], ponyHair: ponyHairs[0], ponyTip: ponyHairs[0] },
  unicorn: { ponyHorn: 'horn', ponyMane: 'long', ponyTail: 'curly', ponyPattern: 'plain', ponyCoat: ponyCoats[1], ponyHair: ponyHairs[1], ponyTip: ponyHairs[2] },
  zebra: { ponyHorn: 'none', ponyMane: 'short', ponyTail: 'straight', ponyPattern: 'stripes', ponyCoat: ponyCoats[1], ponyHair: ponyHairs[6], ponyTip: ponyHairs[6] },
  chestnut: { ponyHorn: 'none', ponyMane: 'short', ponyTail: 'straight', ponyPattern: 'socks', ponyCoat: ponyCoats[2], ponyHair: ponyHairs[6], ponyTip: ponyHairs[6] },
  mint: { ponyHorn: 'horn', ponyMane: 'curly', ponyTail: 'curly', ponyPattern: 'plain', ponyCoat: ponyCoats[1], ponyHair: ponyHairs[3], ponyTip: ponyHairs[4] },
  dapple: { ponyHorn: 'none', ponyMane: 'curly', ponyTail: 'curly', ponyPattern: 'spots', ponyCoat: ponyCoats[3], ponyHair: ponyHairs[5], ponyTip: ponyHairs[5] },
} satisfies Record<string, Partial<Profile>>
/** Rabbits, each a whole set. */
export const rabbitKinds = {
  cream: { rabbitEars: 'up', rabbitPattern: 'belly', rabbitFur: rabbitFurs[0], rabbitAccent: rabbitAccents[0] },
  snow: { rabbitEars: 'half', rabbitPattern: 'plain', rabbitFur: rabbitFurs[1], rabbitAccent: rabbitAccents[2] },
  dusk: { rabbitEars: 'lop', rabbitPattern: 'dutch', rabbitFur: rabbitFurs[2], rabbitAccent: rabbitAccents[1] },
  caramel: { rabbitEars: 'up', rabbitPattern: 'belly', rabbitFur: rabbitFurs[3], rabbitAccent: rabbitAccents[0] },
  cocoa: { rabbitEars: 'half', rabbitPattern: 'tips', rabbitFur: rabbitFurs[4], rabbitAccent: rabbitAccents[2] },
  rose: { rabbitEars: 'lop', rabbitPattern: 'belly', rabbitFur: rabbitFurs[5], rabbitAccent: rabbitAccents[0] },
} satisfies Record<string, Partial<Profile>>
export const initial: Profile = { ...presets[0], nickname: '', pet: 'cat', dogName: '', dogEars: 'hanging', dogTail: 'short', dogHair: 'none', dogPattern: 'patch', dogFur: dogFurs[0], dogAccent: dogAccents[0], dogCollar: 'none',
  fishName: '', fishBody: 'round', fishEyes: 'big', fishTail: 'skirt', fishFin: 'small', fishExtra: 'none', fishPattern: 'belly', fishColor: '#ee7a35', fishAccent: '#ffe3bd', fishTrim: '#ffd9a6',
  lizardName: '', ...lizardKinds.chameleon, lizardCollar: 'none',
  owlName: '', ...owlKinds.horned,
  turtleName: '', ...turtleKinds.pond, turtleCollar: 'none',
  sheepName: '', ...sheepKinds.cream, sheepCollar: 'none',
  duckName: '', ...duckKinds.duckling,
  ponyName: '', ...ponyKinds.pony, ponyCollar: 'none',
  rabbitName: '', ...rabbitKinds.cream, rabbitCollar: 'none' }

/** 宿主原生设置可以单独修改每个字段，逐项校验后再绘制。 */
export function profile(raw: unknown): Profile {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Missing pet settings')
  const data = raw as Partial<Profile>
  const color = (value: unknown, fallback: string) =>
    typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value) ? value.toLowerCase() : fallback
  const name = (value: unknown) => typeof value === 'string' ? value.replace(/[\r\n\t]/g, ' ').trim().slice(0, 24) : ''
  const one = <T,>(items: readonly T[], value: T | undefined, fallback: T) => items.includes(value!) ? value! : fallback
  return {
    nickname: name(data.nickname),
    fur: color(data.fur, initial.fur),
    eyes: color(data.eyes, initial.eyes),
    pattern: one(patterns, data.pattern, initial.pattern),
    collar: one(collars, data.collar, initial.collar),
    pet: one(pets, data.pet, initial.pet),
    dogName: name(data.dogName),
    dogEars: one(dogEars, data.dogEars, initial.dogEars),
    dogTail: one(dogTails, data.dogTail, initial.dogTail),
    dogHair: one(dogHairs, data.dogHair, initial.dogHair),
    dogPattern: one(dogPatterns, data.dogPattern, initial.dogPattern),
    dogFur: color(data.dogFur, initial.dogFur),
    dogAccent: color(data.dogAccent, initial.dogAccent),
    dogCollar: one(collars, data.dogCollar, initial.dogCollar),
    fishName: name(data.fishName),
    fishBody: one(fishBodies, data.fishBody, initial.fishBody),
    fishEyes: one(fishEyes, data.fishEyes, initial.fishEyes),
    fishTail: one(fishTails, data.fishTail, initial.fishTail),
    fishFin: one(fishFins, data.fishFin, initial.fishFin),
    fishExtra: one(fishExtras, data.fishExtra, initial.fishExtra),
    fishPattern: one(fishPatterns, data.fishPattern, initial.fishPattern),
    fishColor: color(data.fishColor, initial.fishColor),
    fishAccent: color(data.fishAccent, initial.fishAccent),
    fishTrim: color(data.fishTrim, initial.fishTrim),
    lizardName: name(data.lizardName),
    lizardHead: one(lizardHeads, data.lizardHead, initial.lizardHead),
    lizardEyes: one(lizardEyes, data.lizardEyes, initial.lizardEyes),
    lizardBack: one(lizardBacks, data.lizardBack, initial.lizardBack),
    lizardTail: one(lizardTails, data.lizardTail, initial.lizardTail),
    lizardPattern: one(lizardPatterns, data.lizardPattern, initial.lizardPattern),
    lizardSkin: color(data.lizardSkin, initial.lizardSkin),
    lizardBelly: color(data.lizardBelly, initial.lizardBelly),
    lizardMark: color(data.lizardMark, initial.lizardMark),
    lizardIris: color(data.lizardIris, initial.lizardIris),
    lizardPupil: color(data.lizardPupil, initial.lizardPupil),
    lizardCollar: one(collars, data.lizardCollar, initial.lizardCollar),
    owlName: name(data.owlName),
    owlEars: one(owlEars, data.owlEars, initial.owlEars),
    owlFace: one(owlFaces, data.owlFace, initial.owlFace),
    owlPattern: one(owlPatterns, data.owlPattern, initial.owlPattern),
    owlFeather: color(data.owlFeather, initial.owlFeather),
    owlBelly: color(data.owlBelly, initial.owlBelly),
    owlMark: color(data.owlMark, initial.owlMark),
    owlIris: color(data.owlIris, initial.owlIris),
    owlBeak: color(data.owlBeak, initial.owlBeak),
    turtleName: name(data.turtleName),
    turtleHead: one(turtleHeads, data.turtleHead, initial.turtleHead),
    turtleBack: one(turtleBacks, data.turtleBack, initial.turtleBack),
    turtleTail: one(turtleTails, data.turtleTail, initial.turtleTail),
    turtlePattern: one(turtlePatterns, data.turtlePattern, initial.turtlePattern),
    turtleSkin: color(data.turtleSkin, initial.turtleSkin),
    turtleBelly: color(data.turtleBelly, initial.turtleBelly),
    turtleShell: color(data.turtleShell, initial.turtleShell),
    turtleMark: color(data.turtleMark, initial.turtleMark),
    turtleRim: color(data.turtleRim, initial.turtleRim),
    turtleHorn: color(data.turtleHorn, initial.turtleHorn),
    turtleCollar: one(collars, data.turtleCollar, initial.turtleCollar),
    sheepName: name(data.sheepName),
    sheepHorns: one(sheepHorns, data.sheepHorns, initial.sheepHorns),
    sheepWool: color(data.sheepWool, initial.sheepWool),
    sheepFace: color(data.sheepFace, initial.sheepFace),
    sheepCollar: one(collars, data.sheepCollar, initial.sheepCollar),
    duckName: name(data.duckName),
    duckHair: one(duckHairs, data.duckHair, initial.duckHair),
    duckBill: one(duckBills, data.duckBill, initial.duckBill),
    duckEyes: one(duckEyes, data.duckEyes, initial.duckEyes),
    duckPattern: one(duckPatterns, data.duckPattern, initial.duckPattern),
    duckFeather: color(data.duckFeather, initial.duckFeather),
    duckMark: color(data.duckMark, initial.duckMark),
    duckBeak: color(data.duckBeak, initial.duckBeak),
    ponyName: name(data.ponyName),
    ponyHorn: one(ponyHorns, data.ponyHorn, initial.ponyHorn),
    ponyMane: one(ponyManes, data.ponyMane, initial.ponyMane),
    ponyTail: one(ponyTails, data.ponyTail, initial.ponyTail),
    ponyPattern: one(ponyPatterns, data.ponyPattern, initial.ponyPattern),
    ponyCoat: color(data.ponyCoat, initial.ponyCoat),
    ponyHair: color(data.ponyHair, initial.ponyHair),
    ponyTip: color(data.ponyTip, initial.ponyTip),
    ponyCollar: one(collars, data.ponyCollar, initial.ponyCollar),
    rabbitName: name(data.rabbitName),
    rabbitEars: one(rabbitEars, data.rabbitEars, initial.rabbitEars),
    rabbitPattern: one(rabbitPatterns, data.rabbitPattern, initial.rabbitPattern),
    rabbitFur: color(data.rabbitFur, initial.rabbitFur),
    rabbitAccent: color(data.rabbitAccent, initial.rabbitAccent),
    rabbitCollar: one(collars, data.rabbitCollar, initial.rabbitCollar),
  }
}
/** Where each pet keeps its name and its collar. A fish has no neck to put one on, and those of an owl and a duck are under the chin. */
const fields = { cat: { name: 'nickname', collar: 'collar' }, dog: { name: 'dogName', collar: 'dogCollar' }, fish: { name: 'fishName', collar: null },
  lizard: { name: 'lizardName', collar: 'lizardCollar' },
  owl: { name: 'owlName', collar: null },
  turtle: { name: 'turtleName', collar: 'turtleCollar' },
  sheep: { name: 'sheepName', collar: 'sheepCollar' },
  duck: { name: 'duckName', collar: null },
  pony: { name: 'ponyName', collar: 'ponyCollar' },
  rabbit: { name: 'rabbitName', collar: 'rabbitCollar' } } as const
export const fieldsOf = (pet: Profile['pet']) => fields[pet]
/** What the pet of a profile wears around its neck. */
export function collarOf(pet: Profile) { const { collar } = fieldsOf(pet.pet); return collar ? pet[collar] : 'none' }
