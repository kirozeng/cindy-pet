// The colours of a cat, in the form the shaders take them.
import { ginger, charcoal, contrast, ink } from '../coat.ts'
import { patterns, type CatCoat } from '../profile.ts'
import type { Look } from './gl.ts'

export const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
export const blend = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t)

/** The rim that sets a pet off from the chat, light or dark. */
export function rims(dark: boolean) {
  const [uRimA, uRimB, uRimC] = (dark ? ['#91c5e3', '#847888', '#efa397'] : ['#7891ad', '#5e555e', '#ac7b78']).map(rgb)
  return { uRimA, uRimB, uRimC }
}
export function lookOf(cat: CatCoat, dark: boolean): Look {
  const fur = rgb(cat.fur), line = rgb(ink(cat.fur))
  const luminous = ink(cat.fur) === '#fbf9f4', calico = cat.pattern === 'calico'
  // White on white would not show. A white cow cat wears black patches instead, pattern 4 of the shader.
  const cow = cat.pattern === 'bib' && contrast(cat.fur, '#fbf9f4') < 1.5, patched = calico || cow, patch = cow ? charcoal : ginger
  const pads = rgb(contrast(cat.fur, '#e8838c') >= 2 ? '#e8838c' : luminous ? '#ffbfc5' : '#8e2849')
  const darkIris = contrast(cat.eyes, '#1c1b21') < 2.4
  const near = patched ? Math.min(contrast(patch, cat.eyes), contrast(charcoal, cat.eyes)) : contrast(cat.fur, cat.eyes)
  return {
    fur,
    coat: {
      // In the order of the materials in rig.ts. 1–4 are the coat's own colours, 6 is the inner ear.
      uPal: [fur, rgb('#fbf9f4'), blend(fur, line, .42), rgb(patch), rgb(charcoal), rgb('#d83a43'), blend(fur, pads, luminous ? .30 : .38),
        ...['#218c83', '#9472be', '#e3e6ec', '#6b7280', '#bb98db'].map(rgb), pads].flat(),
      uPattern: cow ? 4 : patterns.indexOf(cat.pattern),
      uEye: rgb(cat.eyes), uPupil: rgb(darkIris ? '#100e14' : '#1c1b21'), uInk: patched ? rgb('#19171e') : near < 2.6 ? rgb(ink(cat.eyes)) : line,
      uNose: rgb(cat.pattern === 'bib' || contrast(cat.fur, '#a75460') >= 3 && !luminous ? '#a75460' : ink(cat.fur)),
      uEyeRim: near < 1.35 ? .84 : near < 2.6 ? .58 : 0, uGloss: darkIris ? 1 : 0,
      uShade: luminous ? .70 : .87, uSheen: luminous ? .045 : .02,
    },
    edge: { ...rims(dark), uLine: blend(fur, line, luminous ? .34 : .52) },
  }
}
