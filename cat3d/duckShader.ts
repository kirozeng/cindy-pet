// The duck's surface: a plain face with two white eyes, markings in a few large shapes. Light and depth are the cat's.
import { head, light, output } from './gl.ts'

export const duckFs = `${head}
// 0 feathers, 1 the light parts, 2 markings, 3 wings, 4 inside of the bill, 5 bill and feet, 6 its lower half.
uniform vec3 uPal[7];
uniform int uPattern; // 0 plain, 1 light below, 2 cap and back, 3 a head of its own with a white ring under it
uniform int uEyes; // 0 round, 1 dazed, 2 calm under level lids, 3 black beads
uniform float uWorry, uTongue; uniform vec2 uBill; // how wide the bill is, and how high it sits
uniform vec2 uEyeAt, uEyeR; uniform vec3 uEye, uPupil;
uniform vec4 uLid[2]; uniform vec4 uIris[2]; uniform float uArc[2];
float bright(vec3 c){ return dot(c, vec3(.3,.6,.1)); }
/** A line on the feathers: their own colour, much deeper, or light where they are black. */
vec3 ink(vec3 c){ return bright(c)>.13 ? c*c*vec3(.50,.36,.34) : vec3(.93,.90,.86); }
vec3 eyes(vec3 col, vec2 p){
  for(int i=0;i<2;i++){
    float side = i==0?-1.:1.;
    vec2 q = p-vec2(side*uEyeAt.x, uEyeAt.y), R = uEyeR; vec4 lid = uLid[i], k = uIris[i];
    // One colour all round an eye and over its lid, whatever markings end there.
    vec3 skin = uPattern>=2 ? uPal[2] : uPal[0], line = ink(bright(skin)>.13 && lid.w>.24 ? skin : col);
    if(lid.w>.24 && uEyes==3){
      // No white to look around in, so the whole eye moves. Dark feathers leave a light edge around it.
      vec2 r = vec2(k.z, max(1.1, k.w*smoothstep(.1,.85,lid.w)));
      q -= k.xy*.42;
      float k0 = length(q/r), d = k0*(k0-1.)/max(length(q/(r*r)),1e-3);
      col = mix(col, vec3(.96,.94,.90), cover(d-.8)*(1.-smoothstep(.40,.54,bright(col))));
      col = mix(col, uPupil, cover(d));
      if(d<0.) painted = true;
    } else if(lid.w>.24){
      float k0 = length(q/R), rim = k0*(k0-1.)/max(length(q/(R*R)),1e-3), u = q.x/R.x;
      // The upper lid lies level and falls towards the outside when it is sad.
      float top = mix(-1., lid.y, lid.w) - (uEyes==2 ? .7*u*u+.95*u*side : 1.3*u*u) - 3.*uWorry*u*side, low = mix(-1., -lid.z, lid.w) + 1.4*u*u, shut = max(q.y-top, low-q.y);
      vec2 at = k.xy*.85 + vec2(side*.9, side*.5)*float(uEyes==1); at *= min(1., (R.x-.8-k.z)/max(length(at),.01));
      vec3 ball = mix(uEye, uPupil, cover((length((q-at)/k.zw)-1.)*min(k.z,k.w)));
      vec3 eye = mix(mix(skin, line, uEyes==2?.17:.10), ball, cover(shut));
      eye = mix(eye, line, cover(abs(shut)-.45));
      col = mix(mix(col, line, .9*cover(rim-.75)), eye, cover(rim));
      if(rim<0. && shut<0.) painted = true;
    } else {
      // Shut: one soft stroke.
      float x = clamp(q.x,-5.2,5.2), v = x/5.2, y = uArc[i]*(2.7*v*v-1.5), slope = uArc[i]*5.4*v/5.2;
      col = mix(col, line, cover(length(vec2(q.x-x, (q.y-y)/sqrt(1.+slope*slope)))-1.1));
    }
  }
  return col;
}
vec3 face(vec3 p){
  vec3 col = uPal[0];
  float x = abs(p.x);
  if(uPattern==1) col = mix(col, uPal[1], cover(length(vec2(x-5.4, p.y+9.5)/vec2(1.12,1.))-9.6)*step(0.,p.z)); // two round cheeks
  if(uPattern==2) col = mix(col, uPal[2], cover(mix(15.2-.10*x*x*step(p.z,20.), -40., smoothstep(2.,-4.,p.z)) - p.y)); // down to a point between the eyes, and all of the back
  if(uPattern==3) col = uPal[2];
  // Behind the open bill.
  float o = min(1., abs(uTongue));
  if(o>.03 && p.z>0.) col = mix(col, uPal[4], cover((length((p.xy-vec2(0.,uBill.y-2.-2.4*o))/vec2(uBill.x*.66, 3.*o+.3))-1.)*3.));
  // Drawn on the back as well and then left out there, or the edges would be ragged where it begins.
  vec3 seen = eyes(col, p.xy);
  if(p.z>0.) return seen;
  painted = false; return col;
}
// x runs from the hips, 0, to the head, 1. The angle is 0 on the back and 1 down the front.
vec3 body(vec3 tube){
  float a = abs(atan(tube.y,tube.z))/3.14159;
  vec3 col = uPal[0];
  if(uPattern==1) col = mix(col, uPal[1], cover(.60-a));
  if(uPattern==2) col = mix(col, uPal[2], cover(a-.42));
  if(uPattern==3) col = mix(mix(col, uPal[1], cover(tube.x-.44+.34*(1.+cos(a*3.14159)))), vec3(.985,.97,.94), cover(abs(tube.x-.70)-.055)), col = mix(col, uPal[2], cover(.755-tube.x));
  return col;
}
void main(){
  vec3 n = normalize(vNor), col;
  int m = vMat;
  if(m==0) col = body(vUv);
  else if(m==1) col = face(vUv);
  else if(m==2) col = uPal[2];
  else if(m==3){
    col = uPattern==2 ? mix(uPal[2], uPal[0], .12) : uPal[3];
    if(uPattern==3) col = mix(col, uPal[2], cover(.66-vUv.x));
  }
  else if(m==4) col = uPattern>=2 ? uPal[2] : uPal[0];
  else if(m==13) col = uPal[5];
  else col = mix(uPal[6], uPal[4], smoothstep(.25,.5,n.y)*smoothstep(.04,.2,abs(uTongue)));
${light}${output}}`
