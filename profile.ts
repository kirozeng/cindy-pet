export const patterns = ['solid', 'tabby', 'bib', 'calico'] as const
export const collars = ['none', 'bell', 'bow', 'scarf'] as const
export const pets = ['cat', 'dog', 'lizard'] as const
/** What a dog is put together from. */
export const dogEars = ['hanging', 'long', 'short', 'woolly', 'button', 'small', 'tall', 'round'] as const
export const dogTails = ['short', 'thin', 'curl', 'pompon', 'plume'] as const
export const dogPatterns = ['solid', 'patch', 'mask', 'blaze', 'muzzle', 'saddle', 'spots', 'patches'] as const
export const dogHairs = ['none', 'curls', 'tuft'] as const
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
/** The fields of the cat are the ones it has always had. The dog and the lizard keep their own next to them. */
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
}
/** What a coat of the cat is made of. */
export type CatCoat = Pick<Profile, 'fur' | 'eyes' | 'pattern' | 'collar'>

export const furs = ['#1c1b21', '#858fa4', '#f9eee0', '#e69a50', '#b27655', '#e6c29a', '#a496c9']
export const irises = ['#fbf9f4', '#9cdd85', '#64dbc4', '#77c6ff', '#bb9aff', '#ffcf63', '#bc7c50']
export const dogFurs = ['#f0c078', '#dc8a48', '#a9714a', '#f9eee0', '#e3c79c', '#8a8f9d', '#2f2a30']
export const dogAccents = ['#a9592f', '#d9995a', '#64402e', '#fdf4e6', '#5d6675', '#2f2a30', '#f0c078']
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
export const initial: Profile = { ...presets[0], nickname: '', pet: 'cat', dogName: '', dogEars: 'hanging', dogTail: 'short', dogHair: 'none', dogPattern: 'patch', dogFur: dogFurs[0], dogAccent: dogAccents[0], dogCollar: 'none',
  lizardName: '', ...lizardKinds.chameleon, lizardCollar: 'none' }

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
  }
}
/** Where each pet keeps its name and its collar. */
export const fields = {
  cat: { name: 'nickname', collar: 'collar' }, dog: { name: 'dogName', collar: 'dogCollar' }, lizard: { name: 'lizardName', collar: 'lizardCollar' },
} as const satisfies Record<Profile['pet'], object>
/** What the pet of a profile wears around its neck. */
export const collarOf = (profile: Profile) => profile[fields[profile.pet].collar]
