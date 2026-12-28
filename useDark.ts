import { useSyncExternalStore } from 'react'
import { isDark, watchDark } from './dark.ts'

export const useDark = () => useSyncExternalStore(watchDark, isDark)
