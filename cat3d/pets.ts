// Development page: the pets with legs side by side, enlarged and at their real size, with everything they can do.
import { collars, dogAccents, dogEars, dogFurs, dogHairs, dogPatterns, dogTails, initial, type Profile } from '../profile.ts'
import locales from '../locales.json'
import type { Reaction } from './reactions.ts'
import { bodyOf } from './animals.ts'
import type { Greeting } from './clips.ts'
import { idles as ponyIdles } from './ponyClips.ts'
import { idles as rabbitIdles } from './rabbitClips.ts'
import { createStage } from './stage.ts'
import { idles } from './lizardClips.ts'
import { owlActs } from './owlClips.ts'
import { idles as turtleIdles } from './turtleClips.ts'
import { idles as sheepIdles } from './sheepClips.ts'
import { duckActs } from './duckClips.ts'

const $ = (q: string) => document.querySelector<HTMLElement>(q)!
const copy = locales['zh-CN'].ui
// What the dog can be put together from, each with its names.
const parts = { dogEars: [dogEars, copy.earKinds], dogTail: [dogTails, copy.tails], dogPattern: [dogPatterns, copy.dogPatterns], dogHair: [dogHairs, copy.hairs] } as const
type Kind = Profile['pet']
let shown: Kind | 'both' = 'both', dark = matchMedia('(prefers-color-scheme: dark)').matches, collar: Profile['collar'] | null = null, side = 1, dog: Partial<Profile> = {}

const pets = (['cat', 'dog', 'lizard', 'owl', 'turtle', 'sheep', 'duck', 'pony', 'rabbit'] as const).flatMap(kind => [$('#big'), $('#row')].map(room => {
  const box = document.createElement('div'), el = document.createElement('span')
  box.className = 'pet'; el.className = 'winter-mascot'; el.dataset.show = ''
  box.append(el); room.append(box)
  const stage = createStage(el, bodyOf({ ...initial, pet: kind }))
  let from: number | null = null, moved = false
  box.onpointerdown = event => { from = event.clientX; moved = false; box.setPointerCapture(event.pointerId) }
  box.onpointermove = event => {
    if (from === null || !moved && Math.abs(event.clientX-from) < 6) return
    moved = true; stage.turn((event.clientX-from)*.012); from = event.clientX
  }
  box.onpointerup = box.onpointercancel = event => {
    if (moved) stage.turn()
    else if (event.type === 'pointerup') act(['cheek!', 'curious', 'sniff!', 'knead!', 'playful!'][tapped++ % 5])
    from = null
  }
  return { kind, box, el, stage }
}))
let tapped = 0

/** Everything mascot.ts and winterCatCarry.ts can ask for: a reaction, a greeting with `!`, a passing state with `:` and its time.
 *  Several with `>` in between follow each other. */
