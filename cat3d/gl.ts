// A small WebGL2 renderer for one flat-shaded character. Two passes:
//   1. colour + packed depth into a supersampled target
//   2. resolve, outer rim from dilated coverage, inner contour from depth steps
// Everything is drawn in "cat units": the 86 × 84 space of the SVG cat, y up,
// origin on the ledge. Orthographic, so the head never changes size.
export const STRIDE = 11 // position 3, normal 3, material-space 3, material, detail
export const MAX_VERTS = 14000

type Uniforms = Record<string, number | ArrayLike<number>>
/** Shader inputs by name: the coat changes when the cat is dressed, the face every frame. */
export type Look = { fur: number[], coat: Uniforms, edge: Uniforms }
export type Face = {
  /** half width, upper lid, lower lid, openness — for each eye */
  uLid: Float32Array
  /** x, y, radius x, radius y — for each eye */
  uIris: Float32Array
  /** closed curve: +1 asleep (U), −1 smiling (∩) */
  uArc: Float32Array
  /** 1 shows the tongue, below 0 the mouth opens for a yawn */
  uTongue: number
  /** 1 raises the brows in the middle. Only for an animal that has them. */
  uWorry?: number
  /** Which way the face turns, −1 to 1. For eyes on the side of the head. */
  uFacing?: number
  /** How far the skin has gone darker, grey and brighter, 0 to 1 each. For an animal that changes colour. */
  uTone?: Float32Array
}
/** A round-ended stroke next to the cat, a dot when both ends meet. */
export type Fx = { uSeg: number[], uR: number, uSoft: number, uTint: number[] }

const PITCH = 9 * Math.PI / 180
export const TILT_Y = Math.cos(PITCH), TILT_Z = Math.sin(PITCH)
const sceneVs = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aUv; layout(location=3) in vec2 aMat;
uniform vec4 uView;
const vec2 PITCH = vec2(${TILT_Y}, ${TILT_Z});
out vec3 vNor; out vec3 vUv; flat out int vMat; out float vDetail; out float vDepth;
vec3 tilt(vec3 p){ return vec3(p.x, p.y*PITCH.x - p.z*PITCH.y, p.y*PITCH.y + p.z*PITCH.x); }
void main(){
  vec3 p = tilt(aPos);
  vNor = tilt(aNor); vUv = aUv; vMat = int(aMat.x+.5); vDetail = aMat.y; vDepth = p.z;
  gl_Position = vec4(p.xy*uView.xy + uView.zw, -p.z/220., 1.);
}`

/** Every scene shader begins with this. */
export const head = `#version 300 es
precision highp float; precision highp int;
in vec3 vNor; in vec3 vUv; flat in int vMat; in float vDetail; in float vDepth;
layout(location=0) out vec4 oColor; layout(location=1) out vec4 oData;
float cover(float d){ return clamp(.5 - d/max(fwidth(d),1e-4), 0., 1.); }
`
/** Cartoon light on `col`, material `m`, normal `n`: one soft-edged shadow step and a faint top plane. */
export const light = `
  float l = dot(n, normalize(vec3(-.42,.78,.52)));
  float lit = smoothstep(-.20,-.08,l);
  bool front = m==1 && vUv.z>4.;
#ifdef FISH
  if(m==0) lit = mix(lit, 1., .55*smoothstep(-2.,10.,vUv.z)); // hardly any shadow on the face, as on the others
#endif
  col *= mix(front ? mix(1.,uShade,.35) : uShade, 1., lit);
  if(m<5 && !front) col += uSheen*smoothstep(.70,.86,l);
  float far = vDepth;
`
/** Colour and depth, packed the way postFs reads them. */
export const output = `
  float d = clamp(far/240.+.5, 0., 1.)*255.;
  oColor = vec4(col, 1.);
  oData = vec4(floor(d)/255., fract(d), m==1?1.:0., 1.);
