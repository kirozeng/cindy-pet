// The breeds so far. Everything they are made of is in dog.ts.
import { breed, ears, tails, type Breed } from './dog.ts'
import type { Coat } from './look.ts'

const cream = '#fdf4e6', dark = '#2f2a30'
const make = (name: string, fur: string, collar: Coat['collar'], shape: Breed, more: Partial<Coat> = {}) =>
  ({ name, animal: breed(shape), coat: { fur, eyes: '#fbf9f4', pattern: 'solid', collar, ...more } as Coat })

export const breeds = [
  make('小黄狗', '#f0c078', 'none', { colour: { ear: '#a9592f', tail: '#a9592f' }, trim: [0,0,0,8.6] }),
  make('小黑狗', '#1c1b21', 'bell', { ear: ears.tipped, tail: tails.brush }),
  make('小花狗', '#f9eee0', 'scarf', { ear: ears.tipped, tail: tails.brush }, { pattern: 'bib' }),
  make('柴犬', '#dc8a48', 'scarf', { head: [23.4,21,20.6], ear: ears.small, tail: tails.curl, colour: { white: cream, brow: cream, muzzle: cream }, mark: [0,.74,.36,0], trim: [.34,.3,0,0] }),
  make('柯基', '#e09a55', 'bell', { muzzle: [.6,12], ear: ears.tall, tail: tails.stub, low: 7, stout: 1.08, colour: { white: cream, muzzle: cream }, mark: [3.4,.5,.42,0], trim: [.95,0,0,0] }),
  make('金毛', '#e0a75c', 'bell', { muzzle: [.66,12.5], tail: tails.plume, stout: 1.05, colour: { white: '#f3d8a8', ear: '#c98a45', muzzle: '#f3d8a8' }, mark: [0,.3,.4,0], trim: [.3,.3,0,0] }),
  make('比格', '#c47c43', 'bell', { muzzle: [.64,11.5], tail: tails.thin, colour: { white: cream, ear: '#96572f', back: '#40353a', muzzle: cream }, mark: [3.2,.3,.34,.5], trim: [.9,.36,0,0] }),
  make('哈士奇', '#5d6675', 'none', { head: [23,21.2,20.6], muzzle: [.62,12], ear: ears.small, tail: tails.curl, colour: { white: '#f7f7f5', brow: '#f7f7f5', muzzle: '#f7f7f5' }, mark: [-5,1.2,.42,0], trim: [.62,.25,0,0] }),
  make('法斗', '#77737f', 'none', { head: [24.4,20,19.6], muzzle: [.78,6.5], ear: ears.bat, tail: tails.stub, low: 5, stout: 1.14, colour: { white: '#f7f3ec', muzzle: '#f7f3ec' }, mark: [2.6,.1,.4,0], trim: [.22,0,0,0] }),
  make('巴哥', '#e3c79c', 'bow', { head: [24,21,20], muzzle: [.74,6.5], ear: ears.short, tail: tails.curl, low: 4, stout: 1.1, colour: { ear: dark, muzzle: dark } }),
  make('斑点狗', '#faf6ee', 'bell', { muzzle: [.64,11.5], ear: ears.short, tail: tails.thin, colour: { ear: dark, back: dark }, trim: [0,1,.34,0] }),
  make('边牧', '#26242b', 'none', { muzzle: [.6,12], ear: ears.button, tail: tails.plume, colour: { white: cream, muzzle: cream }, mark: [3.4,.2,.5,0], trim: [.62,.3,0,0] }),
  make('贵宾', '#b0764c', 'bow', { head: [21.4,20,19.6], muzzle: [.58,11], tail: tails.pompon,
    ear: { path: [[17,9,-1,7],[22.5,5,0,8.6],[25,-3,1,9.6],[25,-9,1.5,8.4]], root: [17,9], flat: .85, open: [0,50] },
    curls: [[0,20,1,11.5],[-9,18,2,8.5],[9,18,2,8.5],[0,18,-9,10],[-5,24,3,8],[5,24,2,8]] }),
]
