// The owl's surface: face, eyes, and feathers drawn as a few large shapes. Light and depth are the cat's.
import { head, light, output } from './gl.ts'

export const owlFs = `${head}
// 0 feathers, 1 face and belly, 2 markings, 3 long feathers of the wing, 4 tail, 5-11 collars, 12 mouth, 13 beak and feet.
uniform vec3 uPal[7];
uniform int uPattern; // 0 plain, 1 drops, 2 bars, 3 flecks
// uBrow: 0 short ears, 1 long brows, 2 neither.
uniform float uRound, uBrow, uTongue, uWorry, uSeam;
uniform vec3 uEyeAt, uEye, uPupil;
uniform vec4 uLid[2]; uniform vec4 uIris[2]; uniform float uArc[2];
vec3 ink(vec3 c){ return c*vec3(.34,.28,.29); }
// The face: a disc around each eye, grown together, with a notch between them. Or a single large one around it all.
float disc(vec2 p){
  if(uRound>.5){
    // Flatter below, to close above the chin.
    vec2 q = p-vec2(0.,1.), half_ = vec2(22., q.y>0. ? 14.6 : 10.6); float k = length(q/half_);
    return k*(k-1.)/max(length(q/(half_*half_)), 1e-4);
  }
  return length(vec2(abs(p.x)-uEyeAt.x*.98, p.y-uEyeAt.y+.6))-12.3;
}
vec3 eyes(vec3 col, vec2 p){
  for(int i=0;i<2;i++){
    float side = i==0?-1.:1., R = uEyeAt.z;
    vec2 q = p-vec2(side*uEyeAt.x, uEyeAt.y); vec4 lid = uLid[i], k = uIris[i];
    float rim = length(q)-R, u = q.x/R;
    if(rim>2.) continue;
    vec3 line = ink(mix(uPal[0], uPal[2], .5));
    if(lid.w>.24){
      // The upper lid falls towards the outside when it is sad.
      float top = mix(-1., lid.y, lid.w) - 2.6*u*u - 3.2*uWorry*u*side, low = mix(-1., -lid.z, lid.w) + 1.2*u*u, shut = max(q.y-top, low-q.y);
      vec2 at = k.xy*.8; at *= min(1., (R-.9-k.z)/max(length(at),.01));
      vec3 ball = mix(uEye, uPupil, cover(length(q-at)-k.z));
      vec3 eye = mix(mix(uPal[1], uPal[0], .38), ball, cover(shut));
      eye = mix(eye, line, cover(abs(shut)-.55));
      col = mix(mix(col, line, cover(rim-.95)), eye, cover(rim));
      if(rim<0.) painted = true;
    } else {
      // Shut: one soft stroke.
      float x = clamp(q.x,-6.2,6.2), v = x/6.2, y = uArc[i]*(3.1*v*v-1.7), slope = uArc[i]*v;
      col = mix(col, line, cover(length(vec2(q.x-x, (q.y-y)/sqrt(1.+slope*slope)))-1.15));
    }
  }
  return col;
}
vec3 face(vec3 p){
  vec3 col = uPal[0];
  if(p.z<=0.) return col;
  float d = disc(p.xy);
  // The single disc ends under a long brow.
  if(uRound>.5 && abs(uBrow-1.)<.5) d = max(d, (p.y-12.6-.24*abs(p.x))*4.);
  // Its dark edge, and the brow. Seen from the front both grow narrow where the head turns away, so that they are as wide as
  // elsewhere on the head itself, and run out before its side.
  float away = smoothstep(.12, .8, p.z/18.6);
  col = mix(col, uPal[2], cover(d-mix(1.5,1.9,uRound)*mix(.45,1.,away)-(1.-uRound)*(1.-step(.5,abs(uBrow)))*2.6*away*smoothstep(1.,13.,p.y)*smoothstep(1.,12.,abs(p.x)))*mix(.75,.9,uRound)*smoothstep(.0,.16,p.z/18.6));
  col = mix(col, uPal[1], cover(d));
  // Warmer around the eyes.
  col = mix(col, mix(uPal[1], uPal[0], .34), (1.-uRound)*cover(length(vec2(abs(p.x)-uEyeAt.x, p.y-uEyeAt.y))-uEyeAt.z-2.1)*step(d,0.));
  // The beak opens downwards: a hoot, or a yawn.
  float o = abs(uTongue);
  if(o>.02) col = mix(col, uPal[6], cover((length((p.xy-vec2(0.,-9.4-1.5*o))/vec2(3.,3.9*o+.1))-1.)*2.4));
  return eyes(col, p.xy);
}
// x is the way from the hips in cat units, up to the neck or, below 0, down over the round. The angle is 0 on the back and 1 down the front.
vec3 body(vec3 tube){
  float a = atan(tube.y,tube.z)/3.14159, f = 1.-abs(a), up = tube.x; // f: 0 at the middle of the belly
  float wide = .37*sqrt(max(0.,1.-pow(max(0.,up)/42.,2.))), bib = f-wide;
  // Feathers as light as the belly are a little darker where they lie over it.
  vec3 col = mix(mix(uPal[0], uPal[2], uSeam*exp(-max(0.,bib)*12.)), uPal[1], cover(bib));
  if(uPattern==0) return col;
  // Across the belly and up it, in rows, each between those of the next, and none that the edge would cut nor, while it sits,
  // the chin: few large drops, bows, or many small dots. Across, up, the middle of the row below the chin, and half the size of one.
  vec4 by = uPattern==1 ? vec4(14.6,8.8,3.9,3.4) : uPattern==2 ? vec4(11.6,7.3,6.2,2.6) : vec4(7.6,5.2,6.8,1.2);
  float round = 1./28., x = f*(a<0.?-1.:1.)*84.*cos(min(0.,up)*round), row = (up-by.z)/by.y+.5, n = floor(row), half_ = .5*mod(n,2.), i = floor(x/by.x+half_), at = by.z+n*by.y;
  vec2 q = vec2(x-(i+.5-half_)*by.x, up-at);
  float mark = uPattern==1 ? length(vec2(q.x, max(0.,q.y-.4)*.45 + min(0.,q.y-.4)))-2.7+.34*q.y // a drop
    : uPattern==2 ? length(vec2(max(0.,abs(q.x)-2.1), q.y+.1*q.x*q.x))-.85                      // a short bow
    : length(q)-1.1;                                                                           // a dot
  float fits = step(abs(i+.5-half_)*by.x+by.w, wide*84.*cos(min(0.,at)*round))*step(-11.,at), soft = max(max(fwidth(x), fwidth(up)), 1e-4);
  // Where the belly turns away they would only be slivers.
  return mix(col, uPal[2], clamp(.5-mark/soft, 0., 1.)*fits*.8*smoothstep(.2, .5, normalize(vNor).z));
}
void main(){
  vec3 n = normalize(vNor), col;
  int m = vMat;
  if(m==0) col = body(vUv);
  else if(m==1) col = face(vUv);
  else if(m==2) col = abs(uBrow-1.)<.5
    // A long brow is a little darker than the head, more so along its lower side, where it lies on the face.
    ? mix(uPal[0], uPal[2], .26+.5*smoothstep(.45, 1., vUv.x*vUv.y)+.2*smoothstep(.6, 1., -vUv.x*vUv.y))
    : mix(uPal[0], uPal[2], cover(.58-vUv.z)*.85); // short ears end in the colour of the markings
  else if(m==3){
    if(vDetail>3.5) col = mix(uPal[1], uPal[0], .07);
    else if(vDetail>.5) col = mix(uPal[3], uPal[2], cover(.66-vUv.x)*.8);
    else col = uPal[0];
  }
  else if(m==4) col = mix(uPal[4], uPal[2], cover(.62-vUv.x)*.7);
  else col = uPal[5];
${light}${output}}`
