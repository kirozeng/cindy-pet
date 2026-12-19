// Every limb is a round-ended curve in the same viewBox as the spine. The
// shoulder/hip, elbow and contact point interpolate on the SAME clock. The
// two normal seated paws stay on the front curves, including the white socks.
type Leg = [rootX:number, rootY:number, bendX:number, bendY:number, x:number, y:number]
type Stance = [back:string, left:Leg, right:Leg, near:Leg, far:Leg]
type Track = (selector:string, frames:Keyframe[], ms:number)=>void

const seated: Stance = [
  'M17 72 C22 61 24 52 43 52 C57 59 77 52 80 71 C80 81 74 86 64 86 L26 86 C18 86 15 81 17 72Z',
  [25,68,21,74,21,85],[49,68,53,74,53,85],[59,67,60,71,60,77],[66,68,67,73,67,77]
]
const load: Stance = [
  'M13 73 C13 61 25 52 43 52 C65 52 81 56 81 71 C81 82 74 86 64 86 L26 86 C18 86 13 82 13 73Z',
  [24,69,20,74,21,85],[48,68,52,75,53,85],[58,66,62,72,60,79],[67,67,71,72,68,79]
]
const rising: Stance = [
  'M12 64 C12 50 25 45 43 44 C62 42 81 45 81 62 C81 75 75 79 64 79 L25 82 C16 82 12 76 12 64Z',
  [22,63,17,70,19,84],[43,63,46,71,44,83],[59,61,62,71,59,80],[69,60,74,71,70,81]
]
const step: Stance = [
  'M10 52 C10 39 23 32 41 32 C62 32 80 35 80 52 C80 66 76 68 65 68 L23 70 C14 70 10 65 10 52Z',
  [18,54,15,67,15,81],[34,54,35,67,32,78],[59,54,61,69,57,81],[71,53,74,69,72,81]
]
const standing: Stance = [
  'M10 46 C10 33 22 27 40 27 C63 27 79 31 79 49 C79 62 76 65 65 65 L22 65 C13 65 10 59 10 46Z',
  [17,48,16,68,14,81],[31,49,31,67,28,81],[59,48,60,68,56,81],[72,49,73,67,71,81]
]
const reach: Stance = [
  'M12 72 C12 58 25 51 44 48 C65 45 81 50 81 67 C81 77 75 82 64 82 L25 86 C16 86 12 81 12 72Z',
  [24,68,16,74,14,84],[46,68,42,73,38,85],[60,66,64,73,60,80],[68,65,71,72,70,80]
]
const bow: Stance = [
  'M13 70 C13 58 34 52 51 40 C69 26 84 39 84 59 C84 70 77 74 65 74 L33 80 C19 83 13 79 13 70Z',
  [24,67,14,72,6,81],[44,65,36,75,26,81],[60,57,61,72,57,81],[70,55,74,68,75,81]
]
const stretched: Stance = [
  'M18 68 C19 56 46 53 57 34 C72 13 87 33 86 52 C86 61 78 64 66 65 L40 75 C26 80 18 77 18 68Z',
  [29,66,14,73,3,81],[48,61,36,73,21,81],[60,51,60,65,53,81],[73,49,77,64,79,81]
]
const curve = ([x,y,cx,cy,tx,ty]:Leg) => 'M'+x+' '+y+' Q'+cx+' '+cy+' '+tx+' '+ty
const limbs = [1,2,3,4] as const
export const foldedLegs = limbs.map(index=>curve(seated[index]))
export const seatedBack = seated[0]

