import type { outfit as flat } from '../outfit.tsx'
import { isDark, watchDark } from '../dark.ts'
import { initial } from '../profile.ts'
import { closeAll, dress } from './stages.ts'

/** The stage paints the pet, so the chat page does without React. */
export function outfit(): ReturnType<typeof flat> {
  let worn = initial
  const wear = (cat: typeof worn) => dress(worn = cat, isDark()), unwatch = watchDark(() => wear(worn))
  return { wear, remove() { unwatch(); closeAll() } }
}
