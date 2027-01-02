import { side as after, type Deed, type Side } from './compare.ts'
import { species, wornBy } from './fish.ts'
import * as p from '../profile.ts'

const before = (window as unknown as { before: { side: Side } }).before.side
const $ = (id: string) => document.getElementById(id)!
// The released build has no owl, turtle, sheep, duck, pony or rabbit yet.
type Kind = Exclude<p.Profile['pet'], 'owl' | 'turtle' | 'sheep' | 'duck' | 'pony' | 'rabbit'>
type Card = { more: Partial<p.Profile> & { pet: Kind }, deed: Deed }
const names: Record<Kind, string> = { cat: '小猫', dog: '小狗', fish: '小鱼', lizard: '蜥蜴' }

const both: Deed[] = [['靠过来', 'cheek', 1700], ['吓一跳', 'startle', 1500], ['庆祝', 'delighted!', 2800], ['大庆祝', 'triumph', 6000], ['睡觉和醒来', 'nap=4200>dream=1600>nap+shake', 8200], ['伸懒腰', 'extend', 2600], ['任务进行中', 'task:1', 4000], ['任务失败', 'task:3', 4000]]
const legs: Deed[] = [...both, ['摇尾巴', 'cheek!', 2200], ['邀你玩', 'playful!', 2600], ['搭爪', 'knead!', 2600], ['闻一闻', 'sniff!', 2200], ['挠后背', 'back', 1800], ['翻肚皮打滚', 'belly=3200>hug=2100>laze=3600>hug=1800>upright', 12500], ['追尾巴', 'chase=2700>groom', 4600],
  ['拎起落地', 'lift+held=2400>soft', 4000], ['扑过来', 'spring=380>caught', 2100], ['站起来看', 'stand', 2300], ['挠痒抖毛', 'groom', 2200], ['打字', 'keys', 1800], ['看卡片', 'wait', 2200]]
const deeds: Record<Kind, Deed[]> = { cat: legs, dog: legs,
  fish: [...both, ['转圈', 'chase', 2800], ['游上来看', 'stand', 2000], ['亲一下', 'cheek!', 2200], ['邀你玩', 'playful!', 2600], ['拎起落地', 'lift+held=2400>soft', 4000]],
  lizard: [...legs.filter(([, script]) => script !== 'groom'), ['吐舌头', 'idle-fly', 2600], ['左右摇', 'idle-rock', 2600], ['张嘴', 'idle-gape', 2600], ['舔眼睛', 'idle-eye', 2200]] }

const dice = () => crypto.getRandomValues(new Uint32Array(1))[0]/2**32
const pick = <T,>(items: readonly T[]) => items[Math.floor(dice()*items.length)]
const shuffle = <T,>(items: T[]) => items.map(item => [dice(), item] as const).sort((a, b) => a[0]-b[0]).map(([, item]) => item)
const deed = (kind: Kind, name: string) => deeds[kind].find(d => d[0] === name)!
const card = (pet: Kind, name: string, more: Partial<p.Profile> = {}): Card => ({ more: { ...more, pet }, deed: deed(pet, name) })
const { lizardKinds: lizards } = p
const first = () => [
  card('cat', '摇尾巴'), card('dog', '邀你玩'), card('fish', '转圈', wornBy(species.goldfish)), card('lizard', '吐舌头', lizards.chameleon),
  card('dog', '翻肚皮打滚', { dogEars: 'woolly', dogTail: 'pompon', dogHair: 'curls', dogPattern: 'solid', dogFur: '#f9eee0', dogAccent: '#d9995a', dogCollar: 'bow' }), card('cat', '追尾巴', p.presets[1]),
  card('lizard', '伸懒腰', lizards.gecko), card('fish', '大庆祝', wornBy(species.whale)), card('cat', '睡觉和醒来', p.presets[4]), card('dog', '追尾巴', { dogEars: 'tall', dogTail: 'plume', dogPattern: 'mask', dogFur: '#8a8f9d', dogAccent: '#fdf4e6', dogCollar: 'scarf' }),
  card('fish', '邀你玩', wornBy(species.betta)), card('lizard', '张嘴', lizards.dragon), card('cat', '拎起落地', p.presets[2]), card('fish', '吓一跳', wornBy(species.puffer)), card('dog', '搭爪', { dogEars: 'small', dogTail: 'curl', dogPattern: 'muzzle', dogFur: '#dc8a48', dogAccent: '#fdf4e6' }), card('cat', '站起来看', p.presets[3]),
]
function mixed(kind: Kind): Card {
  const more: Partial<p.Profile> = kind === 'cat' ? { fur: pick(p.furs), eyes: pick(p.irises), pattern: pick(p.patterns), collar: pick(p.collars) }
    : kind === 'dog' ? { dogEars: pick(p.dogEars), dogTail: pick(p.dogTails), dogHair: pick(p.dogHairs), dogPattern: pick(p.dogPatterns), dogFur: pick(p.dogFurs), dogAccent: pick(p.dogAccents), dogCollar: pick(p.collars) }
    : kind === 'fish' ? (([fishColor, fishAccent, fishTrim]) => ({ ...wornBy(pick(Object.values(species))), fishPattern: pick(p.fishPatterns), fishColor, fishAccent, fishTrim }))(pick(p.fishPaints))
    : { ...pick(Object.values(lizards)), lizardBack: pick(p.lizardBacks), lizardTail: pick(p.lizardTails), lizardPattern: pick(p.lizardPatterns), lizardSkin: pick(p.lizardSkins), lizardMark: pick(p.lizardMarks), lizardCollar: pick(p.collars) }
  return { more: { ...more, pet: kind }, deed: pick(deeds[kind]) }
}

