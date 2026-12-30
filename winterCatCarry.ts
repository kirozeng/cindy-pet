// Adapted from Cindy #19766, Copyright 2026 XD Inc., Apache-2.0. Host owns the outer frame.
const GRAVITY = 2600;
const GRIP_CHANCE = 1 / 3;
const MIN_GRIP_HEIGHT = 8;
// The preview sends coordinates in the same 38 × 37 space as the chat surface.
const WIDTH = 38, HEIGHT = 37;
const SWING_DAMPING = 5.5;
const MAX_SWING = .85;
const MAX_PULL = 9000;
const PULL_SHARE = .35;
const SWING_SOFT = .6;
const SCRUFF_X = .5;
const SCRUFF_Y = .2;
const BODY_X = .5;
const BODY_Y = .6;
const SCRUFF_RATE = 22;
const VELOCITY_RATE = 18;
const THROW_KEEP = .35;
const RIGHTING_STIFFNESS = 130;
const RIGHTING_DAMPING = .62;
// Cindy forces land at 1800 ms. Include two RAF hops and the bounce.
const MAX_FLIGHT_MS = 930;
const SLIDE_MS = 1180;
// One that swims takes its time, but is there before Cindy forces land.
const SWIM_MS = 1450, SWIM_LEAST_MS = 450, SWIM_HEIGHT = 140, STROKE_MS = 440, STROKE = .35;
const RELEASE_PAWS_MS = 110;
const LOAD_SHARE = .018;
const BOUNCE_SPEED = 320;
const BOUNCE_KEEP = .24;
const LAND_SQUASH_MS = 420;
const STRUGGLE_DELAY = .28;
const STRUGGLE_CYCLE = 1.45;
const STRUGGLE_BURST = .82;
const KICK_HZ = 4.4;
const TAIL_HZ = 2.2;
const STRUGGLE_TWIST = 34;
const POSE_RATE = 16;
const KICK_RATE = 9;
const KICK_REACH = 4;
const KICK_SPREAD = 1.3;
const TAIL_SWISH = 22;
const HELD_STRETCH = 1.4;
const FALL_STRETCH = 1.18;
const STRETCH_FLEX = .05;
const STRETCH_STIFFNESS = 170;
const STRETCH_DAMPING = .42;
const HIND_DROP = 34;
const HIND_TUCK = 2;
const SLIM = .45;
const BODY_CENTER = 45;
const HIND_X = 30;
const PAW_LEFT_X = 20;
const PAW_RIGHT_X = 54;
const GLANCE_DELAY = .45;
const GLANCE_CYCLE = 2.6;
const GLANCE_RATE = 5;
const GLANCE_SWAY = .9;
const LOOK_DOWN = .95;

interface CarryHooks {
  land(clientLeft: number): number;
  reduced(): boolean;
  inBounds?(left:number):boolean;
  deferredPosition?:boolean;
  position(x: number, y: number, falling: boolean): void;
  onSettle(completed:boolean): void;
  /** Whether it may catch hold of the wall on its way down. */
  climbs?(): boolean;
  /** Whether it swims down instead of falling. */
  swims?(): boolean;
  gesture?(phase:'lift'|'grip'|'brace'|'soft'|'firm'):void;
  look(turn: number, x: number, y: number): void;
}

type Limbs = { lx: number; ly: number; rx: number; ry: number; tail: number };
const LIMB_KEYS = ['lx', 'ly', 'rx', 'ry', 'tail'] as const;
const REST: Limbs = { lx: 0, ly: 0, rx: 0, ry: 0, tail: 0 };
const HANGING: Limbs = { lx: 0, ly: 3, rx: 0, ry: 3, tail: 0 };
const BRACING: Limbs = { lx: -.6, ly: 2.6, rx: .6, ry: 2.6, tail: -10 };

const spring = (value: number, velocity: number, stiffness: number, dt: number, ratio = 1) =>
  velocity + (-stiffness * value - 2 * ratio * Math.sqrt(stiffness) * velocity) * dt;

function fallTime(height: number, speed: number) {
  return Math.min(1.2, Math.max(.12, (-speed + Math.sqrt(speed * speed - 2 * GRAVITY * height)) / GRAVITY));
}

const swimTime = (height: number) => SWIM_MS - (SWIM_MS - SWIM_LEAST_MS) * Math.exp(-height / SWIM_HEIGHT);

