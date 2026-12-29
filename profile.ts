export const patterns = ['solid', 'tabby', 'bib', 'calico'] as const
export const collars = ['none', 'bell', 'bow', 'scarf'] as const
export const pets = ['cat', 'dog', 'fish'] as const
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
/** The fields of the cat are the ones it has always had. The dog and the fish keep their own next to them. */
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
export const initial: Profile = { ...presets[0], nickname: '', pet: 'cat', dogName: '', dogEars: 'hanging', dogTail: 'short', dogHair: 'none', dogPattern: 'patch', dogFur: dogFurs[0], dogAccent: dogAccents[0], dogCollar: 'none',
  fishName: '', fishBody: 'round', fishEyes: 'big', fishTail: 'skirt', fishFin: 'small', fishExtra: 'none', fishPattern: 'belly', fishColor: '#ee7a35', fishAccent: '#ffe3bd', fishTrim: '#ffd9a6' }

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
  }
}
/** Where each pet keeps its name and its collar. A fish has no neck to put one on. */
const fields = { cat: { name: 'nickname', collar: 'collar' }, dog: { name: 'dogName', collar: 'dogCollar' }, fish: { name: 'fishName', collar: null } } as const
export const fieldsOf = (pet: Profile['pet']) => fields[pet]
/** What the pet of a profile wears around its neck. */
export function collarOf(pet: Profile) { const { collar } = fieldsOf(pet.pet); return collar ? pet[collar] : 'none' }