let cards = first(), only = 'all', size = 'pair', page = 'light'
type Shown = { node: HTMLElement, open(): void, close(): void, live(on: boolean): void }
let shown: Shown[] = []
function show(item: Card): Shown {
  const node = ($('card') as HTMLTemplateElement).content.firstElementChild!.cloneNode(true) as HTMLElement, rooms = [...node.querySelectorAll<HTMLElement>('.pet')]
  const button = node.querySelector('button')!, title = () => { node.querySelector('b')!.textContent = names[item.more.pet]; button.textContent = item.deed[0] }
  let sides: ReturnType<Side>[] = [], timer = 0, playing = false
  const loop = () => { window.clearTimeout(timer); for (const s of sides) s.play(item.deed[1]); timer = window.setTimeout(() => { for (const s of sides) s.calm(); timer = window.setTimeout(loop, 1100) }, item.deed[2]) }
  const stop = () => { window.clearTimeout(timer); for (const s of sides) s.calm() }
  title()
  button.onclick = () => { const all = deeds[item.more.pet]; item.deed = all[(all.indexOf(item.deed)+1) % all.length]; title(); if (playing) loop() }
  for (const room of rooms) {
    let from: number | null = null
    room.onpointerdown = e => { from = e.clientX; room.setPointerCapture(e.pointerId) }
    room.onpointermove = e => { if (from !== null) { for (const s of sides) s.turn((e.clientX-from)*.014); from = e.clientX } }
    room.onpointerup = room.onpointercancel = () => { if (from !== null) for (const s of sides) s.turn(); from = null }
  }
  return { node,
    open() { if (!sides.length) sides = [before(rooms[0], item.more, page === 'dark'), after(rooms[1], item.more, page === 'dark')] },
    close() { playing = false; stop(); for (const s of sides) s.remove(); sides = [] },
    live(on) { if (on === playing) return; if (on) this.open(); playing = on; for (const s of sides) s.visible(on); if (on) timer = window.setTimeout(loop, 500); else stop() },
  }
}
// A phone paints about three pairs smoothly: those near the middle move, the ones at the edge hold still, the others are put away.
// Browsers keep no more than 16 canvases, two for each pair.
const PAIRS = 7, seen = new Set<Element>()
const find = (node: Element) => shown.find(s => s.node === node)
const near = new IntersectionObserver(list => {
  for (const e of list) seen[e.isIntersecting ? 'add' : 'delete'](e.target)
  const open = shown.filter(s => seen.has(s.node)).slice(0, PAIRS)
  for (const s of shown) if (!open.includes(s)) s.close()
  for (const s of open) s.open()
}, { rootMargin: '0px 0px -90px 0px' })
const middle = new IntersectionObserver(list => { for (const e of list) find(e.target)?.live(e.isIntersecting && !document.hidden) }, { rootMargin: '-22% 0px -26% 0px' })
function render() {
  near.disconnect(); middle.disconnect(); seen.clear(); shown.forEach(s => s.close())
  document.documentElement.dataset.page = page; document.documentElement.dataset.size = size
  shown = cards.filter(c => only === 'all' || c.more.pet === only).map(show)
  $('cards').replaceChildren(...shown.map(s => s.node))
  for (const { node } of shown) { near.observe(node); middle.observe(node) }
  for (const [id, value] of [['only', only], ['size', size], ['page', page]]) for (const b of $(id).querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.value === value))
}
const choose = (id: string, set: (value: string) => void) => { $(id).onclick = e => { const b = (e.target as Element).closest('button'); if (b) { set(b.value); render() } } }
choose('only', v => { only = v }); choose('size', v => { size = v }); choose('page', v => { page = v })
$('more').onclick = () => { cards = shuffle((Object.keys(names) as Kind[]).flatMap(kind => [0, 1, 2, 3].map(() => mixed(kind)))); render(); scrollTo({ top: 0 }) }
document.addEventListener('visibilitychange', () => { for (const s of shown) middle.unobserve(s.node), s.live(false), document.hidden || middle.observe(s.node) })
render()