`
/** The cat's scene shader, with DOG defined the dog's and with FISH the fish's. */
export const sceneFs = `${head}
#ifdef DOG
uniform vec3 uPal[14];
#else
uniform vec3 uPal[13];
#endif
uniform int uPattern;
uniform vec3 uEye, uPupil, uInk, uNose; uniform float uEyeRim, uGloss, uShade, uSheen, uTongue;
uniform vec4 uLid[2]; uniform vec4 uIris[2]; uniform float uArc[2];
#ifdef DOG
const vec2 EYE = vec2(10.8, 2.0), TILT = vec2(1., 0.);
// How far each marking reaches, 0 for none.
uniform vec4 uMark; // blaze, mask, belly, saddle
uniform vec4 uTrim; // socks, tip of the tail, spots, patch around one eye
uniform float uWorry; uniform vec3 uIrisRim; // rim of an eye on black fur
uniform vec3 uLining; uniform float uFold; // inside of the ears, how far up it shows where they fold
float bright(vec3 c){ return dot(c, vec3(.3,.6,.1)); }
// Lines are drawn darker than what they are on, or lighter where that is black.
vec3 line(vec3 c){ return bright(c)>.25 ? c*vec3(.34,.27,.27) : vec3(.98,.96,.92); }
float spots(vec3 q){
  float d = 9.;
  for(int i=0;i<8;i++){
    vec3 c = floor(q-.5) + vec3(i&1, (i>>1)&1, i>>2), h = fract(sin(vec3(dot(c,vec3(12.9,78.2,37.7)), dot(c,vec3(39.3,11.1,83.1)), dot(c,vec3(73.1,52.2,9.1))))*4375.5);
    d = min(d, length(q-c-.25-.5*h) - uTrim.z*(.45+.75*h.x));
  }
  return uTrim.z>0. ? d : 9.;
}
// Palette: 1 white parts, 2 brows, 3 ears and patch, 4 saddle, spots and tail, 6 muzzle.
vec3 dogFace(vec3 p, vec3 base){
  float x = abs(p.x), top = mix(-22., -1., uMark.y) - .5*max(0., 9.-p.z);
  base = mix(base, uPal[4], cover(max(spots(p/9.5), p.z>0. ? max(6.-length(vec2(x,p.y)-EYE), 9.-length(p.xy+vec2(0.,8.))) : -9.)));
  if(uTrim.w>0.) base = mix(base, uPal[3], cover(length((p.xy-EYE-vec2(.8,.6))/vec2(1.,1.1))-uTrim.w)*step(0.,p.z));
  if(uMark.y>0.) base = mix(base, uPal[1], cover(p.y-top-.12*x));
  if(uMark.x>0.) base = mix(base, uPal[1], cover(x-uMark.x*mix(.55, 1.2, smoothstep(2.,20.,p.y)))*step(0.,p.z));
  if(uPal[6]!=uPal[0]) base = mix(base, uPal[6], cover(length(vec2(p.x*(1.+.022*(p.y+9.)),p.y+10.4)/vec2(1.22,1.))-10.2)*step(0.,p.z));
  if(uPal[2]!=uPal[0]) base = mix(base, uPal[2], cover(length((vec2(x,p.y)-vec2(9.8,11.5))/vec2(1.35,1.))-1.8)*step(0.,p.z));
  return base;
}
const vec3 TONGUE = vec3(.95,.50,.55);
// Out between the lips and up over the nose, on the face and on the nose alike.
vec3 lick(vec3 col, vec2 p){
  float up = uTongue-2., open = min(1.,up*4.), lip = p.y+11.6-.05*p.x*p.x;
  float d = max(length(vec2(p.x, p.y-clamp(p.y, -15., mix(-15., -3.4, up))))-2.9, -lip);
  col = mix(col, line(col), .75*open*cover(length(vec2(max(0.,abs(p.x)-5.*open), lip))-.75));
  return mix(mix(col, TONGUE*.55, .8*cover(d-.65)), TONGUE, cover(d));
}
// The mouth only shows open: a broad laugh with its corners up and the tongue out, or a yawn.
vec3 mouth(vec3 col, vec3 p){
  const vec3 INSIDE = vec3(.36,.12,.15);
  if(uTongue<-.02){
    float o = -uTongue; vec2 m = p.xy-vec2(0.,-10.2-2.6*o);
    float hole = cover(length(m/vec2(4.4*(.6+.4*o),4.4*o+.2))*4.-4.);
    return mix(col, mix(INSIDE, TONGUE, cover(length((m+vec2(0.,3.1*o))/vec2(1.25,1.))-2.6*o)), hole);
  }
  if(uTongue<.02) return col;
  if(uTongue>1.99) return lick(col, p.xy);
  float x = abs(p.x), y = p.y+9.4-.05*x*x, in_ = x/6.4, deep = 5.6*uTongue*sqrt(max(0.,1.-in_*in_)); // y above the upper lip
  vec3 lip = line(col);
  col = mix(col, lip, .75*uTongue*cover(length(vec2(max(0.,x-8.1), y))-.75)); // on beyond the opening, up into the cheeks
  col = mix(col, INSIDE, cover(max(max(y-.3, -y-deep), x-6.4)));
  float tongue = max(length((p.xy-vec2(0.,-10.6-4.2*uTongue))/vec2(1.,1.45))-3.5*uTongue, y+1.5);
  col = mix(col, lip, .6*cover(tongue-.7)*step(deep, -y)); // its rim where it hangs over the lip
  return mix(col, mix(TONGUE, TONGUE*.82, cover(max(x-.45, -y-6.5*uTongue))), cover(tongue));
}
vec3 dogBody(vec3 tube, vec3 base){
  float a = abs(atan(tube.y,tube.z)/3.14159); // 0 along the back, 1 under the belly
  base = mix(base, uPal[4], cover(spots(tube*vec3(5.,1.5,1.5)+3.)));
  if(uMark.w>0.) base = mix(base, uPal[4], cover(a-uMark.w+.30*smoothstep(.55,.95,tube.x)));
  if(uMark.z>0.) base = mix(base, uPal[1], cover(1.-uMark.z-a-.16*smoothstep(.4,.7,tube.x)));
  return base;
}
// Standing it shows its inside like the cat's. Folded only up to the fold, and the flap curls into the shade next to the face.
vec3 dogEar(vec3 p, vec3 base, float front){
  float down = abs(p.x)-1., in_ = max(abs(p.y)-.62*(1.-p.z*.85), p.z-.80);
  float stem = max(abs(p.y)-.5, p.z-uFold), curl = .10+1.5*(p.z-.62)*(p.z-.62) - p.y*sign(p.x);
  base *= mix(1., uShade, down*cover(max(curl, uFold-p.z))*step(0.,front));
  return mix(base, uLining, cover(mix(in_, stem, down))*step(0.,front)*.9);
}
#else
const vec2 EYE = vec2(11.6, 3.2), TILT = vec2(.990, .139); // the ovals lean outwards
#endif
// Stripes, bib and patches live in head space, so they turn with the skull.
vec3 faceCoat(vec3 p, vec3 base){
  if(uPattern==1){
    float back = p.z<0. ? 1. : 0.;
    float crown = 0.;
    for(int i=-1;i<=1;i++){
      float x = p.x - float(i)*7.4*(1.-.012*max(0.,-p.z));
      float bottom = (i==0?6.5:9.5) - back*18.;
      crown = max(crown, cover(max(abs(x) - 2.3*smoothstep(bottom-1.,bottom+9.,p.y), bottom-p.y)));
    }
    float cheek = 0.; float ax = abs(p.x);
    for(int i=0;i<2;i++){
      float y = p.y + 3.6 + float(i)*6. + (ax-20.)*.18;
      cheek = max(cheek, cover(abs(y) - 1.35*smoothstep(13.5,24.,ax)));
    }
    return mix(base, uPal[2], max(crown, cheek*step(13.5,ax)));
  }
  if(uPattern==2){
    // A white muzzle with a narrow blaze between the eyes.
    float w = p.y>-4. ? 3.1*(1.-smoothstep(-4.,2.5,p.y)) : mix(3.1, 27., smoothstep(-3.5,-14.,p.y));
    float d = abs(p.x) - w;
    return mix(base, uPal[1], cover(d)*step(0.,p.z+4.)*step(.05,w));
  }
  if(uPattern>=3){
    float a = length((p-vec3(-17.,9.,5.))/vec3(17.5,16.5,21.))-1.;
    float b = length((p-vec3(18.,11.,-2.))/vec3(16.5,17.5,23.))-1.;
    base = mix(base, uPal[3], cover(a)); return mix(base, uPal[4], cover(b));
  }
  return base;
}
vec3 bodyCoat(vec3 tube, vec3 base){
  float turn = atan(tube.y,tube.z)/3.14159; vec2 uv = vec2(tube.x, turn);
  float a = abs(turn); // 0 along the back, 1 under the belly
  if(uPattern==1){
    float s = abs(fract(uv.x*5.2+.1)-.5) - .15*(1.-smoothstep(.42,.72,a));
    return mix(base, uPal[2], cover(s)*step(a,.7)*step(.04,uv.x)*step(uv.x,.8));
  }
  if(uPattern==2) return mix(base, uPal[1], cover(.62 - a - .14*smoothstep(.45,.85,uv.x)));
  if(uPattern>=3){
    float grow = uPattern==4 ? .32 : 0.; // a cow cat has fewer colours and larger patches
    float p = length(vec2((uv.x-.30)*3.6, (uv.y+.24)*2.3))-.50-grow;
    float q = length(vec2((uv.x-.68)*4.2, (uv.y-.36)*2.4))-.55-grow;
    base = mix(base, uPal[3], cover(p)); return mix(base, uPal[4], cover(q));
  }
  return base;
}
vec3 eyes(vec3 col, vec3 p){
  for(int i=0;i<2;i++){
    float side = i==0?-1.:1.;
    vec2 q = p.xy - vec2(side*EYE.x, EYE.y);
    float c=TILT.x, s=TILT.y*side; q = vec2(c*q.x + s*q.y, -s*q.x + c*q.y);
#ifdef DOG
    q -= uIris[i].xy*.35; // no white to look around in, so the whole eye moves
#endif
    vec4 lid = uLid[i];
    if(lid.w>.24){
      // Two half ovals that share a width: upper and lower lid.
      vec2 r = vec2(lid.x, max(.4,(q.y>0.?lid.y:lid.z)*lid.w));
      float k0 = length(q/r), d = k0*(k0-1.)/max(length(q/(r*r)),1e-3);
#ifdef DOG
      d = max(d, (q.y + .42*q.x*side - mix(12., .74*r.y, uWorry))*.92); // the lid slants down on the outside
#endif
      if(uEyeRim>.01) col = mix(col, uInk, uEyeRim*cover(d-1.15));
      vec3 eye = mix(uEye, vec3(1.,.97,.91), uGloss*smoothstep(2.,-8.,q.y)*.6);
      vec4 k = uIris[i];
      vec2 pq = (q-k.xy)/k.zw;
      eye = mix(eye, uPupil, cover((length(pq)-1.)*min(k.z,k.w)));
      if(uGloss>.01) eye = mix(eye, vec3(1.,.98,.94), cover(length(q-vec2(-3.2,3.6))-1.2));
#ifdef DOG
      bool lost = bright(col)<.25; // on black fur the eye would not show
      eye = mix(uPupil, vec3(1.,.98,.94), cover(length(q-mix(vec2(-.9,1.7), vec2(-side*.7,1.3), uWorry))-1.05)*smoothstep(2.5,3.3,r.y));
      if(lost) col = mix(col, uIrisRim, cover(d-1.25));
#endif
      col = mix(col, eye, cover(d));
#ifdef DOG
      if(uWorry>.01){ // a short brow, up in the middle
        vec2 b = vec2(q.x*side+.6, q.y-lid.y-2.6); float bx = clamp(b.x,-2.3,2.3);
        col = mix(col, line(col), .7*uWorry*cover(length(vec2(b.x-bx, (b.y+.6*bx)*.86))-.8));
      }
#endif
    } else {
      // Closed: one round-ended stroke. Exact distance to a shallow arc.
#ifdef DOG
      q *= 1.4;
#endif
      float x = clamp(q.x,-6.4,6.4), u = x/6.4;
      float y = uArc[i]*(2.7*u*u-1.5);
      float slope = uArc[i]*5.4*u/6.4;
      float d = length(vec2(q.x-x, (q.y-y)/sqrt(1.+slope*slope))) - 1.12;
#ifdef DOG
      col = mix(col, line(col), cover(d));
#else
      col = mix(col, uInk, cover(d));
#endif
    }
  }
#ifndef DOG
  vec2 n = p.xy - vec2(0.,-5.3);
  float tri = max(abs(n.x)*.80 + (-n.y)*.62 - 1.55, n.y-.95);
  col = mix(col, uNose, cover(tri-.35));
  if(uTongue>.01) col = mix(col, vec3(.91,.51,.55), uTongue*cover(length((n-vec2(0.,-4.6))/vec2(1.,1.35))-1.9));
  if(uTongue<-.02){
    // Yawn: the mouth opens downwards from under the nose, tongue at the bottom.
    float o = -uTongue; vec2 m = n-vec2(0.,-3.6-3.9*o);
    float hole = cover(length(m/vec2(3.3*(.6+.4*o),3.9*o+.2))*3.-3.);
    col = mix(col, mix(vec3(.36,.12,.15), vec3(.91,.51,.55), cover(length((m+vec2(0.,2.7*o))/vec2(1.15,1.))-2.2*o)), hole);
  }
#endif
  return col;
}
#ifdef FISH
// Palette: 0 body, 1 markings, 2 edge of a band, 3 fins, 4 their tips, 5 eye, 6 pupil, 7 dark dots, 8 head, 9 spines, 10 whiskers.
uniform vec4 uBand[3];  // middle, half its width, how far it bulges forward, width of its edge
uniform vec2 uBelly, uMask; // where the belly ends and the head begins, and how the line runs
uniform vec4 uDot[8];   // along and up as a part of the body, radius, 1 for a dark one
uniform vec2 uHalf, uGaze; uniform vec3 uMouth; uniform float uBack, uOpen, uTip, uPleat, uLazy;
uniform vec4 uFace; // closed eyes: 1 asleep, −1 laughing. Worry. How far the mouth is open. How much it smiles, below 0 it sulks
vec3 fishBody(vec3 p){
  vec3 c = mix(uPal[0], uPal[1], cover(p.y-uBelly.x-uBelly.y*p.z));
  c = mix(c, uPal[1], cover(uBack-p.y));
  c = mix(c, uPal[8], cover(uMask.x+uMask.y*p.y*p.y-p.z));
  for(int i=0;i<8;i++) if(uDot[i].z>0.){
    vec2 q = p.zy-uDot[i].xy*uHalf; float r = uDot[i].z*mix(uHalf.y, 20., .5);
    c = mix(c, uDot[i].w>.5 ? uPal[7] : uPal[1], cover(length(q)-r-.10*r*sin(3.*atan(q.y,q.x)+float(i)*2.)));
  }
  for(int i=0;i<3;i++) if(uBand[i].y>0.){
    float d = abs(p.z-uBand[i].x+uBand[i].z*p.y*p.y)-uBand[i].y;
    c = mix(c, uPal[2], cover(d-uBand[i].w)); c = mix(c, uPal[1], cover(d));
  }
  // The folds under a whale's chin.
  if(uPleat>0. && p.z>-.5*uHalf.x){
    float fold_ = abs(fract(atan(p.x,-p.y)/.30)-.5)*.30*length(p.xy);
    c = mix(c, c*vec3(.76,.80,.90), cover(fold_-.42)*cover(p.y-uBelly.x-uBelly.y*p.z+1.6)*smoothstep(-.42,-.2,p.z/uHalf.x)*uPleat);
  }
  if(p.z<=0.) return c;
  float smile = length(vec2(max(0.,abs(p.x)-uMouth.y), p.y-uMouth.x-uMouth.z*uFace.w*min(p.x*p.x,max(16.,uMouth.y*uMouth.y))))-mix(.85,.45,uPleat);
  c = mix(c, mix(c*vec3(.34,.27,.27), uPal[0]*.42, uPleat), cover(smile)*(1.-smoothstep(.1,.35,uFace.z)));
  if(uFace.z<.06) return c;
  vec2 o = (p.xy-vec2(0.,uMouth.x))/(vec2(4.6,5.)*uFace.z); float hole = (length(o)-1.)*4.*uFace.z;
  return mix(mix(c, c*vec3(.55,.45,.45), cover(hole-1.1)), vec3(.36,.12,.15), cover(hole));
}
vec3 fishFin(vec3 p){ return mix(uPal[3], uPal[4], cover(uTip-p.x)); }
// On the ball of the eye: x and y across it, z out of the head.
vec3 fishEye(vec3 p, float side){
  vec2 q = p.xy-uGaze;
  vec3 c = mix(uPal[5], uPal[6], cover(length(q/vec2(.94,1.06))-.56));
  float bow = (uFace.x<0. ? .62 : .34)*uFace.x*(1.-uOpen), lid = mix(-.05-.25*uFace.x, 1.3, uOpen) + bow*p.x*p.x;
  lid = min(lid, mix(1.4, .42-.10*p.x*side-.50*p.x*p.x, uFace.y*smoothstep(0.,.5,uOpen))); // heavy, and drooping at both ends. A slant looks angry from the side
  // Half asleep: a broad lid, lower at the back than at the nose.
  if(uLazy>0.) lid = min(lid, mix(1.4, .22-.20*p.x*side-.16*p.x*p.x, smoothstep(0.,.5,uOpen)));
  c = mix(c, uPal[8]*mix(.94,.88,uLazy), cover(lid-p.y));
  if(uOpen<.99 || uFace.y>.01 || uLazy>0.) c = mix(mix(c, uPal[8]*.94, cover(p.y-lid)*(1.-smoothstep(0.,.35,uOpen))), uPal[8]*.30, cover(abs(p.y-lid)-.09));
  return mix(c, uPal[8]*.78, cover(p.z-.24));
}
#endif
void main(){
  vec3 n = normalize(vNor), col;
  int m = vMat;
#ifdef FISH
  col = m==0 ? fishBody(vUv) : m==2 ? fishFin(vUv) : m==3 ? fishEye(vUv, vDetail) : uPal[m];
#else
  if(m==0) col = bodyCoat(vUv, uPal[0]);
#ifdef DOG
  if(m==0) col = dogBody(vUv, col);
  else if(m==1){ col = dogFace(vUv, faceCoat(vUv, uPal[0])); if(vUv.z>0.) col = mouth(eyes(col, vUv), vUv); }
  else if(m==2) col = dogEar(vUv, uPal[13], vDetail);
  else if(m==3){
    col = mix(uPal[0], uPal[4], cover(spots(vUv*vec3(3.,1.3,1.3))));
    if(uTrim.x>0.) col = mix(col, uPal[1], cover(vUv.x-(vDetail<0. ? .8 : 1.)*uTrim.x));
  }
  else if(m==4){ col = uPal[4]; if(uTrim.y>0.) col = mix(col, uPal[1], cover(1.-uTrim.y-vUv.x)); }
#endif
  else if(m==1){ col = faceCoat(vUv, uPal[0]); if(vUv.z>0.) col = eyes(col, vUv); }
  else if(m==2){ // ears, inner surface slightly warmer
    vec3 side = uPattern>=3 ? (vUv.x<0.?uPal[3]:uPal[4]) : uPal[0];
    float in_ = cover(max(abs(vUv.y)-.60*(1.-vUv.z*.9), vUv.z-.80));
    col = mix(side, uPal[6], in_*step(.0,vDetail)*.9);
  }
  else if(m==3){ // legs; detail 1 marks the paw
    col = uPal[0];
    if(uPattern==1) col = mix(col, uPal[2], cover(abs(fract(vUv.x*2.6)-.5)-.13)*step(vUv.x,.86));
    if(uPattern==2) col = mix(col, uPal[1], cover(vUv.x-.46));
  }
  else if(m==4){ // tail
    col = uPal[0];
    if(uPattern==1) col = mix(col, uPal[2], cover(abs(fract(vUv.x*6.)-.5)-.17));
    if(uPattern==4) col = uPal[4];
  }
  else { col = uPal[m]; if(m==7 && vDetail>.5) col = mix(col, vec3(.737,.894,.831), cover(abs(abs(vUv.x-.76)-.13)-.045)); }
#endif
${light}#ifdef DOG
  if(m==12 && uTongue>1.99) col = lick(col, vUv.xy);
  if(m==12) far -= 5.; // the nose sits on the face without a contour, like the cat's
#endif
${output}}`

const postVs = `#version 300 es
layout(location=0) in vec2 aPos; out vec2 vUv; void main(){ vUv=aPos*.5+.5; gl_Position=vec4(aPos,0.,1.); }`
const postFs = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 oColor;
uniform sampler2D uColor, uData; uniform vec2 uTexel; uniform float uRim, uLineWidth, uSs;
uniform vec3 uRimA, uRimB, uRimC, uLine; uniform vec2 uRimX;
float depth(vec2 p){ vec4 d = texture(uData,p); return d.a<.5 ? -999. : (d.r*255.+d.g)/255.*240.-120.; }
void main(){
  vec3 sum = vec3(0.); float a = 0., line = 0.;
  int n = int(uSs);
  for(int j=0;j<n;j++) for(int i=0;i<n;i++){
    vec2 p = vUv + (vec2(i,j) - .5*(uSs-1.))*uTexel;
    vec4 c = texture(uColor,p);
    sum += c.rgb*c.a; a += c.a;
    if(c.a>.5){
      // Draw the contour on the farther surface, next to whatever covers it.
      float here = depth(p), step_ = 0.; vec2 w = uTexel*uLineWidth;
      step_ = max(step_, depth(p+vec2(w.x,0.))-here); step_ = max(step_, depth(p-vec2(w.x,0.))-here);
      step_ = max(step_, depth(p+vec2(0.,w.y))-here); step_ = max(step_, depth(p-vec2(0.,w.y))-here);
      line += smoothstep(5.5,10.5,step_);
    }
  }
  float inv = 1./(uSs*uSs); a *= inv; line *= inv; sum *= inv;
  sum = mix(sum, uLine*a, line*.85);
  // Dilate per subsample, so the outer edge is as smooth as the fur's.
  float grown = a;
  if(a<.999){
    grown = 0.;
    for(int j=0;j<n;j++) for(int i=0;i<n;i++){
      vec2 p = vUv + (vec2(i,j) - .5*(uSs-1.))*uTexel;
      float hit = texture(uColor,p).a; vec2 o = vec2(uRim,0.);
      for(int k=0;k<20 && hit<.99;k++){
        hit = max(hit, max(texture(uColor,p+o*uTexel).a, texture(uColor,p+o*.5*uTexel).a));
        o = mat2(.95105652,.30901699,-.30901699,.95105652)*o; // a twentieth of a turn
      }
      grown += hit;
    }
    grown = max(a, grown*inv);
  }
  float g = clamp((vUv.x-uRimX.x)/(uRimX.y-uRimX.x),0.,1.);
  vec3 rim = g<.46 ? mix(uRimA,uRimB,g/.46) : mix(uRimB,uRimC,(g-.46)/.54);
  float r = grown*(1.-a);
  oColor = vec4(sum + rim*r, a + r);
}`

