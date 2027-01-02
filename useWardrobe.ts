import { useEffect, useRef, useState } from 'react'
import { collars, dogAccents, dogEars, dogFurs, dogHairs, dogPatterns, dogTails, duckBeaks, duckBills, duckEyes, duckFeathers, duckHairs, duckMarks, duckPatterns, fishBodies, fishExtras, fishEyes, fishFins, fishPaints, fishPatterns, fishTails, furs, initial, irises, lizardBacks, lizardBellies, lizardEyes, lizardHeads, lizardIrises, lizardMarks, lizardPatterns, lizardPupils, lizardSkins, lizardTails, owlEars, owlFaces, owlPaints, owlPatterns, patterns, ponyCoats, ponyHairs, ponyHorns, ponyManes, ponyPatterns, ponyTails, profile, rabbitAccents, rabbitEars, rabbitFurs, rabbitPatterns, sheepFaces, sheepHorns, sheepWools, turtleBacks, turtleBellies, turtleHeads, turtleHorns, turtleMarks, turtlePatterns, turtleRims, turtleShells, turtleSkins, turtleTails, type Profile } from './profile.ts'
import { canReload, createProfileReader, sameProfile, type EditStatus } from './profileSync.ts'
import type { Store } from './bridge.ts'
import { species, wornBy } from './cat3d/fish.ts'

const pick = <T,>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)]

/** The draft of a pet, its saved copy and everything the editor may do with them. */
export function useWardrobe(store: Store, visible: boolean) {
  const [cat, set] = useState(initial)
  const [saved, remember] = useState<Profile | null>(null)
  const [status, report] = useState<EditStatus>('loading')
  const [reader] = useState(createProfileReader<Profile>)
  const resume = useRef(false)
  const busy = useRef(false)
  const dirty = !!saved && !sameProfile(cat, saved)
  useEffect(() => {
    if (!visible) { resume.current = true; return }
    // Defer a background refresh until the draft is saved or discarded.
    if (status !== 'loading' && !(resume.current && canReload(status, dirty))) return
    resume.current = false
    void reader.refresh(store.read, result => {
      if (saved && sameProfile(saved, result)) return
      remember(result); set(result); report('ready')
    }, () => { if (!saved) report('readError') })
    return reader.invalidate
  }, [visible, status, dirty, saved, store, reader])
  function edit(patch: Partial<Profile>) {
    reader.invalidate()
    set(old => ({ ...old, ...patch })); report('ready')
  }
  async function save() {
    if (!visible || !saved || !dirty || busy.current) return
    const next = profile(cat)
    const patch = Object.fromEntries(Object.entries(next).filter(([key, value]) => value !== saved[key as keyof Profile]))
    if (!Object.keys(patch).length) { set(saved); return }
    busy.current = true
    report('saving')
    try {
      const updated = await store.write(patch)
      remember(updated); set(updated); report('saved')
    } catch { report('writeError') } finally { busy.current = false }
  }
  return {
    cat, status, dirty, edit, save,
    locked: !saved || status === 'saving',
    error: status === 'readError' || status === 'writeError',
    retry: () => report('loading'),
    undo: () => { if (saved) edit(saved) },
    shuffle: () => {
      if (cat.pet === 'cat') return edit({ fur: pick(furs), eyes: pick(irises), pattern: pick(patterns), collar: pick(collars) })
      if (cat.pet === 'fish') {
        // Now and then a whale, and that one whole.
        const [fishColor, fishAccent, fishTrim] = pick(fishPaints), fish = <T extends string>(items: readonly T[]) => pick(items.filter(item => !['whale', 'fluke', 'spout'].includes(item)))
        const body = Math.random() < 1/6 ? wornBy(species.whale) : { fishBody: fish(fishBodies), fishTail: fish(fishTails), fishFin: fish(fishFins), fishExtra: fish(fishExtras) }
        return edit({ ...body, fishEyes: pick(fishEyes), fishPattern: pick(fishPatterns), fishColor, fishAccent, fishTrim })
      }
      if (cat.pet === 'lizard') return edit({ lizardHead: pick(lizardHeads), lizardEyes: pick(lizardEyes), lizardBack: pick(lizardBacks), lizardTail: pick(lizardTails), lizardPattern: pick(lizardPatterns), lizardSkin: pick(lizardSkins), lizardBelly: pick(lizardBellies), lizardMark: pick(lizardMarks), lizardIris: pick(lizardIrises), lizardPupil: pick(lizardPupils), lizardCollar: pick(collars) })
      if (cat.pet === 'owl') {
        const [owlFeather, owlBelly, owlMark, owlIris, owlBeak] = pick(owlPaints)
        return edit({ owlEars: pick(owlEars), owlFace: pick(owlFaces), owlPattern: pick(owlPatterns), owlFeather, owlBelly, owlMark, owlIris, owlBeak })
      }
      if (cat.pet === 'turtle') return edit({ turtleHead: pick(turtleHeads), turtleBack: pick(turtleBacks), turtleTail: pick(turtleTails), turtlePattern: pick(turtlePatterns), turtleSkin: pick(turtleSkins), turtleBelly: pick(turtleBellies), turtleShell: pick(turtleShells), turtleMark: pick(turtleMarks), turtleRim: pick(turtleRims), turtleHorn: pick(turtleHorns), turtleCollar: pick(collars) })
      if (cat.pet === 'sheep') return edit({ sheepHorns: pick(sheepHorns), sheepWool: pick(sheepWools), sheepFace: pick(sheepFaces), sheepCollar: pick(collars) })
      if (cat.pet === 'duck') return edit({ duckHair: pick(duckHairs), duckBill: pick(duckBills), duckEyes: pick(duckEyes), duckPattern: pick(duckPatterns), duckFeather: pick(duckFeathers), duckMark: pick(duckMarks), duckBeak: pick(duckBeaks) })
      if (cat.pet === 'pony') {
        // Half of them have ends of another colour.
        const ponyHair = pick(ponyHairs)
        return edit({ ponyHorn: pick(ponyHorns), ponyMane: pick(ponyManes), ponyTail: pick(ponyTails), ponyPattern: pick(ponyPatterns), ponyCoat: pick(ponyCoats), ponyHair, ponyTip: Math.random() < .5 ? ponyHair : pick(ponyHairs), ponyCollar: pick(collars) })
      }
      if (cat.pet === 'rabbit') {
        const rabbitFur = pick(rabbitFurs)
        return edit({ rabbitEars: pick(rabbitEars), rabbitPattern: pick(rabbitPatterns), rabbitFur, rabbitAccent: pick(rabbitAccents.filter(color => color !== rabbitFur)), rabbitCollar: pick(collars) })
      }
      const dogFur = pick(dogFurs)
      edit({ dogEars: pick(dogEars), dogTail: pick(dogTails), dogHair: pick(dogHairs), dogPattern: pick(dogPatterns), dogFur, dogAccent: pick(dogAccents.filter(color => color !== dogFur)), dogCollar: pick(collars) })
    },
  }
}
export type Wardrobe = ReturnType<typeof useWardrobe>