/** Gently off, stroke by stroke, and slower again towards the end. */
function swum(t: number, duration: number) {
  const turn = 2 * Math.PI * Math.max(1, Math.round(duration / STROKE_MS));
  const u = t + STROKE * Math.sin(turn * t) / turn;
  return u * u * (3 - 2 * u);
}

function struggle(held: number) {
  const t = held - STRUGGLE_DELAY;
  if (t <= 0) return { power: 0, phase: 0 };
  const inCycle = t % STRUGGLE_CYCLE;
  return { power: inCycle < STRUGGLE_BURST ? Math.sin(Math.PI * inCycle / STRUGGLE_BURST) ** .6 : 0, phase: t };
}

export function winterCatCarry(el: HTMLElement, hooks: CarryHooks) {
  let mode: 'rest' | 'held' | 'falling' = 'rest';
  let tx = 0, ty = 0, vx = 0, vy = 0, angle = 0, spin = 0;
  let ox = 0, oy = 0, px = 0, py = 0, last = 0, frame = 0, heldAt = 0;
  let direction = 0;
  // Only the articulated parts use integrated springs. Travel uses the release clock.
  let flight: { start:number; duration:number; x:number; y:number; slope:number; catchAt:number; swims:boolean; sentContact?:boolean } | null = null;
  let contact: { start:number; height:number; duration:number } | null = null;
  let generation = 0;
  let slide: {start:number; x:number; height:number; bracing:boolean} | null = null;
  let hindTuck = 0;
  function clearSlide() {
    slide = null; hindTuck = 0;
    el.style.removeProperty('--scrape');
    el.removeAttribute('data-grip');
    el.style.removeProperty('--grip-l'); el.style.removeProperty('--grip-r');
  }
  let squashTimer = 0, kickPower = 0, kickPhase = 0, stretch = 1, stretchV = 0, glance = 0, gaze = 0;
  const limbs: Limbs = { ...REST };
  // A carry frame often keeps several articulated values unchanged while the
  // host is consuming the previous position. Avoid re-applying identical CSS
  // declarations and duplicate host callbacks in that interval.
  const styleCache = new Map<string,string>();
  let lookKey: string | undefined;
  const setStyle = (name:string, value:string) => {
    if (styleCache.get(name) === value) return;
    styleCache.set(name,value);
    el.style.setProperty(name,value);
  };

  // 以输入框上沿为 y=0，拖动中的位移由宿主完成，落地前逐帧回传。
  const paint = () => {
    const s = el.style;
    const falling = mode === 'falling';
    // Keep the host handoff on every active frame. A layout or visibility
    // update can discard the previous parent-frame position, so this callback
    // is intentionally not coalesced even when coordinates repeat.
    hooks.position(tx, ty, falling);
    const rotate = `${angle.toFixed(4)}rad`;
    if (styleCache.get('rotate') !== rotate) { s.rotate = rotate; styleCache.set('rotate',rotate); }
    const origin = (ox / WIDTH * 100).toFixed(3) + '% ' + (oy / HEIGHT * 100).toFixed(3) + '%';
    if (styleCache.get('transform-origin') !== origin) { s.transformOrigin = origin; styleCache.set('transform-origin',origin); }
    const kick = Math.sin(2 * Math.PI * KICK_HZ * kickPhase) * kickPower;
    const swish = Math.sin(2 * Math.PI * TAIL_HZ * kickPhase) * kickPower;
    const narrow = Math.max(0, stretch - 1) * SLIM;
    setStyle('--paw-l', `${(limbs.lx + (BODY_CENTER - PAW_LEFT_X) * narrow - KICK_SPREAD * kick).toFixed(2)}px ${(limbs.ly + KICK_REACH * Math.max(0, kick)).toFixed(2)}px`);
    setStyle('--paw-r', `${(limbs.rx + (BODY_CENTER - PAW_RIGHT_X) * narrow + KICK_SPREAD * kick).toFixed(2)}px ${(limbs.ry + KICK_REACH * Math.max(0, -kick)).toFixed(2)}px`);
    setStyle('--tail-swish', `${(limbs.tail + TAIL_SWISH * swish).toFixed(2)}deg`);
    const long = stretch - 1, drop = HIND_DROP * long - HIND_TUCK;
    const slim = Math.max(0, long) * SLIM, inward = (x: number) => (BODY_CENTER - x) * slim;
    setStyle('--body-y', stretch.toFixed(4));
    setStyle('--body-x', (1 - slim).toFixed(4));
    setStyle('--hind-show', Math.max(0, Math.min(1, long / .1)).toFixed(3));
    setStyle('--hind-l', `${(inward(HIND_X) - KICK_SPREAD * kick).toFixed(2)}px ${(drop - hindTuck + KICK_REACH * Math.max(0, -kick)).toFixed(2)}px`);
    setStyle('--hind-r', `${(-inward(HIND_X) + KICK_SPREAD * kick).toFixed(2)}px ${(drop + KICK_REACH * Math.max(0, kick)).toFixed(2)}px`);
    setStyle('--tail-drop', `0px ${drop.toFixed(2)}px`);
    const look = `${glance}|${gaze}`;
    if (look !== lookKey) { hooks.look(glance * .7, glance, gaze); lookKey = look; }
  };
  const settle = (completed=false) => {
    clearSlide();
    mode = 'rest'; flight = contact = null;
    tx = ty = vx = vy = angle = spin = kickPower = stretchV = glance = gaze = 0;
    stretch = 1;
    Object.assign(limbs, REST);
    for (const name of ['translate', 'rotate', 'transform-origin', '--paw-l', '--paw-r', '--tail-swish', '--body-x', '--body-y', '--hind-show', '--hind-l', '--hind-r', '--tail-drop']) {
      el.style.removeProperty(name);
      styleCache.delete(name);
    }
    lookKey=undefined;
    el.removeAttribute('data-carry'); el.removeAttribute('data-held'); el.removeAttribute('data-falling');
    hooks.onSettle(completed);
  };
  const squash = () => {
    el.removeAttribute('data-landed');
    void el.offsetWidth;
    el.toggleAttribute('data-landed', true);
    window.clearTimeout(squashTimer);
    squashTimer = window.setTimeout(() => el.removeAttribute('data-landed'), LAND_SQUASH_MS);
  };
  const ease = (target: Limbs, power: number, dt: number) => {
    const k = 1 - Math.exp(-POSE_RATE * dt);
    for (const key of LIMB_KEYS) limbs[key] += (target[key] - limbs[key]) * k;
    kickPower += (power - kickPower) * (1 - Math.exp(-KICK_RATE * dt));
    kickPhase += dt;
  };
  const lookAround = (target: number, down: number, dt: number) => {
    const k = 1 - Math.exp(-GLANCE_RATE * dt);
    glance += (Math.max(-1, Math.min(1, target)) - glance) * k;
    gaze += (down - gaze) * k;
  };
  const reachStretch = (target: number, dt: number) => {
    stretchV = spring(stretch - target, stretchV, STRETCH_STIFFNESS, dt, STRETCH_DAMPING);
    stretch += stretchV * dt;
  };
  const pivotTo = (nx: number, ny: number) => {
    const dx = ox - nx, dy = oy - ny, c = Math.cos(angle), s = Math.sin(angle);
    tx += dx - (dx * c - dy * s);
    ty += dy - (dx * s + dy * c);
    ox = nx; oy = ny;
  };

  const holdStep = (dt: number, now: number) => {
    const reach = 1 - Math.exp(-SCRUFF_RATE * dt);
    ox += (WIDTH * SCRUFF_X - ox) * reach;
    oy += (HEIGHT * SCRUFF_Y - oy) * reach;
    const nx = px - ox, ny = py - oy;
    const keep = 1 - Math.exp(-VELOCITY_RATE * dt);
    const pull = Math.max(-MAX_PULL, Math.min(MAX_PULL, ((nx - tx) / dt - vx) * keep / dt));
    vx += ((nx - tx) / dt - vx) * keep;
    vy += ((ny - ty) / dt - vy) * keep;
    tx = nx; ty = ny;
    const heldFor = (now - heldAt) / 1000;
    const wander = heldFor < GLANCE_DELAY ? 0 : ((heldFor - GLANCE_DELAY) % GLANCE_CYCLE) < GLANCE_CYCLE / 2 ? -1 : 1;
    if (hooks.reduced()) { angle = spin = stretchV = 0; stretch = HELD_STRETCH; glance = wander; gaze = LOOK_DOWN; ease(HANGING, 0, dt); return; }
    lookAround(wander - angle * GLANCE_SWAY, LOOK_DOWN, dt);
    const { power, phase } = struggle(heldFor);
    ease({ lx: 0, ly: 3.5, rx: 0, ry: 3.5, tail: 4 * Math.sin(Math.PI * phase) }, power, dt);
    const kick = Math.sin(2 * Math.PI * KICK_HZ * kickPhase) * kickPower;
    reachStretch(HELD_STRETCH + STRETCH_FLEX * kick, dt);
    const lever = Math.max(8, HEIGHT * .75 - oy);
    const edge = Math.max(0, Math.abs(angle) - SWING_SOFT) / (MAX_SWING - SWING_SOFT);
    spin += ((-GRAVITY * Math.sin(angle) + PULL_SHARE * pull * Math.cos(angle)) / lever + STRUGGLE_TWIST * kick
      - (SWING_DAMPING + 40 * edge * edge) * spin) * dt;
    angle = Math.max(-MAX_SWING, Math.min(MAX_SWING, angle + spin * dt));
  };

  // One release clock through touchdown. The first 13% absorbs the catch,
  // then speed stays constant even when the paws alternate or let go.
  function slideStep(dt:number, now:number) {
    if (!slide) return;
    const t = Math.min(1, Math.max(0, (now - slide.start) / SLIDE_MS));
    const smooth = (from:number, to:number) => {
      const u = Math.max(0, Math.min(1, (t-from)/(to-from)));
      return u*u*(3-2*u);
    };
    const load = Math.max(0, 1-t/.13);
    ty = -slide.height * ((1-LOAD_SHARE)*(1-t) + LOAD_SHARE*load**3);
    tx = slide.x * (1-smooth(0,.34));
    hindTuck = 7*smooth(0,.1)*(1-smooth(.72,.90));
    if (t >= 1-RELEASE_PAWS_MS/SLIDE_MS) {
      if (!slide.bracing) {
        slide.bracing = true;
        el.removeAttribute('data-grip'); hooks.gesture?.('brace');
      }
      ease(BRACING, 0, dt); reachStretch(FALL_STRETCH, dt); lookAround(0, 1, dt);
      return;
    }
    const grip = Math.sin(t*4*Math.PI) * smooth(.02,.17) * (1-smooth(.70,.89));
    const scrape = smooth(.10,.26)*(1-smooth(.75,.90))*(.18+.25*Math.abs(grip));
    el.style.setProperty('--scrape',String(scrape));
    el.style.setProperty('--grip-l', (Math.max(0,grip)*8)+'px');
    el.style.setProperty('--grip-r', (Math.max(0,-grip)*8)+'px');
    ease({lx:0,ly:0,rx:0,ry:0,tail:-13*grip},.23,dt);
    reachStretch(1.28+.14*smooth(.02,.14)-.18*smooth(.70,.90),dt);
    lookAround(grip*.7,t<.26?-.96:1,dt);
  }
  function touchdown(now:number, speed:number) {
    const impulse = Math.max(65, Math.min(225, speed * BOUNCE_KEEP));
    contact = {start:now, height:impulse ** 2 / (2 * GRAVITY), duration:Math.max(115,2000*impulse/GRAVITY)};
    tx = ty = 0;
    flight = null;
    clearSlide();
    el.removeAttribute('data-falling');
    squash(); hooks.gesture?.(speed>BOUNCE_SPEED?'firm':'soft');
  }
  function fallStep(dt:number, now:number) {
    if (hooks.reduced()) return true;
    spin = spring(angle, spin, RIGHTING_STIFFNESS, dt, RIGHTING_DAMPING); angle += spin * dt;
    if (contact) {
      // Keep the feet planted for a beat before the rebound.
      const elapsed = now - contact.start;
      const t = Math.min(1, Math.max(0, (elapsed-32)/contact.duration));
      ty = -4 * contact.height * t * (1-t);
      ease(REST, 0, dt); reachStretch(1, dt); lookAround(0, 0, dt);
      return elapsed >= contact.duration + 90;
    }
    const f = flight!;
    const elapsed = Math.max(0, now-f.start);
    let impactSpeed: number;
    if (f.catchAt && elapsed >= f.catchAt) {
      if (!slide) {
        const u = f.catchAt / f.duration;
        slide = {start:f.start+f.catchAt, bracing:false, x:f.x*(1-u),
          height:-f.y*(1-u)*(1+u*(1-f.slope))};
        if (elapsed < f.catchAt+SLIDE_MS-RELEASE_PAWS_MS) {
          el.toggleAttribute('data-grip',true); hooks.gesture?.('grip');
        }
      }
      slideStep(dt,now);
      if (now < slide.start + SLIDE_MS) return false;
      impactSpeed = slide.height*(1-LOAD_SHARE)*1000/SLIDE_MS;
    } else {
      const t = Math.min(1,elapsed/f.duration), left = f.swims ? 1-swum(t,f.duration) : 1-t;
      tx = f.x * left;
      ty = f.swims ? f.y * left : f.y * (1-t) * (1+t*(1-f.slope));
      ease(BRACING, 0, dt); reachStretch(FALL_STRETCH, dt); lookAround(0, 1, dt);
      if (t<1) return false;
      impactSpeed = Math.max(0,-f.y)*(2-f.slope)*1000/f.duration;
    }
    // The parent paints the zero-height position on its next RAF.
    if (hooks.deferredPosition && !f.sentContact) f.sentContact=true;
    // Water does not bounce.
    else if (f.swims) { hooks.gesture?.('soft'); return true; }
    else touchdown(now, impactSpeed);
    return false;
  }
  function run() {
    if (frame) return;
    const id = generation;
    frame = requestAnimationFrame(now => {
      if (id !== generation) return;
      frame = 0;
      const dt = Math.min(1/30,Math.max(1/240,(now-last)/1000));
      last = now;
      if (mode === 'held') holdStep(dt,now);
      else if (mode === 'falling' && fallStep(dt,now)) { settle(true); return; }
      if (mode !== 'rest') { paint(); run(); }
    });
  }
  function interrupt() {
    generation++; cancelAnimationFrame(frame); frame = 0;
    window.clearTimeout(squashTimer); el.removeAttribute('data-landed');
    clearSlide(); flight = contact = null; lookKey=undefined;
  }
  return {
    held: () => mode === 'held',
    busy: () => mode !== 'rest',
    grab(left: number, top: number, pointerX: number, pointerY: number) {
      interrupt(); hooks.gesture?.('lift');
      tx = left; ty = top; vx = vy = direction = 0;
      const gx = pointerX-left, gy = pointerY-top;
      if (mode === 'rest') { ox = gx; oy = gy; }
      else pivotTo(gx,gy);
      px = pointerX; py = pointerY; mode = 'held'; last = heldAt = performance.now(); kickPhase = 0;
      el.removeAttribute('data-falling');
      el.toggleAttribute('data-carry', true); el.toggleAttribute('data-held', true);
      paint(); run();
    },
    point(clientX: number, clientY: number) {
      if (Math.abs(clientX-px)>.5) direction = Math.sign(clientX-px);
      px = clientX; py = clientY;
    },
    release(left: number, top: number, roll?: number) {
      if (mode !== 'held') return;
      tx = left; ty = top;
      el.removeAttribute('data-held');
      if (hooks.reduced()) { hooks.land(tx); settle(); return; }
      pivotTo(WIDTH * BODY_X, HEIGHT * BODY_Y);
      // Bound fling velocity independently of the latest pointer displacement.
      const speed = Math.max(-180,Math.min(650,vy));
      const swims = hooks.swims?.() ?? false;
      const duration = swims ? swimTime(Math.abs(ty)) : Math.min(MAX_FLIGHT_MS, 1000*fallTime(-Math.abs(ty),speed));
      const slope = ty < 0 ? Math.max(0,Math.min(1.2,speed*duration/(-ty*1000))) : 1;
      // Momentum is only a wall-grip eligibility check. Never project the
      // landing point: a short reversal could otherwise undo the whole drag.
      const drift = direction*vx>0 ? vx*THROW_KEEP*duration/1000 : 0;
      const projected = Math.max(left-WIDTH,Math.min(left+WIDTH,tx+drift));
      const target = hooks.land(left);
      const eligible = (hooks.climbs?.() ?? true) && -top >= MIN_GRIP_HEIGHT && -ty >= MIN_GRIP_HEIGHT &&
        (!hooks.inBounds || (hooks.inBounds(left) && hooks.inBounds(projected)));
      const catchAt = eligible && (roll ?? Math.random()) < GRIP_CHANCE ? Math.min(95,duration*.44) : 0;
      tx -= target;
      last = performance.now();
      flight = {start:last, duration, x:tx, y:ty, slope, catchAt, swims};
      el.toggleAttribute('data-falling',true);
      mode = 'falling'; hooks.gesture?.('brace'); paint(); run();
    },
    suspend() {
      if (mode !== 'falling') return false;
      generation++; cancelAnimationFrame(frame); frame = 0;
      return true;
    },
    resume() {
      if (mode === 'falling') run();
    },
    landed() {
      if (mode !== 'falling') return;
      generation++; cancelAnimationFrame(frame); frame = 0;
      if (!contact && !flight?.swims && !hooks.reduced()) touchdown(performance.now(), 0);
      settle();
    },
    stop() {
      interrupt();
      if (mode !== 'rest') settle();
    },
  };
}
