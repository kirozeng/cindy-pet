// Development page: the cat and the dog side by side, enlarged and at their real size.
import { collars, presets } from '../profile.ts'
import { coats, dog as breed, ears, tilt, wag } from './dog.ts'
import type { Coat } from './look.ts'
import { cat } from './rig.ts'
import { createStage } from './stage.ts'

const $ = (q: string) => document.querySelector<HTMLElement>(q)!
const dog = { ...breed } // the ears change under the running stage
const kinds = { dog: { animal: dog, coats }, cat: { animal: cat, coats: presets } }
type Kind = keyof typeof kinds
let shown: Kind | 'both' = 'both', dark = matchMedia('(prefers-color-scheme: dark)').matches, coat = 0, collar: Coat['collar'] | null = null, side = 1

const pets = (['cat', 'dog'] as const).flatMap(kind => [$('#big'), $('#row')].map(room => {
  const box = document.createElement('div'), el = document.createElement('span')
  box.className = 'pet'; el.className = 'winter-mascot'; el.dataset.show = ''
  box.append(el); room.append(box)
  const stage = createStage(el, kinds[kind].animal)
  let from: number | null = null, moved = false, tapped = 0
  box.onpointerdown = event => { from = event.clientX; moved = false; box.setPointerCapture(event.pointerId) }
  box.onpointermove = event => {
    if (from === null || !moved && Math.abs(event.clientX-from) < 6) return
    moved = true; stage.turn((event.clientX-from)*.012); from = event.clientX
  }
  box.onpointerup = box.onpointercancel = event => {
    if (moved) stage.turn()
    else if (kind === 'dog' && event.type === 'pointerup') { if (event.timeStamp-tapped < 320) act('tilt'); else act('wag'); tapped = event.timeStamp }
    from = null
  }
  return { kind, box, el, stage }
}))
const dogs = () => pets.filter(pet => pet.kind === 'dog')
function act(name: 'wag' | 'tilt') {
  if (shown === 'cat') show('dog')
  if (name === 'tilt') side = -side
  for (const { stage } of dogs()) { stage.front(); stage.act(name === 'wag' ? wag() : tilt(side), side) }
}
function dress() {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  $('#theme').textContent = dark ? '浅色' : '深色'
  for (const { kind, stage } of pets) { const all = kinds[kind].coats, own = all[coat % all.length]; stage.coat({ ...own, collar: collar ?? own.collar }, dark) }
}
function show(next: typeof shown) {
  shown = next
  for (const { kind, box, stage } of pets) { box.hidden = shown !== 'both' && kind !== shown; stage.visible(!box.hidden && !document.hidden) }
  for (const button of document.querySelectorAll<HTMLElement>('#kind button')) button.setAttribute('aria-pressed', String(button.dataset.v === shown))
  dispatchEvent(new Event('resize')) // the stages measure their page again
}
function fit() {
  const room = $('#big'), wide = room.clientWidth/(shown === 'both' ? 2 : 1)
  room.style.setProperty('--size', Math.min(wide*.6, room.clientHeight*.6)+'px')
}
$('#kind').onclick = event => { const next = (event.target as HTMLElement).dataset.v; if (next) show(next as typeof shown) }
$('#wag').onclick = () => act('wag')
$('#tilt').onclick = () => act('tilt')
$('#coat').onclick = () => { coat++; collar = null; dress() }
$('#collar').onclick = () => { collar = collars[(collars.indexOf(collar ?? kinds.dog.coats[coat % coats.length].collar)+1) % collars.length]; dress() }
$('#ear').onclick = () => { const all = Object.values(ears); dog.ear = all[(all.findIndex(ear => ear === dog.ear)+1) % all.length]; dress() }
$('#theme').onclick = () => { dark = !dark; dress() }
// Everyone keeps an eye on the mouse. A finger is only there while it touches.
addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || event.buttons) return
  for (const { el, stage } of pets) { const box = el.getBoundingClientRect(), k = 38/(box.width || 38); stage.point((event.clientX-box.x)*k, (event.clientY-box.y)*k) }
})
document.documentElement.addEventListener('pointerleave', () => pets.forEach(pet => pet.stage.leave()))
document.addEventListener('visibilitychange', () => show(shown))
addEventListener('resize', fit)
const still = matchMedia('(prefers-reduced-motion: reduce)'), calm = () => pets.forEach(pet => pet.stage.motion(still.matches))
still.addEventListener('change', calm); calm()
dress(); show('both')
Object.assign(window, { act, pets, show, look: (next: { coat?: number, dark?: boolean }) => { coat = next.coat ?? coat; dark = next.dark ?? dark; dress() } }) // for the recording script
