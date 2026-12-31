import type { ReactNode } from 'react'
import { ArrowUp, Plus, Shuffle } from 'lucide-react'
import { collars, dogAccents, dogEars, dogFurs, dogHairs, dogPatterns, dogTails, fields, furs, initial, irises, lizardBacks, lizardBellies, lizardEyes, lizardHeads, lizardIrises, lizardKinds, lizardMarks, lizardPatterns, lizardPupils, lizardSkins, lizardTails, patterns, pets, presets, type CatCoat, type Profile } from '../profile.ts'
import { sameAppearance } from '../profileSync.ts'
import { copyFor } from '../locale.ts'
import { useDark } from '../useDark.ts'
import { useWardrobe } from '../useWardrobe.ts'
import type { Store } from '../bridge.ts'
import type { LocaleCode } from '../locale.ts'
import { Palette, SaveBar } from '../WardrobeParts.tsx'
import { CollarIcon } from './CollarIcon.tsx'
import { Portrait, frames, type Frame } from './Portrait.tsx'
import { Scene } from './Scene.tsx'
import '../wardrobe.css'
import './wardrobe.css'

// One typical cat for each pattern, whatever the user's own looks like.
const samples: CatCoat[] = [{ ...presets[0], fur: furs[1], eyes: irises[5] }, presets[1], presets[3], presets[4]].map(cat => ({ ...cat, collar: 'none' }))

export type WardrobeProps = { store: Store, locale: LocaleCode, visible: boolean, preview?: boolean, detail?: 'local' | 'composer' }

