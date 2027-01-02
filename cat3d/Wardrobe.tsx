import type { ReactNode } from 'react'
import { ArrowUp, Plus, Shuffle } from 'lucide-react'
import { collars, dogAccents, dogEars, dogFurs, dogHairs, dogPatterns, dogTails, duckBeaks, duckBills, duckEyes, duckFeathers, duckHairs, duckKinds, duckMarks, duckPatterns, fieldsOf, fishAccents, fishBodies, fishColors, fishExtras, fishEyes, fishFins, fishPatterns, fishTails, fishTrims, furs, initial, irises, lizardBacks, lizardBellies, lizardEyes, lizardHeads, lizardIrises, lizardKinds, lizardMarks, lizardPatterns, lizardPupils, lizardSkins, lizardTails, owlBeaks, owlBellies, owlEars, owlFaces, owlFeathers, owlIrises, owlKinds, owlMarks, owlPatterns, patterns, pets, ponyCoats, ponyHairs, ponyHorns, ponyKinds, ponyManes, ponyPatterns, ponyTails, presets, rabbitAccents, rabbitEars, rabbitFurs, rabbitKinds, rabbitPatterns, sheepFaces, sheepHorns, sheepKinds, sheepWools, turtleBacks, turtleBellies, turtleHeads, turtleHorns, turtleKinds, turtleMarks, turtlePatterns, turtleRims, turtleShells, turtleSkins, turtleTails, type CatCoat, type Profile } from '../profile.ts'
import { sameAppearance } from '../profileSync.ts'
import { copyFor } from '../locale.ts'
import { useDark } from '../useDark.ts'
import { useWardrobe } from '../useWardrobe.ts'
import type { Store } from '../bridge.ts'
import type { LocaleCode } from '../locale.ts'
import { Palette, SaveBar } from '../WardrobeParts.tsx'
import { CollarIcon } from './CollarIcon.tsx'
import { outfitOf, species, wornBy } from './fish.ts'
import { Portrait, frames, type Frame } from './Portrait.tsx'
import { Scene } from './Scene.tsx'
import '../wardrobe.css'
import './wardrobe.css'

// One typical cat for each pattern, whatever the user's own looks like.
const samples: CatCoat[] = [{ ...presets[0], fur: furs[1], eyes: irises[5] }, presets[1], presets[3], presets[4]].map(cat => ({ ...cat, collar: 'none' }))

export type WardrobeProps = { store: Store, locale: LocaleCode, visible: boolean, preview?: boolean, detail?: 'local' | 'composer' }

/** A whale needs more room than a fish, and so does what comes out of its top. */
const swims = ({ fishBody, fishTail }: Partial<Profile>) => fishBody === 'whale' || fishTail === 'fluke' ? frames.whale : frames.fish
const spouting = (pet: Partial<Profile>) => pet.fishExtra === 'spout' ? frames.whale : swims(pet)
const eyed = (pet: Partial<Profile>) => swims(pet) === frames.whale ? frames.whale : frames.eyes

