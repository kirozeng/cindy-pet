import type { ReactNode } from 'react'
import { ArrowUp, Plus, Shuffle } from 'lucide-react'
import { collars, furs, irises, patterns, presets } from '../profile.ts'
import { sameAppearance } from '../profileSync.ts'
import { copyFor } from '../locale.ts'
import { useDark } from '../useDark.ts'
import { useWardrobe } from '../useWardrobe.ts'
import type { WardrobeProps } from '../Wardrobe.tsx'
import { Palette, SaveBar } from '../WardrobeParts.tsx'
import type { Coat } from './look.ts'
import { CollarIcon } from './CollarIcon.tsx'
import { Portrait, frames } from './Portrait.tsx'
import { Scene } from './Scene.tsx'
import '../wardrobe.css'
import './wardrobe.css'

// One typical cat for each pattern, whatever the user's own looks like.
const samples: Coat[] = [{ ...presets[0], fur: furs[1], eyes: irises[5] }, presets[1], presets[3], presets[4]].map(cat => ({ ...cat, collar: 'none' }))

/** The wardrobe of the 3D cat. */
export function Wardrobe({ store, locale, visible, preview = false, detail }: WardrobeProps) {
  const copy = copyFor(locale), dark = useDark()
  const wardrobe = useWardrobe(store, visible), { cat, edit, locked } = wardrobe
  const colors = { locale, visible: visible && !locked, custom: copy.custom }
  const card = (key: string, label: string, picture: ReactNode, pressed: boolean, patch: Partial<Coat>) =>
    <button type="button" className="card" key={key} title={label} aria-pressed={pressed} onClick={() => edit(patch)}>
      {picture}<span>{label}</span>
    </button>
  return <main lang={locale} className="studio-page">
    <h1>{copy.pageTitle}</h1>
    <form id="wardrobe" onSubmit={e => { e.preventDefault(); void wardrobe.save() }}>
      <div className="stage">
        <Scene cat={cat} label={copy.cat} hint={copy.turn} visible={visible} dark={dark} happy={wardrobe.status === 'saved'}/>
        <label className="composer">
          <Plus size={16} aria-hidden="true"/>
          <input id="nickname" aria-label={copy.name} maxLength={24} autoComplete="off" placeholder={copy.placeholder} disabled={locked}
            value={cat.nickname} onChange={e => edit({ nickname: e.target.value })}/>
          <i aria-hidden="true"><ArrowUp size={14}/></i>
        </label>
      </div>
      <fieldset disabled={locked}>
        <section><header><h2>{copy.choose}</h2><button type="button" className="dice" onClick={wardrobe.shuffle}><Shuffle size={13}/>{copy.random}</button></header>
          <div className="cards whole" role="group" aria-label={copy.choose}>
          {presets.map((p, i) => card(copy.presets[i], copy.presets[i], <Portrait cat={p} dark={dark} frame={frames.whole}/>, sameAppearance(p, cat), p))}
        </div></section>
        <section><h2>{copy.fur}</h2><Palette {...colors} label={copy.fur} values={furs} current={cat.fur} select={fur => edit({ fur })}/></section>
        <section><h2>{copy.eyes}</h2><Palette {...colors} className="irises" label={copy.eyes} values={irises} current={cat.eyes} select={eyes => edit({ eyes })}/></section>
        <section><h2>{copy.pattern}</h2><div className="cards" role="group" aria-label={copy.pattern}>
          {patterns.map((pattern, i) => card(pattern, copy.patterns[i], <Portrait cat={samples[i]} dark={dark} frame={frames.face}/>, cat.pattern === pattern, { pattern }))}
        </div></section>
        <section><h2>{copy.collar}</h2><div className="cards" role="group" aria-label={copy.collar}>
          {collars.map((collar, i) => card(collar, copy.collars[i], <CollarIcon collar={collar}/>, cat.collar === collar, { collar }))}
        </div></section>
      </fieldset>
    </form>
    <SaveBar wardrobe={wardrobe} copy={copy} visible={visible} preview={preview} detail={detail}/>
  </main>
}
