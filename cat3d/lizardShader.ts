// The lizard's surface: skin, belly, markings, eyes and mouth. Ported from Loopyla's Little Lizard
// (kirozeng/cindy-pet#1). Its light and the depth it writes are the cat's, so the three sit together.
import { head, light, output } from './gl.ts'

export const lizardFs = `${head}
// 0 skin, 1 belly, 2 markings, 3 spike, 4 eyelids, 5-11 collars, 12 mouth, 13 tongue.
uniform vec3 uPal[14];
uniform int uPattern; // 0 plain, 1 spots, 2 bands, 3 leopard
// Where the eyes sit, their size and that of the opening, the tip of the snout, how much the chin takes the belly colour,
// and how much bigger the head is than the numbers below are written for.
uniform vec3 uEyeAt; uniform float uBall, uEyeR, uSnout, uChin, uBig, uCasque;
uniform vec3 uEye, uPupil; uniform float uTongue, uWorry, uFacing;
uniform vec3 uTone; // darker, grey, brighter
// The skin and its markings, after the mood has had its say.
vec3 SKIN, MARK;
vec3 tone(vec3 c){
  c = mix(c, c*vec3(.62,.66,.7), uTone.x);
  c = mix(c, vec3(dot(c, vec3(.3,.59,.11))*.85+.08), uTone.y*.85);
  return mix(c, min(vec3(1.), c*1.16+vec3(.09,.08,.03)), uTone.z*.9);
}
uniform vec4 uLid[2]; uniform vec4 uIris[2]; uniform float uArc[2];
const float CORNER = .98;
vec3 ink(vec3 c){ return c*vec3(.30,.27,.30); }
// Cells with one blob each: the scaly spots of the body.
float blobs(vec3 q, float r){
  float d = 9.;
  for(int i=0;i<8;i++){
    vec3 c = floor(q-.5) + vec3(i&1, (i>>1)&1, i>>2);
    vec3 h = fract(sin(vec3(dot(c,vec3(12.9,78.2,37.7)), dot(c,vec3(39.3,11.1,83.1)), dot(c,vec3(73.1,52.2,9.1))))*4375.5);
    d = min(d, length(q-c-.28-.44*h) - r*(.55+.6*h.x));
  }
  return d;
}
// Of a leopard gecko: a dark ring, and inside it a shade between the two.
vec3 rosette(vec3 col, float d, float ring){ return mix(mix(col, mix(SKIN, MARK, .42), cover(d)), MARK, cover(abs(d+ring*.5)-ring*.5)); }
// A small mouth at the front of the snout, turned up at its corners. Everything below it is the chin.
// a: how far round from the front, about an axis a little behind the eyes.
float around(vec3 p){ return abs(atan(p.x, p.z+2.)); }
// Low at the front and curving up all the way to the corners: a smile, not a slot.
float lipAt(vec3 p){ float a = min(around(p)/CORNER, 1.); return (-6.5 + 1.7*a*a + .9*smoothstep(.7, 1., a))*uBig; }
vec3 face(vec3 p){
  float x = abs(p.x), a = around(p), lip = lipAt(p);
  vec3 col = SKIN;
  if(uPattern==1 || uPattern==3){
    // Scattered on top and behind the eyes, never on the snout.
    float size = uPattern==3 ? 7.4 : 10.5, d = blobs(p/size, uPattern==3 ? .40 : .36)*size + 5.*smoothstep(uSnout-14., uSnout-5., p.z);
    col = uPattern==3 ? rosette(col, d, 1.9) : mix(col, MARK, cover(d));
  } else if(uPattern==2)
    col = mix(col, MARK, cover(abs(fract(p.z/9.+.6)-.5)*9.-2.1)*step(p.z,-1.));
  // A chameleon's helmet: a paler glow that runs up between its ridges to the peak.
  float up = clamp((p.y/uBig-8.5)/13., 0., 1.);
  col = mix(col, mix(SKIN, uPal[3], .34), step(1., uCasque)*(1.-smoothstep(-2.2, 1.6, x/uBig-mix(5.6, .6, up)))*smoothstep(7.5, 13., p.y/uBig)*(1.-smoothstep(2., 7., p.z/uBig)));
  // The chin, from the mouth down. Behind the corners it carries on level.
  float chin = a<CORNER ? lip+.2 : mix(lip+.2, -6.4*uBig, smoothstep(CORNER, CORNER+.5, a));
  col = mix(col, uPal[1], uChin*cover(p.y-chin));
  // Rosy cheeks, just behind the corners of the mouth.
  col = mix(col, mix(SKIN, vec3(1.,.5,.5), .62), .8*(1.-smoothstep(.72, 1., length(vec2((a-1.18)*11., p.y+3.7*uBig)/vec2(2.7, 1.9)))));
  col = mix(col, ink(SKIN), .95*cover(max(abs(p.y-lip)-.6, a-CORNER)));
  // Nostrils: two dots on top of the snout.
  return mix(col, ink(SKIN), .8*cover(length(vec2(x-2.7, p.z-uSnout+2.6))-.62)*step(lip+4., p.y));
}
vec3 mouth(vec3 col, vec3 p){
  bool yawn = uTongue<-.02;
  if(!yawn && uTongue<.02) return col;
  float o = min(1., abs(uTongue)), a = around(p), lip = lipAt(p);
  float shape = sqrt(max(0., 1.-pow(a/CORNER, 2.)));
  float low = lip - (yawn ? 6.2 : 3.6)*o*shape, hole = max(max(p.y-lip, low-p.y), a-CORNER);
  col = mix(col, ink(SKIN), .95*cover(hole-.75));
  col = mix(col, uPal[12], cover(hole));
  float t = length(vec2(a*13., p.y-low-1.4*o))-3.4*o;
  return mix(col, uPal[13], cover(max(t, hole)));
}
// Each eye is a whole ball, mostly under skin. The opening looks out and a little up, and slides round towards the
// viewer when the head turns. Lids and pupils are worked out for an opening of radius 10.3.
vec3 eyes(vec3 col, vec3 p){
  vec3 line = ink(SKIN);
  for(int i=0;i<2;i++){
    float side = i==0?-1.:1.;
    vec3 b = p - vec3(side*uEyeAt.x, uEyeAt.yz);
    if(abs(length(b)-uBall)>.8) continue;
    float ang = clamp(side*.2 - uFacing, -1.25, 1.25);
    vec3 d = vec3(sin(ang), 0., cos(ang)), r = vec3(cos(ang), 0., -sin(ang));
    float ahead = dot(b, d);
    if(ahead < 0.) continue;
    float S = 10.3/uEyeR;
    vec2 q = vec2(dot(b, r), b.y*.97 - ahead*.24)*S;
    vec4 lid = uLid[i], k = uIris[i];
    float rim = length(q)-10.3, u = q.x/10.3;
    if(rim>3.*S) continue;
    vec3 eye = uPal[4];
    if(lid.w>.24){
      float top = mix(-1.5, lid.y, lid.w) - 4.*u*u - mix(.07,.36,uWorry)*q.x*side, low = mix(-1.5, -lid.z, lid.w) + 1.5*u*u;
      float shut = max(q.y-top, low-q.y);
      vec2 at = k.xy*1.55; at *= min(1., (10.3-.6-min(k.z,k.w))/max(length(at),.01));
      vec2 rr = k.zw, pq = (q-at)/rr;
      vec3 ball = mix(uEye, uPupil, cover((length(pq)-1.)*min(rr.x,rr.y)));
      eye = mix(eye, ball, cover(shut));
      eye = mix(eye, line, cover(abs(shut)-.72*S));
    } else {
      float y = uArc[i]*(5.2*u*u-2.6)-1., slope = uArc[i]*10.4*u/10.3;
      eye = mix(eye, line, cover(abs(q.y-y)/sqrt(1.+slope*slope)-.9*S));
    }
    col = mix(col, line, cover(rim-1.05*S));
    col = mix(col, eye, cover(rim));
    if(rim<0.) painted = true;
  }
  return col;
}
// Along a tube: x runs from its start to its end, the angle is 0 on the back and 1 under the belly.
vec3 scales(vec3 tube, float len, float around, float belly, float grow){
  float a = abs(atan(tube.y,tube.z)/3.14159);
  // A shade deeper along the spine.
  vec3 col = belly>0. ? mix(SKIN, SKIN*vec3(.72,.74,.78), .55*(1.-smoothstep(.16,.2,a))) : SKIN;
  if(uPattern==1) col = mix(col, MARK, cover(blobs(vec3(tube.x*len, tube.yz*around)*.82+vec3(1.3,2.7,.4), .42) + grow));
  if(uPattern==3) col = rosette(col, blobs(vec3(tube.x*len, tube.yz*around)*1.25+vec3(1.3,2.7,.4), .42) + grow, .2);
  if(uPattern==2) col = mix(col, MARK, cover(abs(fract(tube.x*len*.5+.2)-.5)-.2*(1.-smoothstep(.4,.7,a))));
  if(belly<=0.) return col;
  // Broad scales across the belly, a shade darker where they meet.
  float seam = abs(fract(tube.x*len*1.7)-.5);
  return mix(col, uPal[1]*mix(1., .9, cover(seam-.06)), cover(1.-belly-a));
}
void main(){
  SKIN = tone(uPal[0]); MARK = tone(uPal[2]);
  vec3 n = normalize(vNor), col;
  int m = vMat;
  if(m==0) col = scales(vUv, 4.4, 1.2, .46, 0.);
  else if(m==1){ col = face(vUv); col = eyes(vUv.z>0. ? mouth(col, vUv) : col, vUv); }
  else if(m==2) col = uPal[3];
  else if(m==3) col = vDetail>.5 ? SKIN : scales(vUv, 2.7, 1., 0., 0.); // legs, detail 1 marks hands and toes
  else if(m==4) col = scales(vUv, 12., 1.05, .36*(1.-smoothstep(.30,.52,vUv.x)), .3*smoothstep(.45,.75,vUv.x)); // plain where it coils
  else { col = uPal[m]; if(m==7 && vDetail>.5) col = mix(col, vec3(.98,.90,.77), cover(abs(abs(vUv.x-.76)-.13)-.045)); }
${light}${output}}`
