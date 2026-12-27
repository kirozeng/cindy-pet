// The breeds so far. Everything they are made of is in dog.ts.
import { breed, ears, tails, type Breed } from './dog.ts'
import type { Coat } from './look.ts'

const cream = '#fdf4e6', dark = '#2f2a30'
const make = (name: string, fur: string, collar: Coat['collar'], shape: Breed, more: Partial<Coat> = {}) =>
  ({ name, animal: breed(shape), coat: { fur, eyes: '#fbf9f4', pattern: 'solid', collar, ...more } as Coat })

export const breeds = [
  make('小黑狗', '#1c1b21', 'none', {}),
  make('小花狗', '#f9eee0', 'scarf', {}, { pattern: 'bib' }),
  make('柴犬', '#dc8a48', 'scarf', { head: [23.5,19.5,19], muzzle: [9.6,25.6], ear: ears.small, tail: tails.curl, colour: { white: cream, brow: cream, muzzle: cream }, mark: [0,.86,.36,0], trim: [.34,.3,0] }),
  make('柯基', '#e09a55', 'bell', { head: [23,18.5,19], muzzle: [8.8,27], ear: ears.tall, tail: tails.stub, low: 7, stout: 1.08, colour: { white: cream, muzzle: cream }, mark: [3.4,.72,.42,0], trim: [.95,0,0] }),
  make('金毛', '#e0a75c', 'bell', { muzzle: [10.4,27.4], ear: ears.hanging, tail: tails.plume, stout: 1.05, colour: { white: '#f3d8a8', ear: '#c98a45', muzzle: '#f3d8a8' }, mark: [0,.55,.4,0], trim: [.3,.3,0] }),
  make('比格', '#c47c43', 'bell', { muzzle: [9.6,27], ear: ears.hanging, tail: tails.thin, colour: { white: cream, ear: '#96572f', back: '#40353a', muzzle: cream }, mark: [3.2,.62,.34,.5], trim: [.9,.36,0] }),
  make('哈士奇', '#5d6675', 'none', { head: [23,19.5,19], muzzle: [9.2,27], ear: ears.small, tail: tails.curl, colour: { white: '#f7f7f5', brow: '#f7f7f5', muzzle: '#f7f7f5' }, mark: [-5,1.35,.42,0], trim: [.62,.25,0] }, { eyes: '#a8dcff' }),
  make('法斗', '#77737f', 'none', { head: [26,18,18], muzzle: [13,22.5], ear: ears.bat, tail: tails.stub, low: 5, stout: 1.14, colour: { white: '#f7f3ec', muzzle: '#f7f3ec' }, mark: [2.6,.5,.4,0], trim: [.22,0,0] }),
  make('巴哥', '#e3c79c', 'bow', { head: [25,19.5,18.5], muzzle: [12.4,24], ear: ears.short, tail: tails.curl, low: 4, stout: 1.1, colour: { ear: dark, muzzle: dark, nose: '#5a5764' } }),
  make('斑点狗', '#faf6ee', 'bell', { muzzle: [9.4,27.6], ear: ears.short, tail: tails.thin, colour: { ear: dark, back: dark }, trim: [0,0,.34] }),
  make('边牧', '#26242b', 'none', { muzzle: [9,27.4], ear: ears.button, tail: tails.plume, colour: { white: cream, muzzle: cream }, mark: [3.4,.5,.5,0], trim: [.62,.3,0] }),
  make('贵宾', '#b0764c', 'bow', { head: [20.5,18,18], muzzle: [7.6,27], tail: tails.pompon,
    ear: { path: [[17,9,-1,7],[22.5,5,0,8.6],[25,-3,1,9.6],[25,-9,1.5,8.4]], root: [17,9], flat: .85, open: [0,50] },
    curls: [[0,20,1,11.5],[-9,18,2,8.5],[9,18,2,8.5],[0,18,-9,10],[-5,24,3,8],[5,24,2,8]] }),
]
