import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import type { Profile } from './profile.ts'
import { WinterCatArt } from './WinterCatArt.tsx'
import { useDark } from './useDark.ts'

const Art = ({ cat }: { cat: Profile }) => <WinterCatArt cat={cat} dark={useDark()}/>
/** Draws the pet of the chat page into its mascot element. */
export function outfit(el: HTMLElement) {
  const root = createRoot(el)
  return { wear: (cat: Profile) => flushSync(() => root.render(<Art cat={cat}/>)), remove: () => root.unmount() }
}
