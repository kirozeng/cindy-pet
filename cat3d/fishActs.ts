// Development page: a fish in a tank and at its real size next to the cat and the dog, driven by the controller of the chat.
import { localCat } from '../localCat.ts'
import { initial, type Profile } from '../profile.ts'
import locales from '../locales.json'
import type { Activity } from '../task.ts'
import { species, wornBy } from './fish.ts'
import { stageOf } from './stages.ts'

const $ = (id: string) => document.getElementById(id)!
const kinds = Object.keys(species) as (keyof typeof species)[], names = locales['zh-CN'].ui.fishPresets
let dark = matchMedia('(prefers-color-scheme: dark)').matches, kind = kinds[0], asleep = false, task: Activity = 'idle'
const pets = ([['tank', 'fish'], ['row', 'fish'], ['row', 'cat'], ['row', 'dog']] as [string, Profile['pet']][]).map(([where, pet]) => {
  const room = document.createElement('div'), el = document.createElement('span')
  room.className = 'pet'; el.className = 'winter-mascot'; room.append(el); $(where).append(room)
  return { pet, room, el, local: localCat(el, room) }
})
const mark = (id: string, value: string) => { for (const b of $(id).querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.v === value)) }
const state = () => mark('tasks', asleep ? 'sleep' : task)
function wear(next = kind, night = dark) {
  kind = next; dark = night; mark('kinds', kind)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'; $('theme').textContent = dark ? '浅色' : '深色'
  for (const { pet, el } of pets) stageOf(el).dress({ ...initial, ...wornBy(species[kind]), pet }, dark)
}
function work(next: Activity) {
  if (asleep) { asleep = false; for (const { local } of pets) local.player.wake(1, true) }
  task = next; for (const { local } of pets) local.player.activity(next); state()
}
/** `triumph` is for a task of more than five minutes. */
function finish(how: 'done' | 'triumph') {
  if (asleep) work('idle')
  task = 'idle'; state()
  for (const { local, el } of pets) { local.player.activity('idle', false); local.player.reset(); local.player.wake(); stageOf(el).react(how, 1, undefined, () => {}) }
}
function sleep() {
  const next = !asleep
  work('idle'); if (!next) return
  asleep = true; for (const { local } of pets) local.player.sleep(); state()
}
const button = (label: string, value: string, run: () => void) => { const b = document.createElement('button'); b.textContent = label; b.dataset.v = value; b.onclick = run; return b }
$('kinds').append(...kinds.map((id, i) => button(names[i], id, () => wear(id))))
$('tasks').append(...([['平时', 'idle'], ['干活中', 'running'], ['等你确认', 'waiting'], ['失败', 'failed']] as const).map(([label, id]) => button(label, id, () => work(id))),
  button('完成', 'done', () => finish('done')), button('大功告成', 'triumph', () => finish('triumph')), button('睡觉', 'sleep', sleep))
$('theme').onclick = () => wear(kind, !dark)
// Everyone keeps an eye on the mouse. A finger is only there while it touches.
addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse') return
  for (const { local, room } of pets) if (!room.contains(event.target as Node) && !local.carry.busy()) local.player.move(...local.point(event))
})
document.documentElement.addEventListener('pointerleave', () => pets.forEach(({ local }) => local.player.leave()))
const show = () => pets.forEach(({ local }) => local.visible(!document.hidden))
document.addEventListener('visibilitychange', show)
// Falling asleep by itself and being woken by a touch show on the buttons too.
new MutationObserver(() => { const now = pets[0].el.hasAttribute('data-napping'); if (now !== asleep) { asleep = now; state() } }).observe(pets[0].el, { attributes: true, attributeFilter: ['data-napping'] })
wear(); show(); state()
Object.assign(window, { pets, stageOf, wear }) // for tests/fishActs.mjs
