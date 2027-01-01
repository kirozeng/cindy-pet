// Every deed of the owl, frame by frame, see deeds.mjs. node tests/owls.mjs [0-5 ...], after a build.
import { owlKinds } from '../profile.ts'
import { page, watch } from './deeds.mjs'

// What it does on its own, on top of what it is asked for.
await page.evaluate(() => groups.push(['小猫头鹰的习惯', ['swivel', 'tilt', 'watch', 'ruffle', 'preen', 'limber', 'half', 'call', 'shuffle', 'flutter', ...['beat', 'soar', 'round', 'song', 'sway', 'bow'].map(name => 'glad-'+name)].map(name => [name, 'idle-'+name])]))
// The three kinds, and three that mix their parts: both faces under all ears.
await watch('owl', [
  owlKinds.horned, owlKinds.barn, owlKinds.snowy, { ...owlKinds.barn, owlEars: 'horns', owlPattern: 'plain' }, { ...owlKinds.horned, owlEars: 'tufts', owlFace: 'round', owlPattern: 'bars' }, { ...owlKinds.snowy, owlEars: 'tufts', owlPattern: 'flecks' },
], { restless: true })