/** The wardrobe of the 3D pets. Each of them keeps its own name and clothes. */
export function Wardrobe({ store, locale, visible, preview = false, detail }: WardrobeProps) {
  const copy = copyFor(locale), dark = useDark()
  const wardrobe = useWardrobe(store, visible), { cat: pet, edit, locked } = wardrobe
  const colors = { locale, visible: visible && !locked, custom: copy.custom }
  const dog = pet.pet === 'dog', fish = pet.pet === 'fish', lizard = pet.pet === 'lizard', owl = pet.pet === 'owl', turtle = pet.pet === 'turtle', sheep = pet.pet === 'sheep', duck = pet.pet === 'duck', pony = pet.pet === 'pony', rabbit = pet.pet === 'rabbit', { name, collar } = fieldsOf(pet.pet)
  const card = (key: string, label: string, picture: ReactNode, pressed: boolean, patch: Partial<Profile>) =>
    <button type="button" className="card" key={key} title={label} aria-pressed={pressed} onClick={() => edit(patch)}>
      {picture}<span>{label}</span>
    </button>
  const still = (patch: Partial<Profile>, frame: Frame, spouts = false) => <Portrait pet={{ ...initial, pet: pet.pet, ...patch }} dark={dark} frame={frame} spouts={spouts}/>
  // The cards of all but the cat show the one that is being put together, each with something else about it.
  // Without its ears there is more to see of an owl's face.
  type Part = 'dogEars' | 'dogTail' | 'dogPattern' | 'dogHair' | 'fishBody' | 'fishEyes' | 'fishTail' | 'fishFin' | 'fishExtra' | 'fishPattern' | 'lizardHead' | 'lizardEyes' | 'lizardBack' | 'lizardTail' | 'lizardPattern' | 'owlEars' | 'owlFace' | 'owlPattern' | 'turtleHead' | 'turtleBack' | 'turtleTail' | 'turtlePattern' | 'sheepHorns' | 'duckHair' | 'duckBill' | 'duckEyes' | 'duckPattern' | 'ponyHorn' | 'ponyMane' | 'ponyTail' | 'ponyPattern' | 'rabbitEars' | 'rabbitPattern'
  const choice = <K extends Part>(key: K, kinds: readonly Profile[K][], names: string[], frame: Frame | ((pet: Profile) => Frame) = frames.dog) =>
    kinds.map((kind, i) => {
      const patch = { [key]: kind }, shown = { ...pet, ...collar && { [collar]: 'none' }, ...key === 'owlFace' && { owlEars: 'none' }, ...patch } as Profile
      return card(kind, names[i], still(shown, typeof frame === 'function' ? frame(shown) : frame, key === 'fishExtra'), pet[key] === kind, patch)
    })
  const kin = Object.values(species).map(wornBy), own = JSON.stringify(wornBy(outfitOf(pet)))
  const kinds = Object.keys(lizardKinds) as (keyof typeof lizardKinds)[]
  const owls = Object.keys(owlKinds) as (keyof typeof owlKinds)[]
  const turtles = Object.keys(turtleKinds) as (keyof typeof turtleKinds)[]
  const flock = Object.keys(sheepKinds) as (keyof typeof sheepKinds)[]
  const herd = Object.keys(ponyKinds) as (keyof typeof ponyKinds)[]
  const warren = Object.keys(rabbitKinds) as (keyof typeof rabbitKinds)[]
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
        {fish ? <>
          <section><header><h2>{copy.choose}</h2>{shuffle}</header><div className="cards seven" role="group" aria-label={copy.choose}>
            {kin.map((patch, i) => card(copy.fishPresets[i], copy.fishPresets[i], still(patch, spouting(patch), true), JSON.stringify(patch) === own, patch))}
          </div></section>
          <section className="wide"><h2>{copy.shape}</h2><div className="cards five" role="group" aria-label={copy.shape}>{choice('fishBody', fishBodies, copy.shapes, swims)}</div></section>
          <section className="wide"><h2>{copy.eyes}</h2><div className="cards three" role="group" aria-label={copy.eyes}>{choice('fishEyes', fishEyes, copy.fishEyes, eyed)}</div></section>
          <section className="wide"><h2>{copy.tail}</h2><div className="cards five" role="group" aria-label={copy.tail}>{choice('fishTail', fishTails, copy.fishTails, swims)}</div></section>
          <section className="wide"><h2>{copy.fin}</h2><div className="cards five" role="group" aria-label={copy.fin}>{choice('fishFin', fishFins, copy.fins, swims)}</div></section>
          <section className="wide"><h2>{copy.extra}</h2><div className="cards" role="group" aria-label={copy.extra}>{choice('fishExtra', fishExtras, copy.extras, spouting)}</div></section>
          <section className="wide"><h2>{copy.pattern}</h2><div className="cards eight" role="group" aria-label={copy.pattern}>{choice('fishPattern', fishPatterns, copy.fishPatterns, swims)}</div></section>
          <section><h2>{copy.bodyColor}</h2><Palette {...colors} label={copy.bodyColor} values={fishColors} current={pet.fishColor} select={fishColor => edit({ fishColor })}/></section>
          <section><h2>{copy.marks}</h2><Palette {...colors} label={copy.marks} values={fishAccents} current={pet.fishAccent} select={fishAccent => edit({ fishAccent })}/></section>
          <section><h2>{copy.edges}</h2><Palette {...colors} label={copy.edges} values={fishTrims} current={pet.fishTrim} select={fishTrim => edit({ fishTrim })}/></section>
        </> : dog ? <>
          <section><header><h2>{copy.ears}</h2>{shuffle}</header><div className="cards eight" role="group" aria-label={copy.ears}>{choice('dogEars', dogEars, copy.earKinds)}</div></section>
          <section className="wide"><h2>{copy.tail}</h2><div className="cards five" role="group" aria-label={copy.tail}>{choice('dogTail', dogTails, copy.tails, frames.tail)}</div></section>
          <section className="wide"><h2>{copy.pattern}</h2><div className="cards eight" role="group" aria-label={copy.pattern}>{choice('dogPattern', dogPatterns, copy.dogPatterns)}</div></section>
          <section><h2>{copy.fur}</h2><Palette {...colors} label={copy.fur} values={dogFurs} current={pet.dogFur} select={dogFur => edit({ dogFur })}/></section>
          <section><h2>{copy.accent}</h2><Palette {...colors} label={copy.accent} values={dogAccents} current={pet.dogAccent} select={dogAccent => edit({ dogAccent })}/></section>
          <section><h2>{copy.hair}</h2><div className="cards three" role="group" aria-label={copy.hair}>{choice('dogHair', dogHairs, copy.hairs)}</div></section>
        </> : lizard ? <>
          <section><header><h2>{copy.kind}</h2>{shuffle}</header><div className="cards three" role="group" aria-label={copy.kind}>
            {kinds.map((kind, i) => card(kind, copy.lizardKinds[i], still({ ...pet, ...lizardKinds[kind], lizardCollar: 'none' }, frames.lizard), isKind(lizardKinds[kind]), lizardKinds[kind]))}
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
        </> : owl ? <>
          <section><header><h2>{copy.kind}</h2>{shuffle}</header><div className="cards three" role="group" aria-label={copy.kind}>
            {owls.map((kind, i) => card(kind, copy.owlKinds[i], still({ ...pet, ...owlKinds[kind] }, frames.owl), isKind(owlKinds[kind]), owlKinds[kind]))}
          </div></section>
          <section><h2>{copy.ears}</h2><div className="cards three" role="group" aria-label={copy.ears}>{choice('owlEars', owlEars, copy.owlEars, frames.owlFace)}</div></section>
          <section><h2>{copy.face}</h2><div className="cards two" role="group" aria-label={copy.face}>{choice('owlFace', owlFaces, copy.owlFaces, frames.owlFace)}</div></section>
          <section className="wide"><h2>{copy.pattern}</h2><div className="cards" role="group" aria-label={copy.pattern}>{choice('owlPattern', owlPatterns, copy.owlPatterns, frames.owl)}</div></section>
          <section><h2>{copy.feather}</h2><Palette {...colors} label={copy.feather} values={owlFeathers} current={pet.owlFeather} select={owlFeather => edit({ owlFeather })}/></section>
          <section><h2>{copy.belly}</h2><Palette {...colors} label={copy.belly} values={owlBellies} current={pet.owlBelly} select={owlBelly => edit({ owlBelly })}/></section>
          <section><h2>{copy.mark}</h2><Palette {...colors} label={copy.mark} values={owlMarks} current={pet.owlMark} select={owlMark => edit({ owlMark })}/></section>
          <section><h2>{copy.iris}</h2><Palette {...colors} label={copy.iris} values={owlIrises} current={pet.owlIris} select={owlIris => edit({ owlIris })}/></section>
          <section><h2>{copy.beak}</h2><Palette {...colors} label={copy.beak} values={owlBeaks} current={pet.owlBeak} select={owlBeak => edit({ owlBeak })}/></section>
        </> : turtle ? <>
          <section><header><h2>{copy.kind}</h2>{shuffle}</header><div className="cards three" role="group" aria-label={copy.kind}>
            {turtles.map((kind, i) => card(kind, copy.turtleKinds[i], still({ ...turtleKinds[kind], turtleCollar: 'none' }, frames.turtle), isKind(turtleKinds[kind]), turtleKinds[kind]))}
          </div></section>
          <section><h2>{copy.head}</h2><div className="cards three" role="group" aria-label={copy.head}>{choice('turtleHead', turtleHeads, copy.turtleHeads, frames.turtleFace)}</div></section>
          <section><h2>{copy.turtleShell}</h2><div className="cards three" role="group" aria-label={copy.turtleShell}>{choice('turtleBack', turtleBacks, copy.turtleBacks, frames.turtleBack)}</div></section>
          <section><h2>{copy.tail}</h2><div className="cards three" role="group" aria-label={copy.tail}>{choice('turtleTail', turtleTails, copy.turtleTails, frames.turtleTail)}</div></section>
          <section className="wide"><h2>{copy.pattern}</h2><div className="cards five" role="group" aria-label={copy.pattern}>{choice('turtlePattern', turtlePatterns, copy.turtlePatterns, frames.turtleShell)}</div></section>
          <section><h2>{copy.skin}</h2><Palette {...colors} label={copy.skin} values={turtleSkins} current={pet.turtleSkin} select={turtleSkin => edit({ turtleSkin })}/></section>
          <section><h2>{copy.turtleShellColor}</h2><Palette {...colors} label={copy.turtleShellColor} values={turtleShells} current={pet.turtleShell} select={turtleShell => edit({ turtleShell })}/></section>
          {pet.turtlePattern !== 'plain' && <section><h2>{copy.turtleMarkColor}</h2><Palette {...colors} label={copy.turtleMarkColor} values={turtleMarks} current={pet.turtleMark} select={turtleMark => edit({ turtleMark })}/></section>}
          <section><h2>{copy.turtleRimColor}</h2><Palette {...colors} label={copy.turtleRimColor} values={turtleRims} current={pet.turtleRim} select={turtleRim => edit({ turtleRim })}/></section>
          <section><h2>{copy.belly}</h2><Palette {...colors} label={copy.belly} values={turtleBellies} current={pet.turtleBelly} select={turtleBelly => edit({ turtleBelly })}/></section>
          {(pet.turtleHead !== 'round' || pet.turtleBack === 'studded' || pet.turtleTail === 'club') && <section><h2>{copy.turtleHornColor}</h2><Palette {...colors} label={copy.turtleHornColor} values={turtleHorns} current={pet.turtleHorn} select={turtleHorn => edit({ turtleHorn })}/></section>}
        </> : sheep ? <>
          <section className="wide"><header><h2>{copy.choose}</h2>{shuffle}</header><div className="cards three" role="group" aria-label={copy.choose}>
            {flock.map((kind, i) => card(kind, copy.sheepKinds[i], still(sheepKinds[kind], frames.sheep), isKind(sheepKinds[kind]), sheepKinds[kind]))}
          </div></section>
          <section><h2>{copy.horns}</h2><div className="cards three" role="group" aria-label={copy.horns}>{choice('sheepHorns', sheepHorns, copy.sheepHorns, frames.sheepHead)}</div></section>
          <section><h2>{copy.wool}</h2><Palette {...colors} label={copy.wool} values={sheepWools} current={pet.sheepWool} select={sheepWool => edit({ sheepWool })}/></section>
          <section><h2>{copy.sheepFace}</h2><Palette {...colors} label={copy.sheepFace} values={sheepFaces} current={pet.sheepFace} select={sheepFace => edit({ sheepFace })}/></section>
        </> : duck ? <>
          <section><header><h2>{copy.choose}</h2>{shuffle}</header><div className="cards eight" role="group" aria-label={copy.choose}>
            {Object.values(duckKinds).map((kind, i) => card(copy.duckKinds[i], copy.duckKinds[i], still(kind, frames.duck), isKind(kind), kind))}
          </div></section>
          <section><h2>{copy.tuft}</h2><div className="cards three" role="group" aria-label={copy.tuft}>{choice('duckHair', duckHairs, copy.duckHairs, frames.duckTop)}</div></section>
          <section><h2>{copy.bill}</h2><div className="cards two" role="group" aria-label={copy.bill}>{choice('duckBill', duckBills, copy.duckBills, frames.duckBill)}</div></section>
          <section><h2>{copy.eyes}</h2><div className="cards" role="group" aria-label={copy.eyes}>{choice('duckEyes', duckEyes, copy.duckEyes, frames.duckEyes)}</div></section>
          <section><h2>{copy.pattern}</h2><div className="cards" role="group" aria-label={copy.pattern}>{choice('duckPattern', duckPatterns, copy.duckPatterns, frames.duckCoat)}</div></section>
          <section><h2>{copy.bodyColor}</h2><Palette {...colors} label={copy.bodyColor} values={duckFeathers} current={pet.duckFeather} select={duckFeather => edit({ duckFeather })}/></section>
          <section><h2>{copy.duckBeak}</h2><Palette {...colors} label={copy.duckBeak} values={duckBeaks} current={pet.duckBeak} select={duckBeak => edit({ duckBeak })}/></section>
          {(pet.duckPattern !== 'plain' || pet.duckHair !== 'none') && <section><h2>{copy.duckMark}</h2><Palette {...colors} label={copy.duckMark} values={duckMarks} current={pet.duckMark} select={duckMark => edit({ duckMark })}/></section>}
        </> : pony ? <>
          <section><header><h2>{copy.choose}</h2>{shuffle}</header><div className="cards three" role="group" aria-label={copy.choose}>
            {herd.map((kind, i) => card(kind, copy.ponyKinds[i], still(ponyKinds[kind], frames.pony), isKind(ponyKinds[kind]), ponyKinds[kind]))}
          </div></section>
          <section><h2>{copy.ponyHorn}</h2><div className="cards two" role="group" aria-label={copy.ponyHorn}>{choice('ponyHorn', ponyHorns, copy.ponyHorns, frames.ponyHead)}</div></section>
          <section><h2>{copy.ponyMane}</h2><div className="cards three" role="group" aria-label={copy.ponyMane}>{choice('ponyMane', ponyManes, copy.ponyManes, frames.ponyHead)}</div></section>
          <section className="wide"><h2>{copy.pattern}</h2><div className="cards five" role="group" aria-label={copy.pattern}>{choice('ponyPattern', ponyPatterns, copy.ponyPatterns, frames.pony)}</div></section>
          <section><h2>{copy.tail}</h2><div className="cards two" role="group" aria-label={copy.tail}>{choice('ponyTail', ponyTails, copy.ponyTails, frames.pony)}</div></section>
          <section><h2>{copy.fur}</h2><Palette {...colors} label={copy.fur} values={ponyCoats} current={pet.ponyCoat} select={ponyCoat => edit({ ponyCoat })}/></section>
          {/* Hair of one colour stays so, until its ends are given another. */}
          <section><h2>{copy.ponyHair}</h2><Palette {...colors} label={copy.ponyHair} values={ponyHairs} current={pet.ponyHair} select={ponyHair => edit({ ponyHair, ...pet.ponyTip === pet.ponyHair && { ponyTip: ponyHair } })}/></section>
          <section><h2>{copy.ponyTip}</h2><Palette {...colors} label={copy.ponyTip} values={ponyHairs} current={pet.ponyTip} select={ponyTip => edit({ ponyTip })}/></section>
        </> : rabbit ? <>
          <section><header><h2>{copy.choose}</h2>{shuffle}</header><div className="cards three" role="group" aria-label={copy.choose}>
            {warren.map((kind, i) => card(kind, copy.rabbitKinds[i], still(rabbitKinds[kind], frames.rabbit), isKind(rabbitKinds[kind]), rabbitKinds[kind]))}
          </div></section>
          <section><h2>{copy.ears}</h2><div className="cards three" role="group" aria-label={copy.ears}>{choice('rabbitEars', rabbitEars, copy.rabbitEars, frames.rabbitHead)}</div></section>
          <section><h2>{copy.pattern}</h2><div className="cards" role="group" aria-label={copy.pattern}>{choice('rabbitPattern', rabbitPatterns, copy.rabbitPatterns, frames.rabbit)}</div></section>
          <section><h2>{copy.fur}</h2><Palette {...colors} label={copy.fur} values={rabbitFurs} current={pet.rabbitFur} select={rabbitFur => edit({ rabbitFur })}/></section>
          {pet.rabbitPattern !== 'plain' && <section><h2>{copy.marks}</h2><Palette {...colors} label={copy.marks} values={rabbitAccents} current={pet.rabbitAccent} select={rabbitAccent => edit({ rabbitAccent })}/></section>}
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
        {collar && <section><h2>{copy.collar}</h2><div className="cards" role="group" aria-label={copy.collar}>
          {collars.map((kind, i) => card(kind, copy.collars[i], <CollarIcon collar={kind}/>, pet[collar] === kind, { [collar]: kind }))}
        </div></section>}
      </fieldset>
    </form>
    <SaveBar wardrobe={wardrobe} copy={copy} visible={visible} preview={preview} detail={detail}/>
  </main>
}
