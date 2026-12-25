import { Ban } from 'lucide-react'
import type { Profile } from '../profile.ts'

/** What hangs around the neck, in the colours the cat wears it. */
export function CollarIcon({ collar }: { collar: Profile['collar'] }) {
  if (collar === 'none') return <Ban className="icon" strokeWidth={1.5} aria-hidden="true"/>
  return <svg className="icon" viewBox="0 0 32 32" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {collar === 'bell' && <>
      <ellipse cx="16" cy="11" rx="12" ry="6.5" stroke="#d83a43" strokeWidth="3.6"/>
      <circle cx="16" cy="22.5" r="6" fill="#e3e6ec" stroke="#6b7280" strokeWidth="1.2"/>
      <path d="M10.6 21.5h10.8M16 24.4v3.4" stroke="#6b7280" strokeWidth="1.4"/><circle cx="16" cy="24.4" r="1.5" fill="#6b7280"/>
    </>}
    {collar === 'bow' && <>
      <path d="M15 16C10 8 5 7 3.6 9.4c-1.2 2.4-1.2 10.8 0 13.2C5 25 10 24 15 16ZM17 16c5-8 10-9 11.4-6.6 1.2 2.4 1.2 10.8 0 13.2C27 25 22 24 17 16Z" fill="#bb98db"/>
      <path d="M11 16H6.5M21 16h4.5" stroke="#9472be" strokeWidth="1.5"/><rect x="12.4" y="11.8" width="7.2" height="8.4" rx="3" fill="#9472be"/>
    </>}
    {collar === 'scarf' && <>
      <path d="M16.5 14 25 12.5 28.4 29l-8 1.6Z" fill="#1b756d"/><path d="m19.3 24.4 8-1.6M19.9 27.4l8-1.6" stroke="#f6efdf" strokeWidth="1.3" strokeLinecap="butt"/>
      <ellipse cx="16" cy="10" rx="10.5" ry="5.2" stroke="#218c83" strokeWidth="6"/>
    </>}
  </svg>
}
