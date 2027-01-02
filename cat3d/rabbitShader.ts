// The rabbit's surface: fur with its markings, the face, and the inside of the ears. Light and depth are the cat's, see gl.ts.
import { head, light, output } from './gl.ts'

export const rabbitFs = `${head}
// 0 fur, 1 muzzle and belly, 2 inside of the ears, 3 feet, 4 tail, 5-11 collars, 12 pads, 13 tips of the ears.
uniform vec3 uPal[14];
uniform vec3 uEye, uSet, uLine, uNose, uBlush; // eye, the line around it, mouth and closed eyes, nose, cheeks
uniform vec4 uMark; // how far each marking reaches, 0 for none: blaze, muzzle, belly, collar of a Dutch coat
uniform vec3 uTrim; // front feet, hind feet, tips of the ears
uniform float uLining; // how narrow the inside of an ear is, 0 for none
uniform vec4 uLid[2]; uniform vec4 uIris[2]; uniform float uArc[2]; uniform float uTongue, uWorry;
const vec2 EYE = vec2(10.6, .4); const float NOSE = -4.9;
const vec3 INSIDE = vec3(.36,.12,.15), TONGUE = vec3(.95,.50,.55);
vec3 face(vec3 p){
  // No way out before the end: the soft edges compare a point with its neighbours.
  vec3 col = uPal[0];
  float x = abs(p.x), front = step(0.,p.z), sniff = min(1.,abs(uTongue)*20.); // the nose goes long before the mouth opens
  // Three lobes, as a hare has them: two round upper lips side by side and a small lower one in the notch beneath.
  float upper = length(vec2(x-3.9, p.y+9.-.7*sniff))-4.7-.25*sniff, chin = max(0.,uTongue)*1.6, lower = length(vec2(x, (p.y+13.+chin)*1.1))-3.1;
  if(uMark.x>0.) col = mix(col, uPal[1], front*cover(x-uMark.x*mix(1.25, .42, smoothstep(-6.,18.,p.y))-2.*smoothstep(-2.,-8.,p.y)));
  col *= mix(vec3(1), col*col, .3*front*(1.-smoothstep(-.6,2.,min(upper, lower)))); // they stand out of a face of their own colour
  col = mix(col, mix(uPal[1], uBlush, .55), front*cover(lower));
  col = mix(col, uPal[1], front*cover(upper));
  col = mix(col, uBlush, .5*(1.-smoothstep(.45,1.,length((vec2(x,p.y)-vec2(14.2,-7.))/vec2(3.6,2.5)))));
  vec2 n = p.xy-vec2(0.,NOSE+1.1*sniff);
  // A small round nose and the cleft below it, down to the lower lip.
  float nose = (length(n/vec2(2.1+.35*sniff,1.45))-1.)*1.5;
  float cleft = length(vec2(n.x, p.y-clamp(p.y,-11.4,-6.6+sniff)))-.4;
  float open_ = smoothstep(.05,.3,abs(uTongue));
  if(open_>0.){
    float o = min(1.,abs(uTongue)); vec2 m = vec2(p.x, p.y+12.2+1.1*o);
    float hole = (length(m/vec2(1.9+.7*o, 1.9*o+.3))-1.)*2.;
    col = mix(col, mix(INSIDE, TONGUE, cover(length((m+vec2(0.,1.5*o))/vec2(1.2,1.))-1.4*o)), open_*cover(max(hole, -upper)));
  }
  col = mix(col, uLine, .8*cover(cleft));
  return mix(uPal[0], mix(col, uNose, cover(nose)), front);
}
vec3 eyes(vec3 col, vec3 p){
  for(int i=0;i<2;i++){
    float side = i==0?-1.:1.;
    vec2 q = p.xy-vec2(side*EYE.x, EYE.y)-uIris[i].xy*.5;
    vec4 lid = uLid[i];
    if(lid.w>.24){
      vec2 r = vec2(lid.x, max(.3,(q.y>0.?lid.y:lid.z)*lid.w));
      float k0 = length(q/r), d = k0*(k0-1.)/max(length(q/(r*r)),1e-3);
      d = max(d, (q.y + .42*q.x*side - mix(12., .62*r.y, uWorry))*.92);
      // The light in it goes as the lid comes down.
      vec3 eye = mix(uEye, vec3(1.,.98,.94), cover(length(q-mix(vec2(-.75,1.35), vec2(-side*.6,1.), uWorry))-.9)*smoothstep(1.6,1.9,r.y));
      col = mix(mix(col, uSet, cover(d-.7)), eye, cover(d));
      if(d<-.2 && p.z>0.) painted = true;
    } else {
      float x = clamp(q.x,-4.6,4.6), u = x/4.6, y = uArc[i]*(2.3*u*u-1.3), slope = uArc[i]*4.6*u/4.6;
      col = mix(col, uLine, cover(length(vec2(q.x-x, (q.y-y)/sqrt(1.+slope*slope)))-1.));
    }
  }
  return col;
}
vec3 body(vec3 tube){
  float a = abs(atan(tube.y,tube.z)/3.14159); // 0 along the back, 1 under the belly
  vec3 col = uPal[0];
  if(uMark.w>0.) col = mix(col, uPal[1], cover(uMark.w-tube.x));
  if(uMark.z>0.) col = mix(col, uPal[1], cover(1.-uMark.z-a-.16*smoothstep(.45,.75,tube.x)));
  return col;
}
void main(){
  vec3 n = normalize(vNor), col;
  int m = vMat;
  if(m==0) col = body(vUv);
  else if(m==1){ col = face(vUv); col = mix(col, eyes(col, vUv), step(0.,vUv.z)); }
  else if(m==2){
    col = mix(uPal[0], uPal[13], uTrim.z>0. ? cover(1.-uTrim.z-vUv.z) : 0.);
    // The lining is the ear itself once more, a little smaller.
    col = mix(col, uPal[2], .8*step(.01,uLining)*step(0.,vDetail)*cover(length(vec2(vUv.y*uLining, max(0.,vUv.z-.55)*2.5))-.98));
  }
  else if(m==3){
    // A foot has one and the same place along its leg all over. It is white as a whole, and the leg only as far as asked.
    bool foot = vUv.x<.5 && fwidth(vUv.x)<1e-6, hind = vDetail<0. || vDetail>.5 && vUv.x>.15;
    float trim = hind ? uTrim.y : uTrim.x;
    col = mix(uPal[0], uPal[3], foot ? step(.01,trim) : cover(vUv.x-trim));
  }
  else if(m==4) col = uPal[4];
  else { col = uPal[m]; if(m==7 && vDetail>.5) col = mix(col, vec3(.98,.90,.77), cover(abs(abs(vUv.x-.76)-.13)-.045)); }
${light}${output}}`
