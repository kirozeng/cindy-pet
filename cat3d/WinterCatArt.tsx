import { useLayoutEffect } from 'react'
import { WinterCatArt as Flat } from '../WinterCatArt.tsx'
import { initial } from '../profile.ts'
import { closeAll, dress } from './stages.ts'
import type { Coat } from './stage.ts'
import './cat3d.css'

/** Keeps the complete SVG cat mounted as the fallback and passes its coat on. */
export function WinterCatArt({ dark, cat = initial }: { dark: boolean, cat?: Coat }) {
  useLayoutEffect(() => dress(cat, dark), [cat, dark])
  useLayoutEffect(() => closeAll, [])
  return <Flat cat={cat} dark={dark}/>
}
