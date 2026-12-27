// The breeds and their coats. Everything they are made of is in dog.ts.
import { coatOf, type BreedName, type CoatName, type Profile } from '../profile.ts'
import { breed, ears, tails, type Breed } from './dog.ts'
import type { Coat } from './look.ts'
import { cat, type Animal } from './rig.ts'

const cream = '#fdf4e6', snow = '#f7f7f5', dark = '#2f2a30', tan = '#c98a50'
/** Colours of one coat, with whatever measures go with it. */
type Paint = Breed & { fur: string, pattern?: Coat['pattern'] }
type Kind = Breed & { coats: Partial<Record<CoatName, Paint>> }

const kinds: Record<BreedName, Kind> = {
  puppy: { trim: [0,0,0,8.6], coats: {
    yellow: { fur: '#f0c078', colour: { ear: '#a9592f', tail: '#a9592f' } },
    brown: { fur: '#a9714a', colour: { ear: '#64402e', tail: '#64402e' } },
    white: { fur: '#f9eee0', colour: { ear: '#d9995a', tail: '#d9995a' } } } },
  village: { ear: ears.tipped, tail: tails.brush, coats: {
    yellow: { fur: '#dfa75f', head: [22.8,21,20.8], muzzle: [.62,12], ear: ears.button, tail: tails.curl, colour: { white: '#f8e6c6', muzzle: '#f8e6c6' }, mark: [0,.3,.24,0], trim: [.23,.25,0,0] },
    black: { fur: '#1c1b21' },
    patched: { fur: '#f9eee0', pattern: 'bib' } } },
  shiba: { head: [23.4,21,20.6], ear: ears.small, tail: tails.curl, mark: [0,.74,.24,0], trim: [.34,.3,0,0], coats: {
    red: { fur: '#dc8a48', colour: { white: cream, brow: cream, muzzle: cream } },
    black: { fur: dark, colour: { white: '#f3dfc0', brow: '#f3dfc0', muzzle: '#f3dfc0' } },
    cream: { fur: '#f1ddba', colour: { white: '#fffaf0', brow: '#fffaf0', muzzle: '#fffaf0' } } } },
  corgi: { muzzle: [.6,12], ear: ears.tall, tail: tails.stub, low: 7, stout: 1.08, mark: [3.4,.5,.34,0], trim: [.95,0,0,0], coats: {
    red: { fur: '#e09a55', colour: { white: cream, muzzle: cream } },
    tricolor: { fur: '#b9713c', colour: { white: cream, muzzle: cream, ear: dark, back: dark }, mark: [3.4,.5,.34,.62] } } },
  golden: { muzzle: [.66,12.5], ear: ears.close, tail: tails.plume, stout: 1.05, mark: [0,.3,.24,0], trim: [.3,.3,0,0], coats: {
    yellow: { fur: '#e0a75c', colour: { white: '#f3d8a8', ear: '#c98a45', muzzle: '#f3d8a8' } },
    cream: { fur: '#f3e1bd', colour: { white: '#fdf6e6', ear: '#e3c691', muzzle: '#fdf6e6' } },
    red: { fur: '#b96f39', colour: { white: '#dba468', ear: '#985528', muzzle: '#dba468' } } } },
  beagle: { muzzle: [.64,11.5], ear: ears.long, tail: tails.thin, trim: [.9,.36,0,0], coats: {
    tricolor: { fur: '#c47c43', colour: { white: cream, ear: '#96572f', back: '#40353a', muzzle: cream }, mark: [3.2,.3,.34,.5] },
    yellow: { fur: '#e2b071', colour: { white: cream, ear: '#cd9150', muzzle: cream }, mark: [3.2,.3,.34,0] } } },
  husky: { head: [23,21.2,20.6], muzzle: [.62,12], ear: ears.small, tail: tails.curl, mark: [-5,1.2,.24,0], trim: [.62,.25,0,0], coats: {
    gray: { fur: '#5d6675', colour: { white: snow, brow: snow, muzzle: snow } },
    black: { fur: '#2b2a31', colour: { white: snow, brow: snow, muzzle: snow } },
    red: { fur: '#ad6a43', colour: { white: snow, brow: snow, muzzle: snow } } } },
  frenchie: { head: [24.4,20,19.6], muzzle: [.78,6.5], ear: ears.bat, tail: tails.stub, low: 5, stout: 1.14, trim: [.22,0,0,0], coats: {
    gray: { fur: '#77737f', colour: { white: '#f7f3ec', muzzle: '#f7f3ec' }, mark: [2.6,.1,.24,0] },
    cream: { fur: '#eccfa3', colour: { white: '#fbf1de', muzzle: dark } },
    black: { fur: '#302d35', colour: { white: '#f7f3ec', muzzle: '#f7f3ec' }, mark: [2.6,.1,.3,0] } } },
  pug: { head: [24,21,20], muzzle: [.74,6.5], ear: ears.short, tail: tails.curl, low: 4, stout: 1.1, coats: {
    cream: { fur: '#e3c79c', colour: { ear: dark, muzzle: dark } },
    black: { fur: '#302d35' } } },
  dalmatian: { muzzle: [.64,11.5], ear: ears.leaf, tail: tails.thin, trim: [0,1,.34,0], coats: {
    black: { fur: '#faf6ee', colour: { ear: dark, back: dark } },
    brown: { fur: '#faf6ee', colour: { ear: '#7a4a32', back: '#7a4a32' } } } },
  border: { head: [21.8,21,20.8], muzzle: [.54,13.5], ear: ears.half, tail: tails.plume, mark: [3.6,0,.4,0], trim: [.62,.34,0,0], ruff: .62, coats: {
    black: { fur: '#26242b', colour: { white: cream, muzzle: cream, eye: '#b9773f' } },
    brown: { fur: '#87533a', colour: { white: cream, muzzle: cream } },
    gray: { fur: '#7d8797', colour: { white: snow, muzzle: snow } } } },
  poodle: { head: [21.4,20,19.6], muzzle: [.58,11], ear: ears.woolly, tail: tails.pompon,
    curls: [[0,20,1,11.5],[-9,18,2,8.5],[9,18,2,8.5],[0,18,-9,10],[-5,24,3,8],[5,24,2,8]], coats: {
      brown: { fur: '#b0764c' }, white: { fur: '#f7f0e4' }, black: { fur: '#35323a' } } },
}

const grown = new Map<string, Animal>()
/** The body that goes with a profile, and the coat for it. A dog is only made once somebody asks for it. */
export function bodyOf(profile: Profile): { animal: Animal, coat: Coat } {
  if (profile.pet === 'cat') return { animal: cat, coat: profile }
  const name = coatOf(profile), key = profile.dogBreed+name, { coats, ...measures } = kinds[profile.dogBreed], { fur, pattern = 'solid', ...paint } = coats[name]!
  const animal = grown.get(key) ?? breed({ ...measures, ...paint })
  grown.set(key, animal)
  return { animal, coat: { fur, eyes: '#fbf9f4', pattern, collar: profile.dogCollar } }
}
