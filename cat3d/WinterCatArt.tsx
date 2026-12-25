import { useLayoutEffect } from 'react'
import { initial } from '../profile.ts'
import { closeAll, dress } from './stages.ts'
import type { Coat } from './look.ts'

/** Passes the coat on to the stage. There is nothing to put in the page. */
export function WinterCatArt({ dark, cat = initial }: { dark: boolean, cat?: Coat }) {
  useLayoutEffect(() => dress(cat, dark), [cat, dark])
  useLayoutEffect(() => closeAll, [])
  return null
}