const fxVs = `#version 300 es
layout(location=0) in vec2 aPos; uniform vec4 uView, uSeg; uniform float uR; out vec2 vP;
void main(){ vec2 lo=min(uSeg.xy,uSeg.zw)-uR-1.5, hi=max(uSeg.xy,uSeg.zw)+uR+1.5; vP=mix(lo,hi,aPos*.5+.5);
  gl_Position=vec4(vP*uView.xy+uView.zw,0.,1.); }`
const fxFs = `#version 300 es
precision highp float; in vec2 vP; out vec4 oColor; uniform vec4 uSeg, uTint; uniform float uR, uSoft;
void main(){ vec2 a=vP-uSeg.xy, b=uSeg.zw-uSeg.xy; if(uSoft>0.) a.y*=uSoft; float h=clamp(dot(a,b)/max(dot(b,b),1e-4),0.,1.);
  float d=length(a-b*h)-uR; float c=uSoft>0.?pow(smoothstep(0.,-uR,d),1.2):clamp(.5-d/max(fwidth(d),1e-4),0.,1.);
  c*=uTint.a; oColor=vec4(uTint.rgb*c,c); }`

/** `shader` paints the animal, the other passes are the same for all of them. */
export function createRenderer(canvas: HTMLCanvasElement, shader: string) {
  const gl = canvas.getContext('webgl2', { antialias: false, depth: false, powerPreference: 'low-power' })
  if (!gl) return null
  const program = (vs: string, fs: string) => {
    const p = gl.createProgram()
    const shaders = ([[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const).map(([type, source]) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, source); gl.compileShader(s); gl.attachShader(p, s)
      return s
    })
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error('cat3d shader: ' + [gl.getProgramInfoLog(p), ...shaders.map(s => gl.getShaderInfoLog(s))].join('\n'))
    shaders.forEach(s => gl.deleteShader(s))
    // One setter per uniform, chosen by its type in the shader.
    const set: Record<string, (value: Iterable<number>) => void> = {}
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name, type } = gl.getActiveUniform(p, i)!, at = gl.getUniformLocation(p, name)
      const kind = ({ [gl.FLOAT]: '1fv', [gl.FLOAT_VEC2]: '2fv', [gl.FLOAT_VEC3]: '3fv', [gl.FLOAT_VEC4]: '4fv' } as const)[type] ?? '1iv'
      set[name.replace('[0]', '')] = value => gl[`uniform${kind}`](at, value as number[])
    }
    // A face has more to say than some shaders ask for.
    return (...groups: Uniforms[]) => {
      gl.useProgram(p)
      for (const group of groups) for (const name in group) { const v = group[name]; set[name]?.(typeof v === 'number' ? [v] : v as number[]) }
    }
  }
  const scene = program(sceneVs, shader), post = program(postVs, postFs), fx = program(fxVs, fxFs)

  const sceneVao = gl.createVertexArray(), vbo = gl.createBuffer()
  gl.bindVertexArray(sceneVao)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
  gl.bufferData(gl.ARRAY_BUFFER, MAX_VERTS * STRIDE * 4, gl.DYNAMIC_DRAW)
  for (const [at, size, offset] of [[0,3,0], [1,3,3], [2,3,6], [3,2,9]]) {
    gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, STRIDE * 4, offset * 4)
  }
  const quadVao = gl.createVertexArray()
  gl.bindVertexArray(quadVao)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  const fbo = gl.createFramebuffer(), depth = gl.createRenderbuffer()
  // The colour stays on texture unit 0 and the packed depth on unit 1.
  const layers = [gl.LINEAR, gl.NEAREST].map((filter, i) => {
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, texture)
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_2D, name, value)
    return texture
  })
  post({ uColor: 0, uData: 1 })
  gl.clearColor(0, 0, 0, 0)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

  let width = 0, height = 0, ss = 0, bound: Uint16Array | null = null, worn: Look | null = null
  const resize = (w: number, h: number, samples: number) => {
    if (w === width && h === height && samples === ss) return
    width = canvas.width = w; height = canvas.height = h; ss = samples
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
    layers.forEach((texture, i) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w * ss, h * ss, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, texture, 0)
    })
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth)
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w * ss, h * ss)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
  }
  /** The part of the page the mesh covers and `margin` around it, in device pixels from the lower left. */
  const covered = (mesh: Float32Array, end: number, unit: number, ox: number, oy: number, margin: number) => {
    let left = Infinity, right = -Infinity, low = Infinity, high = -Infinity
    for (let i = 0; i < end; i += STRIDE) {
      const x = mesh[i], y = mesh[i + 1] * TILT_Y - mesh[i + 2] * TILT_Z
      if (x < left) left = x
      if (x > right) right = x
      if (y < low) low = y
      if (y > high) high = y
    }
    const x = Math.floor(ox + left * unit - margin), y = Math.floor(oy + low * unit - margin)
    return [x, y, Math.ceil(ox + right * unit + margin) - x, Math.ceil(oy + high * unit + margin) - y] as const
  }
  return {
    /** w, h: page in device pixels. unit: device pixels per cat unit. ox, oy: ledge origin in device pixels from the lower left. */
    draw(mesh: Float32Array, verts: number, indices: Uint16Array, look: Look, face: Face, w: number, h: number, dpr: number, unit: number, ox: number, oy: number, under: Fx[], over: Fx[]) {
      resize(w, h, dpr < 1.5 ? 3 : 2)
      const view = { uView: [2 * unit / w, 2 * unit / h, 2 * ox / w - 1, 2 * oy / h - 1] }
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo)
      gl.viewport(0, 0, w * ss, h * ss)
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.bindVertexArray(sceneVao)
      if (indices !== bound) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, bound = indices, gl.STATIC_DRAW)
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh, 0, verts * STRIDE)
      if (look !== worn) { worn = look; scene(look.coat); post(look.edge) }
      scene(view, face)
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0)

      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, w, h)
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.bindVertexArray(quadVao)
      const strokes = (list: Fx[]) => { fx(view); for (const stroke of list) { fx(stroke); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) } }
      strokes(under)
      const rim = Math.max(1.55 * unit, 1.05)
      post({ uTexel: [1 / (w * ss), 1 / (h * ss)], uSs: ss, uRim: rim * ss, uLineWidth: 1.15 * unit * ss, uRimX: [(ox - 29 * unit) / w, (ox + 39 * unit) / w] })
      // The outline costs far more than the pet. Most of the page is empty and needs none.
      gl.enable(gl.SCISSOR_TEST); gl.scissor(...covered(mesh, verts * STRIDE, unit, ox, oy, rim + 2))
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      gl.disable(gl.SCISSOR_TEST)
      strokes(over)
    },
    dispose() { gl.getExtension('WEBGL_lose_context')?.loseContext() },
  }
}
export type Renderer = NonNullable<ReturnType<typeof createRenderer>>
