// The sheep's surface: wool, a smooth face, hooves. Light and depth are the cat's, see gl.ts.
import { head, light, output } from './gl.ts'

export const sheepFs = `${head}
// 0 wool, 1 face, 2 inside of the ears, 3 legs, 4 hooves, 5-11 collars, 12 unused, 13 wool on the head, 14 horns.
uniform vec3 uPal[15];
uniform vec3 uEye, uPupil, uSet, uLine, uBlush; // open eye, its pupil, the line around it, closed eyes and mouth, cheeks and nose
uniform vec4 uMark; // out and height of the eyes, height of the nose, out to the cheeks
uniform vec4 uLid[2]; uniform vec4 uIris[2]; uniform float uArc[2]; uniform float uTongue, uWorry, uWide; // uWide: size of the eyes
const vec3 INSIDE = vec3(.36,.12,.15), TONGUE = vec3(.95,.50,.55);
vec3 face(vec3 p){
  vec3 col = uPal[1];
  float x = abs(p.x);
  col = mix(col, uBlush, .55*(1.-smoothstep(.5,1.,length((vec2(x,p.y)-vec2(uMark.w,uMark.z+.2))/vec2(3.3,2.3)))));
  // A small soft nose, and a mouth like a w laid flat under it.
  vec2 n = p.xy-vec2(0.,uMark.z);
  float nose = length(vec2(n.x/max(.6, 1.+.22*n.y), n.y*1.25)) - 1.75; // rounder than a cat's
  float smile = abs(length(vec2(x-1.55, n.y+2.6))-1.55)-.4; smile = max(smile, n.y+2.6);
  float shut = 1.-smoothstep(.05,.3,abs(uTongue));
  col = mix(col, uLine, .85*shut*cover(min(smile, length(vec2(n.x, n.y-clamp(n.y,-2.7,-1.)))-.42)));
  if(shut<1.){
    float o = min(1.,abs(uTongue)); vec2 m = n-vec2(0.,-3.2-2.5*o);
    float hole = (length(m/vec2(2.7+.9*o, 2.9*o+.3))-1.)*2.6;
    col = mix(col, mix(INSIDE, TONGUE, cover(length((m+vec2(0.,2.3*o))/vec2(1.2,1.))-2.*o)), (1.-shut)*cover(hole));
  }
  return mix(col, uLine, cover(nose));
}
vec3 eyes(vec3 col, vec3 p){
  for(int i=0;i<2;i++){
    float side = i==0?-1.:1.;
    vec2 q = p.xy-vec2(side*uMark.x, uMark.y)-uIris[i].xy*.3; // the whole eye moves a little
    q /= uWide;
    vec4 lid = uLid[i], k = uIris[i];
    if(lid.w>.24){
      vec2 r = vec2(lid.x, max(.3,(q.y>0.?lid.y:lid.z)*lid.w));
      float k0 = length(q/r), d = k0*(k0-1.)/max(length(q/(r*r)),1e-3);
      d = max(d, (q.y + .42*q.x*side - mix(12., .62*r.y, uWorry))*.92);
      // A pupil that lies flat, as a sheep's does.
      vec2 b = abs(q-k.xy*.42)-k.zw+min(k.z,k.w)*.96; float pupil = length(max(b,0.))+min(max(b.x,b.y),0.)-min(k.z,k.w)*.96;
      col = mix(mix(col, uSet, cover(d-.55)), mix(uEye, uPupil, cover(pupil)), cover(d));
      if(d<-.2) painted = true;
    } else {
      float x = clamp(q.x,-4.3,4.3), u = x/4.3, y = uArc[i]*(2.2*u*u-1.3), slope = uArc[i]*4.4*u/4.3;
      col = mix(col, uLine, cover(length(vec2(q.x-x, (q.y-y)/sqrt(1.+slope*slope)))-.92));
    }
  }
  return col;
}
void main(){
  vec3 n = normalize(vNor), col;
  int m = vMat;
  if(m==0){ col = uPal[0]; col *= mix(mix(col, vec3(1.), .5), vec3(1.), smoothstep(0., 4.4, vDetail)); } // deeper in the folds
  else if(m==1){ col = face(vUv); if(vUv.z>0.) col = eyes(col, vUv); else col = uPal[1]; }
  else if(m==2) col = mix(uPal[1], uPal[2], .9*cover(length(vec2(vUv.y*1.5, max(0.,vUv.z-.45)*2.1))-.92)*step(0.,vDetail));
  else if(m==3) col = mix(uPal[3], uPal[4], vDetail>.5 ? 1. : cover(vUv.x-(vDetail<0. ? .30 : .27))); // the hoof goes on up the leg, so the border is a clean line
  else if(m==4) col = uPal[0];
  else { col = uPal[m]; if(m==7 && vDetail>.5) col = mix(col, vec3(.98,.90,.77), cover(abs(abs(vUv.x-.76)-.13)-.045)); }
${light}${output}}`