// Turn the tip outwards before raising it. Interpolating the two closed
// silhouettes directly used to fold the outline through itself mid-stride.
function sweep(el:HTMLElement, long:boolean, ms:number, track:Track) {
  const rest = getComputedStyle(el).getPropertyValue('--curve').trim()
  const trail = 'M69 63 C82 63 91 74 91 83 C91 91 88 96 84 99 C81 101 78 102 75 102'
  const swing = 'M69 55 C83 55 87 71 96 74 C101 76 105 75 108 73 C110 72 111 70 111 68'
  const turn = 'M70 48 C84 48 89 50 98 46 C104 43 108 40 109 34 C110 31 110 29 109 27'
  const high = long ? 'M71 44 C82 39 89 28 86 19 C85 15 82 12 79 10 C78 9 77 9 76 9'
                    : 'M67 42 C82 42 82 58 96 56 C103 55 107 51 109 46 C110 44 110 41 111 40'
  const flick = long ? 'M71 44 C82 39 88 28 85 19 C83 14 80 11 76 10 C74 9 73 9 72 9'
                     : 'M67 42 C82 42 82 57 96 55 C103 54 106 49 107 43 C108 40 108 38 107 35'
  const bend = long ? turn : high
  const keys = [rest,rest,trail,swing,bend,high,flick,high,bend,swing,trail,rest]
  const offsets = [0,.085,.16,.236,.305,.39,.52,.61,.665,.74,.837,1]
  track('.winter-perch-tail',keys.map((d,i)=>({offset:offsets[i],d:d===rest?rest:'path("'+d+'")',
    easing:i===1||i>=5&&i<=6||i===10?'ease-in-out':'cubic-bezier(.33,.2,.6,.86)'})),ms+250)
}

export function stride(el:HTMLElement, long:boolean, ms:number, track:Track) {
  const poses = long ? [seated,load,reach,bow,stretched,stretched,bow,reach,load,seated]
                     : [seated,load,rising,step,standing,standing,step,rising,load,seated]
  const offsets = [0,.08,.165,.265,.4,.69,.795,.89,.95,1]
  const frames = (draw:(pose:Stance,i:number)=>Keyframe) => poses.map((pose,i)=>({
    offset:offsets[i], easing:i===0||i===4||i===8?'ease-in-out':'cubic-bezier(.34,.24,.55,.88)', ...draw(pose,i)
  }))
  // The clip path for the coat and the solid back move together.
  track('.spine',frames(([d])=>({d:'path("'+d+'")'})),ms)
  sweep(el,long,ms,track)
  for(const index of limbs){
    track('.foot-'+(index-1),frames(pose=>({d:'path("'+curve(pose[index])+'")'})),ms)
    if(index>2)continue
    const paw = index===1?'.paw-left':'.paw-right'
    const start = seated[index]
    track(paw,frames(pose=>({transform:'translate('+(pose[index][4]-start[4])+'px,'+(pose[index][5]-start[5])+'px)'})),ms)
    const selector = paw+' > g > path'
    const original = el.querySelector(selector)!.getAttribute('d')!
    track(selector,frames(pose=>({d:pose===seated||pose===load?'path("'+original+'")':'var(--step-paw)'})),ms)
  }
  // Withdraw the seated tufts beneath the body while it still bears weight.
  const tufts = '.winter-foreleg,.winter-tucked-paws'
  track(tufts,[
    {offset:0,transform:'translateY(0px)'},{offset:.08,transform:'translateY(-7px)'},
    {offset:.95,transform:'translateY(-7px)'},{offset:1,transform:'translateY(0px)'}
  ],ms)
  for(const part of ['.winter-foreleg','.winter-tucked-paws']) {
    const opacity=part==='.winter-foreleg'?1:'var(--seated-tuft)'
    track(part,[
      {offset:0,opacity},{offset:.08,opacity:0},{offset:.95,opacity:0},{offset:1,opacity}
    ],ms)
  }
  // Both anchors follow the stance even if their paint changes halfway through.
  const lift=[0,0,6,17,22,22,17,6,0,0]
  track('.back-print',frames((_,i)=>({transform:'translateY('+(-lift[i])+'px)'})),ms)
  track('.chest-print',frames((_,i)=>({transform:'translate('+(-lift[i]*.55)+'px,'+(-lift[i])+'px)'})),ms)
}
