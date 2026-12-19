import { useEffect, useRef } from 'react'
import { WinterCatArt } from './WinterCatArt.tsx'
import { localCat } from './localCat.ts'
import type { Profile } from './profile.ts'
import './winter.css'

export function Scene({ cat, visible, label, dark }: { cat: Profile, visible: boolean, label: string, dark: boolean }) {
  const body = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const stage = localCat(body.current!, body.current!.parentElement!)
    stage.visible(visible)
    return stage.dispose
  }, [visible])
  return <section className="studio">
    <button className="landscape" type="button" aria-label={label}>
      <span className="sill"/>
      <span className="winter-mascot portrait" ref={body}><WinterCatArt cat={cat} dark={dark}/></span>
      {cat.nickname.trim() && <b dir="auto">{cat.nickname}</b>}
    </button>
  </section>
}
