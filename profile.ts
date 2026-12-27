export const patterns = ['solid', 'tabby', 'bib', 'calico'] as const
export const collars = ['none', 'bell', 'bow', 'scarf'] as const
export const pets = ['cat', 'dog'] as const
/** Every breed with the coats it comes in, its usual one first. */
export const breeds = {
  puppy: ['yellow', 'brown', 'white'],
  village: ['yellow', 'black', 'patched'],
  shiba: ['red', 'black', 'cream'],
  corgi: ['red', 'tricolor'],
  golden: ['yellow', 'cream', 'red'],
  beagle: ['tricolor', 'yellow'],
  husky: ['gray', 'black', 'red'],
  frenchie: ['gray', 'cream', 'black'],
  pug: ['cream', 'black'],
  dalmatian: ['black', 'brown'],
  border: ['black', 'brown', 'gray'],
  poodle: ['brown', 'white', 'black'],
} as const
export type BreedName = keyof typeof breeds
export type CoatName = typeof breeds[BreedName][number]
/** The fields of the cat are the ones it has always had. The dog keeps its own next to them. */
export type Profile = {
  nickname: string
  fur: string
  eyes: string
  pattern: typeof patterns[number]
  collar: typeof collars[number]
  pet: typeof pets[number]
  dogName: string
  dogBreed: BreedName
  dogCoat: CoatName
  dogCollar: typeof collars[number]
}
/** What a coat of the cat is made of. */
export type CatCoat = Pick<Profile, 'fur' | 'eyes' | 'pattern' | 'collar'>

export const furs = ['#1c1b21', '#858fa4', '#f9eee0', '#e69a50', '#b27655', '#e6c29a', '#a496c9']
export const irises = ['#fbf9f4', '#9cdd85', '#64dbc4', '#77c6ff', '#bb9aff', '#ffcf63', '#bc7c50']
export const presets: CatCoat[] = [
  { fur: furs[0], eyes: irises[0], pattern: 'solid', collar: 'bell' },
  { fur: furs[3], eyes: irises[1], pattern: 'tabby', collar: 'scarf' },
  { fur: furs[2], eyes: irises[3], pattern: 'solid', collar: 'bow' },
  { fur: furs[0], eyes: irises[2], pattern: 'bib', collar: 'none' },
  { fur: furs[2], eyes: irises[6], pattern: 'calico', collar: 'bell' },
]
export const initial: Profile = { ...presets[0], nickname: '', pet: 'cat', dogName: '', dogBreed: 'puppy', dogCoat: 'yellow', dogCollar: 'none' }

/** 宿主原生设置可以单独修改每个字段，逐项校验后再绘制。 */
export function profile(raw: unknown): Profile {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Missing pet settings')
  const data = raw as Partial<Profile>
  const color = (value: unknown, fallback: string) =>
    typeof value === 'string' && /^#[a-f0-9]{6}$/i.test(value) ? value.toLowerCase() : fallback
  const name = (value: unknown) => typeof value === 'string' ? value.replace(/[\r\n\t]/g, ' ').trim().slice(0, 24) : ''
  const dogBreed = data.dogBreed && Object.hasOwn(breeds, data.dogBreed) ? data.dogBreed : initial.dogBreed
  return {
    nickname: name(data.nickname),
    fur: color(data.fur, initial.fur),
    eyes: color(data.eyes, initial.eyes),
    pattern: data.pattern && patterns.includes(data.pattern) ? data.pattern : initial.pattern,
    collar: data.collar && collars.includes(data.collar) ? data.collar : initial.collar,
    pet: data.pet && pets.includes(data.pet) ? data.pet : initial.pet,
    dogName: name(data.dogName),
    dogBreed,
    // Any coat may be saved on its own. Whether the breed comes in it is up to `coatOf`.
    dogCoat: data.dogCoat && Object.values(breeds).flat().includes(data.dogCoat) ? data.dogCoat : breeds[dogBreed][0],
    dogCollar: data.dogCollar && collars.includes(data.dogCollar) ? data.dogCollar : initial.dogCollar,
  }
}
/** The coat a dog really wears. */
export const coatOf = ({ dogBreed, dogCoat }: Pick<Profile, 'dogBreed' | 'dogCoat'>): CoatName =>
  (breeds[dogBreed] as readonly CoatName[]).includes(dogCoat) ? dogCoat : breeds[dogBreed][0]