/** The wardrobe of the 3D pets. Each of them keeps its own name and clothes. */
export function Wardrobe({ store, locale, visible, preview = false, detail }: WardrobeProps) {
  const copy = copyFor(locale), dark = useDark()
  const wardrobe = useWardrobe(store, visible), { cat: pet, edit, locked } = wardrobe
  const colors = { locale, visible: visible && !locked, custom: copy.custom }
  // Where this pet keeps what all of them have.
  const dog = pet.pet === 'dog', lizard = pet.pet === 'lizard', { name, collar } = fields[pet.pet]
  const card = (key: string, label: string, picture: ReactNode, pressed: boolean, patch: Partial<Profile>) =>
    <button type="button" className="card" key={key} title={label} aria-pressed={pressed} onClick={() => edit(patch)}>
      {picture}<span>{label}</span>
    </button>
  const still = (patch: Partial<Profile>, frame: Frame) => <Portrait pet={{ ...initial, pet: pet.pet, ...patch }} dark={dark} frame={frame}/>
  // The cards of the dog and the lizard all show the one that is being put together, each with something else about it.
  const { nickname: _, dogName: __, lizardName: ___, ...worn } = pet
  type Part = 'dogEars' | 'dogTail' | 'dogPattern' | 'dogHair' | 'lizardHead' | 'lizardEyes' | 'lizardBack' | 'lizardTail' | 'lizardPattern'
  const choice = <K extends Part>(key: K, kinds: readonly Profile[K][], names: string[], frame: Frame = frames.dog) =>
    kinds.map((kind, i) => { const patch = { [key]: kind }; return card(kind, names[i], still({ ...worn, [collar]: 'none', ...patch }, frame), pet[key] === kind, patch) })
  const kinds = Object.keys(lizardKinds) as (keyof typeof lizardKinds)[]
  const isKind = (kind: Partial<Profile>) => Object.entries(kind).every(([key, value]) => pet[key as keyof Profile] === value)
  const shuffle = <button type="button" className="dice" onClick={wardrobe.shuffle}><Shuffle size={13}/>{copy.random}</button>
  return <main lang={locale} className="studio-page">
    <header><h1>{copy.pageTitle}</h1>
      <div className="options" role="group" aria-label={copy.pet}>
        {pets.map((kind, i) => <button type="button" key={kind} disabled={locked} aria-pressed={pet.pet === kind} onClick={() => edit({ pet: kind })}>{copy.pets[i]}</button>)}
      </div>
    </header>
    <form id="wardrobe" onSubmit={e => { e.preventDefault(); void wardrobe.save() }}>
      <div className="stage">
        <Scene cat={pet} label={copy[pet.pet]} hint={copy.turn} visible={visible} dark={dark} happy={wardrobe.status === 'saved'}/>
        <label className="composer">
          <Plus size={16} aria-hidden="true"/>
          <input id="nickname" aria-label={copy.name} maxLength={24} autoComplete="off" placeholder={copy.placeholder} disabled={locked}
            value={pet[name]} onChange={e => edit({ [name]: e.target.value })}/>
          <i aria-hidden="true"><ArrowUp size={14}/></i>
        </label>
      </div>
      <fieldset disabled={locked}>
        {dog ? <>
          <section><header><h2>{copy.ears}</h2>{shuffle}</header><div className="cards eight" role="group" aria-label={copy.ears}>{choice('dogEars', dogEars, copy.earKinds)}</div></section>
          <section className="wide"><h2>{copy.tail}</h2><div className="cards five" role="group" aria-label={copy.tail}>{choice('dogTail', dogTails, copy.tails, frames.tail)}</div></section>
          <section className="wide"><h2>{copy.pattern}</h2><div className="cards eight" role="group" aria-label={copy.pattern}>{choice('dogPattern', dogPatterns, copy.dogPatterns)}</div></section>
          <section><h2>{copy.fur}</h2><Palette {...colors} label={copy.fur} values={dogFurs} current={pet.dogFur} select={dogFur => edit({ dogFur })}/></section>
          <section><h2>{copy.accent}</h2><Palette {...colors} label={copy.accent} values={dogAccents} current={pet.dogAccent} select={dogAccent => edit({ dogAccent })}/></section>
          <section><h2>{copy.hair}</h2><div className="cards three" role="group" aria-label={copy.hair}>{choice('dogHair', dogHairs, copy.hairs)}</div></section>
        </> : lizard ? <>
          <section><header><h2>{copy.kind}</h2>{shuffle}</header><div className="cards three" role="group" aria-label={copy.kind}>
            {kinds.map((kind, i) => card(kind, copy.lizardKinds[i], still({ ...worn, ...lizardKinds[kind], lizardCollar: 'none' }, frames.lizard), isKind(lizardKinds[kind]), lizardKinds[kind]))}
          </div></section>
          <section><h2>{copy.head}</h2><div className="cards three" role="group" aria-label={copy.head}>{choice('lizardHead', lizardHeads, copy.lizardHeads, frames.lizardFace)}</div></section>
          <section><h2>{copy.pupil}</h2><div className="cards two" role="group" aria-label={copy.pupil}>{choice('lizardEyes', lizardEyes, copy.lizardEyes, frames.lizardFace)}</div></section>
          <section><h2>{copy.back}</h2><div className="cards three" role="group" aria-label={copy.back}>{choice('lizardBack', lizardBacks, copy.lizardBacks, frames.lizardBack)}</div></section>
          <section><h2>{copy.tail}</h2><div className="cards three" role="group" aria-label={copy.tail}>{choice('lizardTail', lizardTails, copy.lizardTails, frames.lizard)}</div></section>
          <section className="wide"><h2>{copy.pattern}</h2><div className="cards" role="group" aria-label={copy.pattern}>{choice('lizardPattern', lizardPatterns, copy.lizardPatterns, frames.lizardBack)}</div></section>
          <section><h2>{copy.skin}</h2><Palette {...colors} label={copy.skin} values={lizardSkins} current={pet.lizardSkin} select={lizardSkin => edit({ lizardSkin })}/></section>
          <section><h2>{copy.belly}</h2><Palette {...colors} label={copy.belly} values={lizardBellies} current={pet.lizardBelly} select={lizardBelly => edit({ lizardBelly })}/></section>
          <section><h2>{copy.iris}</h2><Palette {...colors} label={copy.iris} values={lizardIrises} current={pet.lizardIris} select={lizardIris => edit({ lizardIris })}/></section>
          <section><h2>{copy.pupilColor}</h2><Palette {...colors} label={copy.pupilColor} values={lizardPupils} current={pet.lizardPupil} select={lizardPupil => edit({ lizardPupil })}/></section>
          {pet.lizardPattern !== 'plain' && <section><h2>{copy.mark}</h2><Palette {...colors} label={copy.mark} values={lizardMarks} current={pet.lizardMark} select={lizardMark => edit({ lizardMark })}/></section>}
        </> : <>
          <section><header><h2>{copy.choose}</h2>{shuffle}</header>
            <div className="cards whole" role="group" aria-label={copy.choose}>
            {presets.map((p, i) => card(copy.presets[i], copy.presets[i], still(p, frames.whole), sameAppearance(p, pet), p))}
          </div></section>
          <section><h2>{copy.fur}</h2><Palette {...colors} label={copy.fur} values={furs} current={pet.fur} select={fur => edit({ fur })}/></section>
          <section><h2>{copy.eyes}</h2><Palette {...colors} className="irises" label={copy.eyes} values={irises} current={pet.eyes} select={eyes => edit({ eyes })}/></section>
          <section><h2>{copy.pattern}</h2><div className="cards" role="group" aria-label={copy.pattern}>
            {patterns.map((pattern, i) => card(pattern, copy.patterns[i], still(samples[i], frames.face), pet.pattern === pattern, { pattern }))}
          </div></section>
        </>}
        <section><h2>{copy.collar}</h2><div className="cards" role="group" aria-label={copy.collar}>
          {collars.map((kind, i) => card(kind, copy.collars[i], <CollarIcon collar={kind}/>, pet[collar] === kind, { [collar]: kind }))}
        </div></section>
      </fieldset>
    </form>
    <SaveBar wardrobe={wardrobe} copy={copy} visible={visible} preview={preview} detail={detail}/>
  </main>
}