const groups: [string, [label: string, deed: string][]][] = [
  ['你逗它', [['摸头', 'affection:2700'], ['摇尾巴', 'cheek!'], ['歪头', 'curious'], ['邀你玩', 'playful!'], ['搭爪', 'knead!'], ['闻一闻', 'sniff!'], ['揉耳朵', 'nuzzle!'], ['靠过来', 'cheek'], ['挠后背', 'back'], ['碰尾巴', 'tail'], ['双击', 'delighted!'], ['戳太多', 'flinch'], ['长按翻肚皮', 'belly=3200>hug=2100>laze=3600>hug=1800>upright'], ['追尾巴', 'chase=2700>groom']]],
  ['拎起来', [['抱起', 'lift+held=3600>soft'], ['落下', 'brace+falling:900>firm'], ['轻落', 'soft'], ['重落', 'firm']]],
  ['逗弄和路过', [['扑到', 'spring=380>caught'], ['扑空', 'spring=380>miss'], ['刹车', 'spring=200>brake'], ['吓一跳', 'startle'], ['一闪而过', 'pass'], ['找人', 'search'], ['目送', 'farewell'], ['你回来了', 'return'], ['犹豫', 'hesitate'], ['站起来看', 'stand'], ['靠着手', 'lean'], ['怎么停了', 'peek'], ['又来了', 'trust'], ['竖耳听', 'listening:1700'], ['盯玩具', 'play:900'], ['碰到耳朵', 'brushed:430'], ['右键', 'context-menu:520']]],
  ['自己待着', [['挠痒或抖毛', 'groom'], ['舔鼻子', 'lick'], ['打瞌睡', 'nod'], ['无聊', 'bored:6400'], ['哈欠', 'yawn:1250'], ['刨窝', 'nest'], ['早晨伸懒腰', 'extend'], ['做梦', 'dream'], ['浅睡叫醒', 'rouse'], ['熟睡叫醒', 'shake']]],
  ['打字', [['跟着打字', 'typing:620'], ['打得飞快', 'keys'], ['停下来', 'pause'], ['一起想', 'ponder'], ['被打字吵醒', 'keyWake']]],
  ['任务里', [['开工', 'begin'], ['看卡片', 'wait'], ['拍拍卡片', 'paw-at-status:1500'], ['点点头', 'noted'], ['小庆祝', 'done'], ['大庆祝', 'triumph']]],
]
type Task = 'idle' | 'running' | 'waiting' | 'failed' | 'done'
let task: Task = 'idle', asleep = false, twitch = 0, following = 0
function mark() {
  for (const button of document.querySelectorAll<HTMLElement>('#tasks button')) button.setAttribute('aria-pressed', String(button.dataset.v === task))
  $('#sleep').textContent = asleep ? '叫醒' : '睡觉'
}
function deed({ el, stage, kind }: typeof pets[number], name: string) {
  const [, id, sign, ms] = /^([\w-]+)([!:])?(\d+)?$/.exec(name)!
  // `idle-rock` and the like: a habit of the lizard, the owl, the turtle, the sheep, the duck, the pony or the rabbit, on demand.
  if (id.startsWith('idle-')) { const habit = (kind === 'lizard' ? idles : kind === 'owl' ? owlActs : kind === 'turtle' ? turtleIdles : kind === 'sheep' ? sheepIdles : kind === 'duck' ? duckActs : kind === 'pony' ? ponyIdles : kind === 'rabbit' ? rabbitIdles : {})[id.slice(5)]; if (habit) stage.act(typeof habit === 'function' ? habit() : habit, side); return }
  if (sign === '!') stage.greet(id as Greeting, side, () => {})
  else if (sign === ':' || id === 'held') {
    el.dataset[id.replace(/-(\w)/g, (_, c) => c.toUpperCase())] = ''
    if (id === 'held') el.style.setProperty('--body-y', '1.4')
    if (ms) setTimeout(() => el.removeAttribute('data-'+id), +ms)
  }
  else stage.react(id as Reaction, side, undefined, () => {})
}
function act(list: string) {
  if (list === 'sleep') return sleep(!asleep)
  if (asleep && !/^(dream|shake|rouse|keyWake)$/.test(list)) sleep(false, true)
  if (asleep && list !== 'dream') { asleep = false; clearTimeout(twitch); for (const { el } of pets) el.removeAttribute('data-napping'); mark() }
  clearTimeout(following); side = -side
  for (const { el, stage } of pets) { stage.front(); el.removeAttribute('data-held') }
  const next = ([first, ...rest]: string[]) => {
    const [names, ms] = first.split('=')
    for (const pet of pets) { pet.el.removeAttribute('data-held'); for (const name of names.split('+')) deed(pet, name) }
    if (rest.length) following = window.setTimeout(next, +(ms ?? /:(\d+)/.exec(names)![1]), rest)
  }
  next(list.split('>'))
}
/** Both go to bed, and both wake up in their own way. */
function sleep(next: boolean, hurried = false) {
  if (next === asleep) return
  asleep = next; window.clearTimeout(twitch)
  if (asleep) work('idle')
  for (const { el, stage } of pets) {
    stage.front(); el.toggleAttribute('data-napping', asleep)
    if (!asleep && !hurried) stage.react('shake', 1, undefined, () => {})
  }
  const again = () => { act('dream'); twitch = window.setTimeout(again, 9000) }
  if (asleep) twitch = window.setTimeout(again, 5200)
  mark()
}
/** The state of a task, the way mascot.ts tells it to the stage. */
function work(next: Task) {
  if (next !== 'idle') sleep(false, true)
  task = next
  for (const { el, stage } of pets) {
    stage.front()
    if (next === 'waiting') el.dataset.knock = ''
    if (next === 'idle' || next === 'done') delete el.dataset.task; else el.dataset.task = next
    if (next === 'done') stage.react('done', 1, undefined, () => { if (task === 'done') { task = 'idle'; mark() } })
  }
  mark()
}
function dress() {
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  $('#theme').textContent = dark ? '浅色' : '深色'
  for (const { kind, stage } of pets) { const profile = { ...initial, ...dog, pet: kind, collar: collar ?? initial.collar, dogCollar: collar ?? 'none', lizardCollar: collar ?? 'none', turtleCollar: collar ?? 'none', sheepCollar: collar ?? 'none', ponyCollar: collar ?? 'none', rabbitCollar: collar ?? 'none' }; stage.wear(bodyOf(profile), profile, dark) }
  const worn = { ...initial, ...dog }
  for (const button of document.querySelectorAll<HTMLElement>('#parts button')) button.setAttribute('aria-pressed', String(worn[button.dataset.key as keyof typeof parts] === button.dataset.v))
}
function show(next: typeof shown) {
  shown = next
  for (const { kind, box, stage } of pets) { box.hidden = shown !== 'both' && kind !== shown; stage.visible(!box.hidden && !document.hidden) }
  for (const button of document.querySelectorAll<HTMLElement>('#kind button')) button.setAttribute('aria-pressed', String(button.dataset.v === shown))
  dispatchEvent(new Event('resize')) // the stages measure their page again
}
function fit() {
  const room = $('#big'), wide = room.clientWidth/(shown === 'both' ? pets.length/2 : 1)
  room.style.setProperty('--size', Math.min(wide*.6, room.clientHeight*.54)+'px')
}
const button = (label: string, run: () => void) => { const it = document.createElement('button'); it.textContent = label; it.onclick = run; return it }
$('#kind').onclick = event => { const next = (event.target as HTMLElement).dataset.v; if (next) show(next as typeof shown) }
$('#tasks').onclick = event => { const next = (event.target as HTMLElement).dataset.v; if (next) work(next as Task) }
const put = (patch: Partial<Profile>) => { dog = { ...dog, ...patch }; if (shown === 'cat') show('dog'); dress() }
for (const [key, [kinds, labels]] of Object.entries(parts)) {
  const bar = document.createElement('div'); bar.className = 'bar acts'
  bar.append(...kinds.map((kind, i) => { const it = button(labels[i], () => put({ [key]: kind })); it.dataset.key = key; it.dataset.v = kind; return it }))
  $('#parts').append(bar)
}
const next = (colors: string[], now = colors[0]) => colors[(colors.indexOf(now)+1) % colors.length]
$('#fur').onclick = () => put({ dogFur: next(dogFurs, dog.dogFur) })
$('#accent').onclick = () => put({ dogAccent: next(dogAccents, dog.dogAccent) })
for (const [title, deeds] of groups) {
  const head = document.createElement('h2'), bar = document.createElement('div')
  head.textContent = title; bar.className = 'bar acts'; bar.append(...deeds.map(([label, name]) => button(label, () => act(name))))
  $('#acts').append(head, bar)
}
$('#sleep').onclick = () => act('sleep')
$('#collar').onclick = () => { collar = collars[(collars.indexOf(collar ?? 'none')+1) % collars.length]; dress() }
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
dress(); show('both'); mark()
Object.assign(window, { act, work, pets, show, groups, look: (next: { dog?: Partial<Profile>, dark?: boolean }) => { dog = next.dog ?? dog; dark = next.dark ?? dark; dress() }, parts, body: (pet: Kind) => bodyOf({ ...initial, pet }) }) // for the recording script
